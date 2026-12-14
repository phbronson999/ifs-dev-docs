---
name: marble-projection
description: Write and edit IFS Marble projection files (.projection). Use when creating or modifying the server-side API layer: entities, queries, actions, functions, structures, enumerations, and references. Also applies when the user asks about @Override entity, attribute modifiers, fetch expressions, or projection-layer constructs.
---

# IFS Marble Projection Skill

A `.projection` file is the API layer between the Aurena UI and the Oracle database. It declares what data sets are available, how entities are structured, and what server-side actions and functions the client can call.

---

## Common Workflows

### 1. Create a New Projection

1. Write the header (name, component, layer, description, category)
2. Add `include fragment` lines for any LOV selectors or shared dialogs
3. Add `entityset` declarations immediately after the header (one per entity/query)
4. Add the entity or query body in the ENTITY DETAILS section
5. Add actions, functions, and structures in their sections
6. Use the standard section divider comments as organizational markers

### 2. Add an `@Override` Entity (Cust Layer)

1. Check whether the entity is already declared in Core — if so, use `@Override`
2. Only add attributes, references, arrays, or actions you are actually changing
3. Omit `fetch` unless you are changing the column mapping
4. List any LUs whose cache should be invalidated in `ludependencies`

### 3. Add an Attribute to an Existing Entity

1. Inside the `@Override entity` block, add `attribute <Name> <Type> { ... }`
2. Set `fetch` only if overriding the column mapping or computing a value
3. Set `label`, `maxlength`, `editable`, `required`, and `format` as needed
4. If the attribute is editable by a server command but not by the user, set `editable = [false]; insertable = [true];`

### 4. Add a Reference (LOV Linkage)

1. Add `reference <RefName>(<key1>, <key2>) to <TargetEntity>(<key1>, <key2>);` inside the entity
2. If the reference needs a label override, add a `{ label = "..."; }` block
3. Ensure the target entity is available via a `include fragment <TargetEntity>Selector;` in the header
4. Wrap the include with `@DynamicComponentDependency <COMPONENT>` if the target is from an optional component

### 5. Add an Action

1. Declare `action <Name> { ... }` in the ACTIONS section
2. Set `initialcheck` for security checks (e.g., `initialcheck UserAllowedSite(Contract);`)
3. List `ludependencies` for any LUs whose data the action modifies
4. Declare each parameter: `parameter <Name> <Type>;`
5. For bulk/multi-record actions, use `ludependencies` carefully — every listed LU triggers a client-side cache refresh

---

## File Structure

```marble
----------------------------------------------------------------------------------------------------
-- Date        Sign    History
-- ----------  ------  -----------------------------------------------------------------------------
-- YYMMDD      SIGNAT  Description of change
----------------------------------------------------------------------------------------------------
projection <ProjectionName>;
component <COMPONENT>;
layer <Core|Cust>;
description "<Human readable description>";
category <Users|Hidden|System>;

include fragment <FragmentName>;

@DynamicComponentDependency <COMPONENT>
include fragment <OptionalFragmentName>;

----------------------------- MAIN ENTRY POINTS -----------------------------

entityset <SetName> for <EntityOrQuery>;

------------------------------ ENTITY DETAILS -------------------------------

@Override
entity <EntityName> {
   -- attributes, references, arrays, actions
}

------------------------------- ENUMERATIONS --------------------------------

enumeration <EnumName> {
   value <ValueName>;
}

---------------------------------- ACTIONS ----------------------------------

action <ActionName> {
   initialcheck <SecurityCheck>;
   ludependencies = Lu1, Lu2;
   parameter <Param> <Type>;
}

--------------------------------- FUNCTIONS ---------------------------------

function <FunctionName> <ReturnType> {
   parameter <Param> <Type>;
}

-------------------------------- STRUCTURES ---------------------------------

structure <StructureName> {
   attribute <Name> <Type> {
      required = [true];
   }
}
```

---

