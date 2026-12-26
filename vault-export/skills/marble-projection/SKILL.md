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
2. Only add attributes, arrays, or actions you are actually changing. Entity attributes are exposed automatically; references never are, so declare every reference the projection needs, including ones already on the Core entity
3. Omit `fetch` unless you are changing the column mapping
4. List any LUs whose cache should be invalidated in `ludependencies`

### 3. Add an Attribute to an Existing Entity

1. Inside the `@Override entity` block, add `attribute <Name> <Type> { ... }`
2. Set `fetch` only if overriding the column mapping or computing a value
3. Set `label`, `maxlength`, `editable`, `required`, and `format` as needed
4. If the attribute is editable by a server command but not by the user, set `editable = [false]; insertable = [true];`

### 4. Add a Reference (LOV Linkage)

1. Add `reference <RefName>(<key1>, <key2>) to <TargetEntity>(<key1>, <key2>);` inside the entity. This applies to references that already exist on the Core entity too: the projection doesn't expose them until they're declared here
2. If the reference needs a label override, add a `{ label = "..."; }` block
3. If the target query or entity is defined in a selector fragment, add `include fragment <Target>Selector;` in the header. Otherwise no include is needed: the client's generated `-Base.client` defines `Reference<Target>Selector` for every reference target in the projection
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
category <Users|Integration|ExternalB2B>;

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

New history lines go at the **top** of the block, right under the header lines, so the newest entry is first (Cust files consistently do this; Core mixes both orders). Same-date entries are newest first too, and a continuation line stays with its entry.

---

## Header Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `projection` | Yes | Names the projection. Must match the filename without `.projection`. Convention: `<ScreenName>Handling`. |
| `component` | Yes | IFS component code (e.g., `SHPORD`, `CONFIG`, `MPCCOM`). |
| `layer` | Yes | `Core` for IFS base code; `Cust` for customer customizations. Cust files end in `-Cust`; new ones get a prefix such as `C` (see [[Customization Naming]]). |
| `description` | No | Human-readable text shown in Developer Studio. |
| `category` | No | `Users` (for the Aurena client, served on `/main/`), `Integration` (API services for other systems, served on `/int/` only; calling one on `/main/` returns `MI_METADATA_NOTFOUND` (404); most Core ones are named `<Name>Service`), `ExternalB2B` (for the B2B client). Developer Studio adds `category Users;` to a new projection. Checked against 25R1 (25.1.16). |
| `include fragment` | No | Imports a fragment's PROJECTION FRAGMENTS section. Repeat for each fragment. |

---

## Entity

