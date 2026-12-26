---
name: marble-entity
description: Write and edit IFS Base Server entity model files (.entity), which are stored on disk as XML. Use when adding attributes or associations (references) to a Core entity in a -Cust.entity file, creating a new Cust entity or lookup, adding derived attributes, codegen properties, or a state machine, or when reading an .entity file's XML.
---

# IFS Base Server Entity Skill (`.entity`)

An `.entity` file defines a Logical Unit (LU): its table, view, and `<Entity>_API` package are **generated** from it. Developer Studio shows the file in a text-like syntax (`attributes { public Name TEXT(100) AMIUL; }`), but **the file on disk is XML**. When you edit the file directly, write XML. Never write the text syntax into an `.entity` file.

The vault note [[Entity (Base Server)]] explains what each construct *means*, in the text syntax. This skill covers *how to write it* as XML, and the Cust workflows. Checked against IFS Cloud 25R1 (25.1.16) with the 25R1-GA code generator.

---

## Common Workflows

### 1. Add an Attribute to a Core Entity (the most common Cust task)

1. Check what exists: the Core entity (`<component>/model/<component>/<Entity>.entity` in Core) and whether a `<Entity>-Cust.entity` is already in the workspace. If it is, **add to it**; never create a second one or drop what's there.
2. In the `-Cust.entity`, add an `<ATTRIBUTE>` inside `<ATTRIBUTES>` (create the block if missing). List **only new items**: never repeat Core attributes.
3. Prefix the new attribute's name (see [[Customization Naming]]), e.g. `CDeliveryNote`.
4. Generate the entity and read the output: the new column must appear in `<Entity>-Base.storage` (table), `<Entity>-Base.views` (view and `COLUMN` comment), and `<Entity>.api` (record types, `Get_<Attr>`). See [[#Verify]].
5. Add the column to the database with a `.cdb` script: the generated `.cre` runs only when a component is first installed, so on a database that already has the component the column reaches the table only through a `.cdb`. See the `marble-views-storage` skill.
6. To show it in Aurena: add the attribute to the projection's `@Override entity` (`marble-projection` skill) and to the client (`marble-client` skill).

### 2. Create a New Cust Entity

1. Name the file `<Prefix><Name>-Cust.entity` in `<component>/model/<component>/`, e.g. `CExampleThing-Cust.entity`.
2. Start from the [[#New Entity Skeleton]]. Set `NAME` = file name without `-Cust.entity`, `COMPONENT` in upper case, `LAYER` = `Cust`.
3. Add key attributes first (`IS_PRIMARY_KEY` 1), then the rest.
4. Add associations for every foreign key (they generate the `<Target>_API.Exist` checks).
5. Generate, then create the table with a `.cdb` script copied from the generated `.cre` (`marble-views-storage` skill). Sequences and extra indexes go in a `-Cust.storage`.
6. Write the `-Cust.plsql` for business logic (`marble-plsql` skill).

### 3. Add a Value Brought In from Another Entity

Use an association with a `USE_DEFINITION` and a matching **derived** attribute (`IS_DERIVED` 1, `IS_SERVER_GENERATED` 1, `IS_UPDATE_ALLOWED` 0). The value appears in the view; no column is stored. See [[#Associations]].

### 4. Add a Value Computed in SQL

A derived attribute with `DB_SQL_IMPLEMENTATION` in its code generation properties. The SQL is placed in the generated view, written against the table's column names (`UPPER(name)`, `Some_API.Get_X(col)`). If the function belongs to an optional component, read the `$IF` warning in [[PL-SQL Annotations]].

### 5. Create a Lookup

A lookup is an **entity**, not an enumeration: an entity whose entity-level code generation property `DB_IMPLEMENTATION` is `lookup`. Attributes using it have `DATATYPE` `LOOKUP` and `ENUMERATION_NAME` = the lookup entity's name. See [[Lookup (Base Server)]] and [[#Lookup Entity]].

### 6. Generate a Key from a Sequence

1. Entity: the key attribute is `NUMBER` with `IS_PRIMARY_KEY` 1, `IS_MANDATORY` 0, `IS_SERVER_GENERATED` 1 (the user can't give it) and `IS_UPDATE_ALLOWED` 0: flags `K----` (see [[#Flags ↔ XML]]).
2. `-Cust.storage`: `SEQUENCE C_EXAMPLE_THING_SEQ IS INCREMENT BY 1 START WITH 1;` (`marble-views-storage` skill).
3. `-Cust.plsql`: a private function reads the next value, and an `@Override` of `Insert___` sets the key before `super` (`marble-plsql` skill):

   ```sql
   FUNCTION Get_Next_Thing_Id___ RETURN NUMBER
   IS
      temp_ NUMBER;
      CURSOR get_next_id IS
         SELECT c_example_thing_seq.nextval
         FROM dual;
   BEGIN
      OPEN get_next_id;
      FETCH get_next_id INTO temp_;
      CLOSE get_next_id;
      RETURN temp_;
   END Get_Next_Thing_Id___;

   @Override
   PROCEDURE Insert___ (
      objid_      OUT    VARCHAR2,
      objversion_ OUT    VARCHAR2,
      newrec_     IN OUT c_example_thing_tab%ROWTYPE,
      attr_       IN OUT VARCHAR2 )
   IS
   BEGIN
      newrec_.thing_id := Get_Next_Thing_Id___;
      super(objid_, objversion_, newrec_, attr_);
   END Insert___;
   ```

4. Generate: the `.cre` gets a SEQUENCE DEFINITIONS block (`Database_SYS.Create_Sequence(sequence_name_, 'INCREMENT BY 1 START WITH 1', TRUE);`). Copy it into the `.cdb` with the table.

---

## File Rules

- First line: `<?xml version="1.0" encoding="UTF-8"?>`. No BOM.
- Root element, exactly: `<ENTITY xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="urn:ifsworld-com:schemas:entity_entity">`
- Indent 3 spaces per level, one element per line.
- Developer Studio saves Cust files with **CRLF** line endings. Keep the file's existing line endings when you edit.
- Escape `'` `"` `<` `>` `&` in values as `&apos;` `&quot;` `&lt;` `&gt;` `&amp;`. No CDATA.
- Flags are `0` or `1`. Names are PascalCase (`DeliveryNote`); the database name (`DELIVERY_NOTE`) is derived from it.
- **No XML comments** (`<!-- -->`). Comments live in a `<COMMENTS>` block (see [[#Comments]]).

---

## Top-Level Element Order

Elements must appear in this order. All but `NAME` and `COMPONENT` are optional.

| # | Element | Notes |
|---|---------|-------|
| 1 | `CODE_GENERATION_PROPERTIES` | Entity-level properties, double-nested (see below) |
| 2 | `DIAGRAMS` | The state machine diagram. Minimal form shown in the skeleton |
| 3 | `COMMENTS` | Header/history and inline comments |
| 4 | `NAME` | LU name. Must match the file name |
| 5 | `COMPONENT` | Upper case: `EXAMPLE`, `ORDER` |
| 6 | `LAYER` | `Cust` in every Cust file. Core files omit it |
| 7 | `BASED_ON` / `EXTEND` | Rare, Core only in practice |
| 8 | `VALIDITY` | `ActiveHiddenBlocked`, `ActiveBlocked`, `ActiveHidden`, `DateInterval` |
| 9 | `ATTRIBUTES` | |
| 10 | `ASSOCIATIONS` | |
| 11 | `STATES` | |
| 12 | `OBJECT_CONNECTIONS` | Core only in practice |

**Code generation properties are always double-nested**, at every level:

```xml
<CODE_GENERATION_PROPERTIES>
   <CODE_GENERATION_PROPERTIES>
      <DB_IMPLEMENTATION>lookup</DB_IMPLEMENTATION>
   </CODE_GENERATION_PROPERTIES>
</CODE_GENERATION_PROPERTIES>
```

Property element names are the UPPER_SNAKE form of the text-syntax names in [[Code Generation Properties]]: `DbSqlImplementation` → `DB_SQL_IMPLEMENTATION`, `LabelText` → `LABEL_TEXT`. Developer Studio writes an empty inner block when there are none; that's fine to keep.

---

## Cust File Extending a Core Entity

The smallest valid file:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<ENTITY xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="urn:ifsworld-com:schemas:entity_entity">
   <NAME>CustomerOrder</NAME>
   <COMPONENT>ORDER</COMPONENT>
   <LAYER>Cust</LAYER>
</ENTITY>
```

`NAME` and `COMPONENT` must match the Core entity. Add `ATTRIBUTES`, `ASSOCIATIONS` (and rarely `STATES`, `COMMENTS`) with **only what you add**. Associations may name Core attributes as their keys without redeclaring them. Redefining a Core attribute's properties in the Cust file is not done in Core or in real Cust workspaces: change the behavior in the projection, client, or `.plsql` instead.

Example: a new optional text attribute, and a derived name brought in through a reference keyed on a Core attribute:

```xml
   <NAME>CustomerOrder</NAME>
   <COMPONENT>ORDER</COMPONENT>
   <LAYER>Cust</LAYER>
   <ATTRIBUTES>
      <ATTRIBUTE>
         <NAME>CDeliveryNote</NAME>
         <IS_PRIMARY_KEY>0</IS_PRIMARY_KEY>
         <IS_PARENT_KEY>0</IS_PARENT_KEY>
         <IS_PUBLIC>1</IS_PUBLIC>
         <IS_MANDATORY>0</IS_MANDATORY>
         <IS_SERVER_GENERATED>0</IS_SERVER_GENERATED>
         <IS_UPDATE_ALLOWED>1</IS_UPDATE_ALLOWED>
         <IS_UPDATE_ALLOWED_IF_NULL>0</IS_UPDATE_ALLOWED_IF_NULL>
         <IS_DEFAULT_LOV>0</IS_DEFAULT_LOV>
         <IS_QUERYABLE>1</IS_QUERYABLE>
         <IS_DERIVED>0</IS_DERIVED>
         <DATATYPE>TEXT</DATATYPE>
         <LENGTH>2000</LENGTH>
      </ATTRIBUTE>
      <ATTRIBUTE>
         <CODE_GENERATION_PROPERTIES>
            <CODE_GENERATION_PROPERTIES>
               <LABEL_TEXT>Salesperson Name</LABEL_TEXT>
            </CODE_GENERATION_PROPERTIES>
         </CODE_GENERATION_PROPERTIES>
         <NAME>CSalesmanName</NAME>
         <IS_PRIMARY_KEY>0</IS_PRIMARY_KEY>
         <IS_PARENT_KEY>0</IS_PARENT_KEY>
         <IS_PUBLIC>1</IS_PUBLIC>
         <IS_MANDATORY>0</IS_MANDATORY>
         <IS_SERVER_GENERATED>1</IS_SERVER_GENERATED>
         <IS_UPDATE_ALLOWED>0</IS_UPDATE_ALLOWED>
         <IS_UPDATE_ALLOWED_IF_NULL>0</IS_UPDATE_ALLOWED_IF_NULL>
         <IS_DEFAULT_LOV>0</IS_DEFAULT_LOV>
         <IS_QUERYABLE>1</IS_QUERYABLE>
         <IS_DERIVED>1</IS_DERIVED>
         <DATATYPE>TEXT</DATATYPE>
         <LENGTH>100</LENGTH>
      </ATTRIBUTE>
   </ATTRIBUTES>
   <ASSOCIATIONS>
      <ASSOCIATION>
         <NAME>CSalesmanRef</NAME>
         <IS_PARENT>0</IS_PARENT>
         <IS_VIEW_REFERENCE>0</IS_VIEW_REFERENCE>
         <DELETE_BEHAVIOUR>NOCHECK</DELETE_BEHAVIOUR>
         <TO_ENTITY>PersonInfo</TO_ENTITY>
         <ATTRIBUTES>
            <ASSOCIATION_ATTRIBUTE>
               <NAME>SalesmanCode</NAME>
            </ASSOCIATION_ATTRIBUTE>
         </ATTRIBUTES>
         <DB_REFERENCE_KEYS>
            <DB_REFERENCE_KEY>
               <KEYS_LIST>&quot;SalesmanCode-&gt;PersonId&quot;</KEYS_LIST>
            </DB_REFERENCE_KEY>
         </DB_REFERENCE_KEYS>
         <USE_DEFINITIONS>
            <USE_DEFINITION>
               <COLUMN_NAME>Name</COLUMN_NAME>
               <COLUMN_ALIAS>CSalesmanName</COLUMN_ALIAS>
            </USE_DEFINITION>
         </USE_DEFINITIONS>
      </ASSOCIATION>
   </ASSOCIATIONS>
```

---

## Attributes

### `ATTRIBUTE` element order

After the optional code generation properties (row 0), every attribute has rows 1-12, in this order, then the type-specific elements:

| # | Element | Value |
|---|---------|-------|
| 0 | `CODE_GENERATION_PROPERTIES` | Optional. **Before** `NAME` |
| 1 | `NAME` | PascalCase |
| 2 | `IS_PRIMARY_KEY` | 1 for a key |
| 3 | `IS_PARENT_KEY` | 1 for a key that comes from a parent association |
| 4 | `IS_PUBLIC` | 1 = `public`, 0 = `private` (no public `Get_<Attr>` function is generated). Key attributes always use 0 and are public anyway; with 1, the key is added to `Public_Rec` twice and the package won't compile |
| 5 | `IS_MANDATORY` | |
| 6 | `IS_SERVER_GENERATED` | 1 = the user can't give it on insert |
| 7 | `IS_UPDATE_ALLOWED` | |
| 8 | `IS_UPDATE_ALLOWED_IF_NULL` | 1 together with `IS_UPDATE_ALLOWED` 1 = may only be updated while empty |
| 9 | `IS_DEFAULT_LOV` | 1 = shown in the LOV |
| 10 | `IS_QUERYABLE` | Always 1 (every Core attribute) |
| 11 | `IS_DERIVED` | 1 = not stored; the value comes from a `USE_DEFINITION` or `DB_SQL_IMPLEMENTATION` |
| 12 | `DATATYPE` | See below |
| 13+ | `LENGTH`, `SCALE`, `PRECISION`, `ENUMERATION_NAME`, `ENUMERATION_SUBSET`, `FORMAT`, `BOOLEAN_TRUE_VALUE`, `BOOLEAN_FALSE_VALUE` | Type-specific, in this order. In Core, `FORMAT` always comes after the other type-specific elements |

### Flags ↔ XML

The text syntax's flag string ([[Attribute Control Flags]]) is computed from the `IS_*` elements. Checked by generating each combination:

| Flag string | `PRIMARY_KEY` | `MANDATORY` | `SERVER_GENERATED` | `UPDATE_ALLOWED` | `UPDATE_ALLOWED_IF_NULL` | `DEFAULT_LOV` |
|---|---|---|---|---|---|---|
| `KMI-L` (key) | 1 | 1 | 0 | 0 | 0 | 1 |
| `K----` (server-set key) | 1 | 0 | 1 | 0 | 0 | 0 |
| `AMIUL` | 0 | 1 | 0 | 1 | 0 | 1 |
| `A-IUL` | 0 | 0 | 0 | 1 | 0 | 1 |
| `A-IU-` | 0 | 0 | 0 | 1 | 0 | 0 |
| `AMI--` (set once) | 0 | 1 | 0 | 0 | 0 | 0 |
| `A-IN-` (fill in once) | 0 | 0 | 0 | 1 | 1 | 0 |
| `A----` (server sets it) | 0 | 0 | 1 | 0 | 0 | 0 |

So: `K`/`P` = `IS_PRIMARY_KEY`/`IS_PARENT_KEY` (a parent key has both 1), `M` = `IS_MANDATORY`, `I` = `IS_SERVER_GENERATED` **0**, `U` = `IS_UPDATE_ALLOWED`, `L` = `IS_DEFAULT_LOV`.

### Data types

| `DATATYPE` | Text syntax | Extra elements |
|---|---|---|
| `TEXT` | `TEXT(n)` | `<LENGTH>n</LENGTH>`; optional `<FORMAT>UPPERCASE</FORMAT>` |
| `NUMBER` | `NUMBER`, `NUMBER(n)` | optional `<PRECISION>`; `<FORMAT>DECIMAL</FORMAT>`, `IFSCURRENCY`, `PERCENTAGE` |
| `DATE`, `TIMESTAMP`, `TIME` | same | none |
| `ENUMERATION` | `ENUMERATION(X)` | `<ENUMERATION_NAME>X</ENUMERATION_NAME>`. Generates `<attr>` (client value) and `<attr>_db` columns |
| `LOOKUP` | `LOOKUP(X)` | `<ENUMERATION_NAME>X</ENUMERATION_NAME>` (X is a lookup **entity**). Also generates `<attr>` (client value) and `<attr>_db` columns |
| `BOOLEAN` | `BOOLEAN` | `<BOOLEAN_TRUE_VALUE>`, `<BOOLEAN_FALSE_VALUE>` (both, e.g. `Yes`/`No`) |
| `INTEGER`, `LONG_TEXT`, `BINARY`, `ALPHA`, `IDENTITY` | same | `ALPHA` takes `LENGTH` |

A list of values (text syntax `/LIST`, e.g. `ENUMERATION(X)/LIST`) is stored as `<FORMAT>LIST</FORMAT>` after `ENUMERATION_NAME`. Core uses it only on `ENUMERATION` and `LOOKUP` attributes. Give the attribute a `DB_TABLE_COLUMN_DECLARE_TYPE` wide enough for the whole list: without it the column is generated as `VARCHAR2(20)`. All 25 lookup lists in 25.1.16 Core use `VARCHAR2(4000)`.

`STRING`, `VARCHAR2`, and `CLOB` are **not** valid `DATATYPE` values. For yes/no values Core uses `ENUMERATION` with `FndBoolean` (or `GenYesNo`) more often than `BOOLEAN`.

### Common attribute code generation properties

| Element | Use |
|---|---|
| `LABEL_TEXT` | Label, when the one derived from the name isn't right |
| `DB_SQL_IMPLEMENTATION` | SQL for a derived attribute |
| `DB_TABLE_COLUMN_DEFAULT_VALUE` | Column default, e.g. `&apos;N&apos;` |
| `DYNAMIC_COMPONENT_REFERENCE` | The type (lookup/enumeration) belongs to an optional component, e.g. `EXAMPLE` |
| `DB_TABLE_COLUMN_DECLARE_TYPE` | Override the column type, e.g. `VARCHAR2(200)` |
| `DB_COLUMN_NAME` | Column name when it differs from the derived one |
| `EXCLUDE_GET_METHOD` | Don't generate `Get_<Attr>` |

Inside the inner block they're written in alphabetical order. Full list: [[Code Generation Properties]].

---

## Associations

`ASSOCIATION` element order:

| # | Element | Value |
|---|---------|-------|
| 0 | `CODE_GENERATION_PROPERTIES` | Optional, before `NAME`. E.g. `DYNAMIC_COMPONENT_REFERENCE` when the target entity is in an optional component |
| 1 | `NAME` | `<Something>Ref` |
| 2 | `IS_PARENT` | 1 = `parent` association |
| 3 | `IS_VIEW_REFERENCE` | 1 = `viewreference` (rare) |
| 4 | `DELETE_BEHAVIOUR` | Optional: `NOCHECK`, `CASCADE`, `CUSTOM`, `CUSTOMLIST`. Omitted = restricted delete |
| 5 | `DELETE_BEHAVIOUR_CUSTOM` | With `CUSTOM`/`CUSTOMLIST`: `(Check_Method__,Delete_Method__)` |
| 6 | `TO_ENTITY` | Target entity name |
| 7 | `ATTRIBUTES` | `ASSOCIATION_ATTRIBUTE`s: this entity's key attributes, in the target's key order. Optional `REFERENCE_ALIAS` = text syntax `Attr in OtherRef` |
| 8 | `DB_REFERENCE_KEYS` | `DB_REFERENCE_KEY/KEYS_LIST`: `&quot;LocalAttr-&gt;TargetKey&quot;` when the names differ |
| 9 | `USE_DEFINITIONS` | `USE_DEFINITION`: `COLUMN_NAME` (target attribute), optional `COLUMN_ALIAS`, optional `NAME_OF_LABEL` (`&quot;Label&quot;`) |

A plain reference generates `<Target>_API.Exist(...)` in the insert/update checks. Every `USE_DEFINITION` needs a matching derived attribute (named as the alias, or the column name if no alias), or be used as a key of another association via `REFERENCE_ALIAS`.

Keying one association on a value brought in by another (text syntax `reference AgencyRef Agency(AgencyId in DirectorRef);`):

```xml
<ATTRIBUTES>
   <ASSOCIATION_ATTRIBUTE>
      <NAME>AgencyId</NAME>
      <REFERENCE_ALIAS>DirectorRef</REFERENCE_ALIAS>
   </ASSOCIATION_ATTRIBUTE>
</ATTRIBUTES>
```

The `USE_DEFINITION` that provides the key must have **no** `COLUMN_ALIAS` (see [[Entity (Base Server)]]).

---

## New Entity Skeleton

```xml
<?xml version="1.0" encoding="UTF-8"?>
<ENTITY xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="urn:ifsworld-com:schemas:entity_entity">
   <CODE_GENERATION_PROPERTIES>
      <CODE_GENERATION_PROPERTIES>
      </CODE_GENERATION_PROPERTIES>
   </CODE_GENERATION_PROPERTIES>
   <DIAGRAMS>
      <DIAGRAM>
         <NAME>State Machine</NAME>
         <DIAGRAM_TYPE>STATE_MACHINE</DIAGRAM_TYPE>
      </DIAGRAM>
   </DIAGRAMS>
   <NAME>CExampleThing</NAME>
   <COMPONENT>EXAMPLE</COMPONENT>
   <LAYER>Cust</LAYER>
   <ATTRIBUTES>
      <ATTRIBUTE>
         <NAME>ThingNo</NAME>
         <IS_PRIMARY_KEY>1</IS_PRIMARY_KEY>
         <IS_PARENT_KEY>0</IS_PARENT_KEY>
         <IS_PUBLIC>0</IS_PUBLIC>
         <IS_MANDATORY>1</IS_MANDATORY>
         <IS_SERVER_GENERATED>0</IS_SERVER_GENERATED>
         <IS_UPDATE_ALLOWED>0</IS_UPDATE_ALLOWED>
         <IS_UPDATE_ALLOWED_IF_NULL>0</IS_UPDATE_ALLOWED_IF_NULL>
         <IS_DEFAULT_LOV>1</IS_DEFAULT_LOV>
         <IS_QUERYABLE>1</IS_QUERYABLE>
         <IS_DERIVED>0</IS_DERIVED>
         <DATATYPE>NUMBER</DATATYPE>
      </ATTRIBUTE>
      <ATTRIBUTE>
         <NAME>Description</NAME>
         <IS_PRIMARY_KEY>0</IS_PRIMARY_KEY>
         <IS_PARENT_KEY>0</IS_PARENT_KEY>
         <IS_PUBLIC>1</IS_PUBLIC>
         <IS_MANDATORY>1</IS_MANDATORY>
         <IS_SERVER_GENERATED>0</IS_SERVER_GENERATED>
         <IS_UPDATE_ALLOWED>1</IS_UPDATE_ALLOWED>
         <IS_UPDATE_ALLOWED_IF_NULL>0</IS_UPDATE_ALLOWED_IF_NULL>
         <IS_DEFAULT_LOV>1</IS_DEFAULT_LOV>
         <IS_QUERYABLE>1</IS_QUERYABLE>
         <IS_DERIVED>0</IS_DERIVED>
         <DATATYPE>TEXT</DATATYPE>
         <LENGTH>100</LENGTH>
      </ATTRIBUTE>
      <ATTRIBUTE>
         <NAME>Contract</NAME>
         <IS_PRIMARY_KEY>0</IS_PRIMARY_KEY>
         <IS_PARENT_KEY>0</IS_PARENT_KEY>
         <IS_PUBLIC>1</IS_PUBLIC>
         <IS_MANDATORY>1</IS_MANDATORY>
         <IS_SERVER_GENERATED>0</IS_SERVER_GENERATED>
         <IS_UPDATE_ALLOWED>0</IS_UPDATE_ALLOWED>
         <IS_UPDATE_ALLOWED_IF_NULL>0</IS_UPDATE_ALLOWED_IF_NULL>
         <IS_DEFAULT_LOV>1</IS_DEFAULT_LOV>
         <IS_QUERYABLE>1</IS_QUERYABLE>
         <IS_DERIVED>0</IS_DERIVED>
         <DATATYPE>TEXT</DATATYPE>
         <LENGTH>5</LENGTH>
         <FORMAT>UPPERCASE</FORMAT>
      </ATTRIBUTE>
   </ATTRIBUTES>
   <ASSOCIATIONS>
      <ASSOCIATION>
         <NAME>ContractRef</NAME>
         <IS_PARENT>0</IS_PARENT>
         <IS_VIEW_REFERENCE>0</IS_VIEW_REFERENCE>
         <TO_ENTITY>Site</TO_ENTITY>
         <ATTRIBUTES>
            <ASSOCIATION_ATTRIBUTE>
               <NAME>Contract</NAME>
            </ASSOCIATION_ATTRIBUTE>
         </ATTRIBUTES>
      </ASSOCIATION>
   </ASSOCIATIONS>
</ENTITY>
```

The generator adds `ROWVERSION`, `ROWKEY`, `OBJID`, `OBJVERSION` and `OBJKEY` itself. Don't declare them.

---

## Lookup Entity

```xml
   <CODE_GENERATION_PROPERTIES>
      <CODE_GENERATION_PROPERTIES>
         <DB_IMPLEMENTATION>lookup</DB_IMPLEMENTATION>
         <DB_OBJVERSION_STYLE>number</DB_OBJVERSION_STYLE>
         <DB_SORT_COLUMN>SEQ_NO</DB_SORT_COLUMN>
      </CODE_GENERATION_PROPERTIES>
   </CODE_GENERATION_PROPERTIES>
   ...
   <NAME>CExampleColor</NAME>
   <COMPONENT>EXAMPLE</COMPONENT>
   <LAYER>Cust</LAYER>
   <VALIDITY>ActiveHiddenBlocked</VALIDITY>
   <ATTRIBUTES>
      <!-- a TEXT key (the db value), a client-value TEXT, and SEQ_NO NUMBER for sorting -->
   </ATTRIBUTES>
```

(The `<!-- -->` line above is a placeholder in this skill only. Don't write XML comments into real files.) Attributes typed by it: `<DATATYPE>LOOKUP</DATATYPE>` + `<ENUMERATION_NAME>CExampleColor</ENUMERATION_NAME>`. Read a real lookup in the workspace or Core before writing one, and see [[Lookup (Base Server)]].

---

## States

```xml
   <STATES>
      <STATE>
         <NAME>{start}</NAME>
         <STATE_TYPE>INITIAL_STATE</STATE_TYPE>
         <TRANSITIONS>
            <TRANSITION>
               <TO_STATE>Planned</TO_STATE>
            </TRANSITION>
         </TRANSITIONS>
      </STATE>
      <STATE>
         <NAME>Planned</NAME>
         <STATE_TYPE>STATE</STATE_TYPE>
         <ENTRY_ACTIONS>
            <ACTION>
               <DO_ACTION>NotifyPlanner</DO_ACTION>
            </ACTION>
         </ENTRY_ACTIONS>
         <TRANSITIONS>
            <TRANSITION>
               <EVENT>Release</EVENT>
               <CONDITION>IsComplete</CONDITION>
               <TO_STATE>Released</TO_STATE>
            </TRANSITION>
         </TRANSITIONS>
      </STATE>
   </STATES>
```

- `{start}` with `INITIAL_STATE` is the text syntax's `startstate`.
- `TRANSITION` children, in order: `EVENT`, `CONDITION`, `DO_ACTION` (comma-separated), `TO_STATE`.
- The `DIAGRAMS` block holds only the diagram layout. A hand-written entity can keep the minimal `DIAGRAM` (name + type) with no nodes or edges, as almost all Cust entities do.
- An end state is a `STATE` with `STATE_TYPE` `FINAL_STATE`. Like any state it can have `ENTRY_ACTIONS` and `TRANSITIONS` (in 25.1.16 Core, 46 of 181 end states have entry actions and 12 have transitions).
- Superstates and exit actions aren't shown here: read a real Core entity with them (e.g. search Core `.entity` files for `<STATE_TYPE>`) before writing one.
- The generator writes `Finite_State_Machine___` and the event procedures; `CONDITION` and `DO_ACTION` names become methods you implement in the `.plsql`.

---

## Comments

```xml
   <COMMENTS>
      <COMMENT>
         <POSITION>0</POSITION>
         <COMMENT_TEXT>/*
Date    Sign    History
------  ------  ---------------------------------------------------------
YYMMDD  SIGN    Added CDeliveryNote.
*/
</COMMENT_TEXT>
         <SECTION>top</SECTION>
      </COMMENT>
   </COMMENTS>
```

Between `DIAGRAMS` and `NAME`. `SECTION` is `top`, `attributes` or `associations`; `POSITION` is the line within that section. New history lines go at the **top** of the block, right under the header lines, so the newest entry is first (Cust files consistently do this; Core mixes both orders). Same-date entries are newest first too, and a continuation line stays with its entry.

---

## Verify

If the `ifs-dev` MCP server is available:

1. `validate` the file: IFS's parser reports syntax errors with line numbers.
2. `generate` (or `generate_diff`) it: `ERROR` lines report semantic problems such as an unknown `TO_ENTITY` or `ENUMERATION_NAME`.
3. `read_generated` the outputs: `<Entity>-Base.storage` for the table columns, `<Entity>.apv` for each column's `FLAGS=` (compare with the flag table above), `<Entity>.api` for `Get_<Attr>` functions, `<Entity>-Base.plsql` for the `Exist` checks.

Without it, save the file in Developer Studio and check the same generated files under `build/gen`.

---

## Pitfalls

- **Writing text syntax into the file.** Developer Studio shows text; the file is XML.
- **Elements out of order.** Element order is fixed at every level (top level, `ATTRIBUTE`, `ASSOCIATION`, `TRANSITION`).
- **Single-nested code generation properties.** They're always double-nested.
- **Repeating Core attributes in a `-Cust.entity`.** List only what you add.
- **Forgetting the `.cdb`.** The entity changes the generated table definition, but the `.cre` runs only when a component is first installed: on databases that already have the component, new tables and columns arrive only through a `.cdb` script.
- **A derived attribute without its source.** Each `IS_DERIVED` 1 attribute needs a `USE_DEFINITION` or a `DB_SQL_IMPLEMENTATION`.
- **Unprefixed names on Core entities.** A later IFS release can add an attribute with the same name. See [[Customization Naming]].
- **Optional components.** Referencing an entity, enumeration or lookup from a component that may not be installed needs `DYNAMIC_COMPONENT_REFERENCE` on the association or attribute.
- **Comparing an enumeration or lookup in SQL.** In the view, `<attr>` is the decoded client value (`X_API.Decode(col)`) and `<attr>_db` is the stored value. A `fetch`, a `query`'s SQL, or PL/SQL that compares with a database value such as `'START'` must use `<attr>_db`; comparing `<attr>` matches nothing.