## Header Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `projection` | Yes | Names the projection. Must match the filename without `.projection`. Convention: `<ScreenName>Handling`. |
| `component` | Yes | IFS component code (e.g., `SHPORD`, `CONFIG`, `MPCCOM`). |
| `layer` | Yes | `Core` for IFS base code; `Cust` for customer customizations. Customer files also use a `Ti` prefix and `-Cust` suffix. |
| `description` | No | Human-readable text shown in Developer Studio. |
| `category` | No | `Users` (visible in Aurena nav), `Hidden` (internal use), `System` (system). Defaults to `Users`. |
| `include fragment` | No | Imports a fragment's PROJECTION FRAGMENTS section. Repeat for each fragment. |

---

## Entity

```marble
-- New entity (rare in Cust layer):
entity <EntityName> {
   crud = Create, Read, Update, Delete;
   from = "<db_view_or_table>";
   keys = Attr1, Attr2;
   ludependencies = OtherLu1, OtherLu2;

   attribute <Name> <Type> {
      fetch = "<expression>";
      label = "<label>";
      maxlength = <n>;
      editable = [<expr>];
      required = [<expr>];
      format = <uppercase|ifscurrency>;
   }
   reference <RefName>(<keys>) to <Entity>(<keys>);
   array <ArrayName>(<key>) to <Entity>(<key>);
   action <ActionName> { ... }
}

-- Override existing Core entity (the standard Cust pattern):
@Override
entity <EntityName> {
   attribute <Name> <Type> {
      label = "Override label";
      editable = [false];
   }
   reference <NewRef>(...) to ...;
   action <NewAction> { ... }
}
```

### Entity Keywords

| Keyword | Description |
|---------|-------------|
| `crud` | Allowed operations: `Create`, `Read`, `Update`, `Delete`. Omit to inherit. |
| `from` | Database view or table. Only override when using a custom view. |
| `keys` | Key attribute(s). Only override to change from the LU default. |
| `ludependencies` | LUs whose client cache is invalidated after saves on this entity. Keep minimal. |

---

## Attribute Modifiers

```marble
attribute <Name> <Type> {
   fetch    = "<column_or_expression>";
   label    = "<UI label>";
   maxlength = <n>;
   required = [<boolean_expr>];
   editable = [<boolean_expr>];
   insertable = [<boolean_expr>];
   format   = <uppercase|lowercase|ifscurrency>;
}
```

| Modifier | Notes |
|----------|-------|
| `fetch` | Omit in `@Override` unless changing the column or computing a new value. Accepts view column name, `Pkg_API.Func(col)`, SQL expressions, `sys_guid()`, or a literal. |
| `label` | Always set for user-facing attributes. IFS auto-derives from PascalCase if omitted. |
| `maxlength` | Required for editable `Text` attributes. Set to realistic max, not DB column size. |
| `required` | Client-side. `[true]` or a conditional expression like `[LotTracked = "TRUE"]`. |
| `editable` | Client-side. `[ETag = null]` is the canonical pattern for insert-only fields. |
| `insertable` | Allows `set` commands to write to a `editable = [false]` field programmatically. |
| `format` | `uppercase` auto-uppercases input; `ifscurrency` applies the user's currency format. |

### Data Types

| Type | Oracle Equivalent | Notes |
|------|------------------|-------|
| `Text` | `VARCHAR2` | Most common. Always set `maxlength`. |
| `Number` | `NUMBER` | Integer or decimal. |
| `Boolean` | `VARCHAR2('TRUE'/'FALSE')` | IFS convention — stored as string. |
| `Date` | `DATE` (date only) | No time component. |
| `Timestamp` | `DATE` (with time) | IFS stores timestamps in Oracle DATE columns. |
| `Enumeration(<Name>)` | `VARCHAR2` | Maps to an `enumeration` definition. |
| `LargeText` | `CLOB` | Long text fields. |
| `Binary` | `BLOB` | Binary data. |

---

## References and Arrays

```marble
-- Reference: FK lookup that enables an LOV on the client
reference <RefName>(<key1>, <key2>) to <TargetEntity>(<key1>, <key2>);

-- Reference with label override:
reference <RefName>(<key>) to <TargetEntity>(<key>) {
   label = "Override label";
   where = "some_col = 'VALUE'";
}

-- Array: one-to-many child collection
array <ArrayName>(<parentKey>) to <ChildEntity>(<childKey>);

-- Optional-component reference:
@DynamicComponentDependency PROJ
reference ProjectRef(ActivitySeq) to Activity(ActivitySeq);
```