```marble
-- New entity (rare in Cust layer):
entity <EntityName> {
   crud = Create, Read, Update, Delete;
   from = "<entity_view>";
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
| `crud` | Allowed operations: `Create`, `Read`, `Update`, `Delete`, `StateChange`. Omit to inherit. |
| `from` | Database view (or a subquery over views). Only override when using a custom view. |
| `keys` | Key attribute(s). Only override to change from the LU default. |
| `ludependencies` | LUs whose client cache is invalidated after saves on this entity. Keep minimal. |

**State machine events are actions automatically.** Every event in the entity's state machine (`Release`, `Cancel`, ...) is exposed as a bound action on the projection entity without being declared. If you limit `crud`, include `StateChange` or the client can't call them: with `crud = Read;` client generation fails with `State transition action 'X' is not available due to the entity 'Y' not being defined with the CRUD option 'Update' or 'StateChange'.` For a read-only entity whose state users change, use `crud = Read, StateChange;` (Core: 37 files).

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
| `Timestamp` | `DATE` (with time) | Entity `TIMESTAMP` attributes are generated as Oracle `DATE` columns (25.1.16). |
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
   from = "<entity_view>";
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

### Query from an inline subquery

`from` can be a subquery in parentheses instead of a view name. Core does this in about 28 projections. Use it for a read-only, filtered join that would otherwise need a custom view or a `List<Structure>` function:

```marble
query CExampleOrderLine {
   from = "(SELECT h.order_no,
            l.line_no,
            l.part_no,
            h.site_db site
         FROM c_example_order h
         JOIN c_example_order_line l ON l.order_no = h.order_no
            AND l.objstate = 'Released'
         WHERE h.objstate = 'Released'
         AND h.priority_db = 'HIGH')";
   lu = CExampleOrderLine;
   keys = OrderNo, LineNo;

   attribute OrderNo Text;
   attribute LineNo Number;
   attribute PartNo Text;
   attribute Site Text;
}
```

- `lu` names the LU whose permissions guard the query; `keys` are required as usual.
- Read entity views, not `_tab` tables, and use the view's columns: `objstate` for the state, `_db` columns for enumeration and lookup values (`priority_db = 'HIGH'`). A Cust query whose SQL read `_tab` tables validated, generated and deployed without errors, then failed at runtime for every caller with `DB_INSUFFICIENT_PRIVILEGES` / `ORA-01031: insufficient privileges`; switching to the entity views fixed it (observed in 25R1, 25.1.16). The same applies to `from` on an entity.
- Attributes map by name to the subquery's column aliases (`site` → `Site`); add `fetch` only for a computed value.
- Marble strings can span lines. Lay long SQL out over lines in 3-space indent steps, with spaces and no column padding, the way Developer Studio's indent guides fall: select columns one step in from `SELECT`'s line start, `FROM`/`JOIN`/`WHERE`/`AND` aligned, a join's extra `AND` one step further. The same applies to long `fetch` and `where` strings.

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

On a function, `ludependencies` lists the LUs the result depends on. When an action or save that lists one of them in its own `ludependencies` finishes, the client calls the function again, including lists bound with `list X using <Function>(...)`. Write it after `implementation = "Java";` when both are present.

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
| Cust projection | `<Prefix><Feature>Handling-Cust.projection` | `CExampleHandling-Cust.projection` |
| Entity name | Matches the IFS LU name exactly | `BatchBalance`, `ShopOrder` |
| Attribute name | PascalCase, matches LU attribute | `OrderNo`, `StartDate` |
| Reference name | `<AttrName>Ref` | `ContractRef`, `InventoryPartRef` |
| Array name | `<ChildEntity>Array` | `OrderLineArray` |
| Action name | PascalCase verb phrase | `ReleaseBalance`, `AddIndirectClocking` |
| Function name | PascalCase, descriptive | `CalcMinutesIndirect`, `GetDefaultSite` |

---

## Pitfalls

- **`@DynamicComponentDependency` is mandatory** for `include fragment` lines referencing optional components. Missing it causes build failures on minimal installs.
- **`ludependencies` connects both sides by LU name** — actions and entities list the LUs they change; functions and queries list the LUs they read. If an action changes data shown in a function-bound list, give both the same LU or the list stays stale.
- **`ludependencies` affects performance** — every listed LU triggers a client cache refresh after any save. Keep the list to only LUs actually displayed on the same screen.
- **`fetch` in `@Override`** — only add it when you're changing the mapping. Duplicating a Core `fetch` is harmless but noisy and creates maintenance debt.
- **`List<Structure(...)>` functions polled by an integration.** The generator implements them as PIPELINED functions over record types in the projection's `_SVC` package. After the projection is redeployed, even with no change to the structure, pooled OData sessions still hold the old package type, and calls fail with `ORA-21700: object does not exist or is marked for delete` until those sessions are recycled (15 to 30 minutes observed). Serve that data as a `query` or entity set instead; queries are plain SQL and keep working across a redeploy.
- **A new action needs its own grant.** Granting a projection to a permission set, even with full access, writes one grant per entity and per action that exists at that moment (`Fnd_Projection_Grant_API.Grant_All`), and each call to an action checks for its own grant. An action added to the projection later isn't covered: in 25.1.16 a caller got HTTP 403 on the new action until it was granted in the permission set, while the existing actions kept working. The same per-item grants cover bound entity actions and create/update/delete on each entity, so grant those too after adding them. Functions and reads aren't granted one by one in the 25.1.16 grant code; they need only the projection grant.
- **`editable = [false]` without `insertable = [true]`** — if an `init command` or `validate command` uses `set <Attr> = ...` on a non-editable field, it is silently ignored unless `insertable = [true]` is present.