---

## Query (Read-Only)

```marble
query <QueryName> {
   from = "<view_name>";
   keys = Attr1, Attr2;

   attribute Attr1 Text {
      fetch = "col_name";
      label = "Column Label";
      maxlength = 50;
      editable = [false];
   }
   attribute ComputedAttr Text {
      fetch = "Pkg_API.Get_Value(col1, col2)";
      label = "Computed";
      editable = [false];
   }
}
```

Use `query` when data is read-only (reports, audit views, aggregated data). Use `entity` when Create/Update/Delete is needed.

---

## Action

```marble
action <ActionName> {
   initialcheck <SecurityCheck>(<param>);   -- security gate, called before execute
   ludependencies = Lu1, Lu2;               -- LUs to refresh after action
   parameter Company Text;
   parameter EmployeeId Text;
   parameter StartTime Timestamp;
}
```

Actions are called from client `execute { call <ActionName>(...); }` blocks. Parameters match the PL/SQL procedure signature.

---

## Function

```marble
-- No parameters (bare function):
function <FunctionName> <ReturnType>;

-- With parameters:
function <FunctionName> <ReturnType> {
   parameter Param1 Text;
   parameter Param2 Number;
}
```

Functions return a value (used in `call ... into <Attr>`). The return type is a Marble data type.

---

## Structure

```marble
structure <StructureName> {
   attribute Attr1 Text {
      maxlength = 20;
      required = [true];
      format = uppercase;
   }
   attribute Attr2 Boolean;
   reference Ref1(Attr1) to SomeLov(Key);
}
```

Structures are parameter bags — they hold a set of typed fields for passing to dialogs or actions. They behave like entities but are not backed by a database table.

---

## Enumeration

```marble
enumeration <EnumName> {
   value Value1;
   value Value2;
   value Value3;
}
```

Reference in an attribute type as `Enumeration(<EnumName>)`.

---

## Standard Section Dividers

```marble
----------------------------- MAIN ENTRY POINTS -----------------------------
------------------------------ ENTITY DETAILS -------------------------------
------------------------------- ENUMERATIONS --------------------------------
---------------------------------- QUERIES ----------------------------------
---------------------------------- ACTIONS ----------------------------------
--------------------------------- FUNCTIONS ---------------------------------
-------------------------------- STRUCTURES ---------------------------------
--------------------------------- VIRTUALS ----------------------------------
--------------------------------- SUMMARIES ---------------------------------
-------------------------------- SINGLETONS ---------------------------------
```

---

## Naming Conventions

| Artifact | Convention | Example |
|----------|-----------|---------|
| Core projection | `<ScreenName>Handling.projection` | `BatchBalanceHandling.projection` |
| Cust projection | `Ti<Feature>Handling-Cust.projection` | `TiTracebackHandling-Cust.projection` |
| Entity name | Matches the IFS LU name exactly | `BatchBalance`, `ShopOrder` |
| Attribute name | PascalCase, matches LU attribute | `OrderNo`, `StartDate` |
| Reference name | `<AttrName>Ref` | `ContractRef`, `InventoryPartRef` |
| Array name | `<ChildEntity>Array` | `StitchToFinBridgeArray` |
| Action name | PascalCase verb phrase | `ReleaseBalance`, `AddIndirectClocking` |
| Function name | PascalCase, descriptive | `CalcMinutesIndirect`, `GetDefaultSite` |

---

## Pitfalls

- **Don't duplicate `include fragment`** in both `.client` and `.projection` — include it in the client only; that imports both sides automatically.
- **`@DynamicComponentDependency` is mandatory** for `include fragment` lines referencing optional components. Missing it causes build failures on minimal installs.
- **`ludependencies` affects performance** — every listed LU triggers a client cache refresh after any save. Keep the list to only LUs actually displayed on the same screen.
- **`fetch` in `@Override`** — only add it when you're changing the mapping. Duplicating a Core `fetch` is harmless but noisy and creates maintenance debt.
- **`editable = [false]` without `insertable = [true]`** — if an `init command` or `validate command` uses `set <Attr> = ...` on a non-editable field, it is silently ignored unless `insertable = [true]` is present.
