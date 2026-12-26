---
name: marble-views-storage
description: Write and edit IFS Cust-layer database files - .views (adding columns to Core views with @Override VIEW, or replacing a view with @Overtake), .storage (indexes, sequences, extra tables), and .cdb database change scripts that add tables and columns to the database. Use after adding attributes or entities in a -Cust.entity, when a projection needs a column on a view the entity doesn't cover, or when adding an index or sequence.
---

# IFS Cust Views, Storage and Database Change Scripts (`.views`, `.storage`, `.cdb`)

These are plain text files, not XML. Most of what they'd hold is **generated from the `.entity`**: a new attribute gets its table column, view column and API without any hand-written `.views` or `.storage`. You write them by hand only for what the model can't express.

| Need | File |
|---|---|
| New attribute or entity, in the generated table/view/API | `.entity` only (`marble-entity` skill) |
| Get the new table or column **into the database** | `.cdb` (always, for Cust) |
| Column on a Core view other than the entity's main view (`*_Ovw`, `*_Uiv`, `*_Ent`, ...) | `-Cust.views` with `@Override VIEW` |
| Computed column on a view | `-Cust.views` (or a derived attribute in the `.entity`) |
| Index, sequence | `-Cust.storage` |
| Default data, registering a background job | `.ins` |

Every file starts with a `Date  Sign  History` block. New history lines go at the **top** of the block, right under the header lines, so the newest entry is first (Cust files consistently do this; Core mixes both orders). Same-date entries are newest first too, and a continuation line stays with its entry.

Checked against IFS Cloud 25R1 (25.1.16) with the 25R1-GA code generator.

---

## `.cdb`: Database Change Scripts

The generated `.cre` runs only when a component is installed for the first time, and a fresh install skips `.cdb` files. Databases that already have the component get new tables and columns only through `.cdb` scripts, so every new Cust table, and every column added to a Core table, needs one ([[Build a Complete Feature]] walks through it).

1. Generate the entity. Its `.cre` (in `build/gen/db/<comp>/database/<comp>/`, or `read_generated` with the `ifs-dev` MCP server) has the exact SQL.
2. Create the `.cdb` with Developer Studio's **New → Database scripts → Database Change Script...** on the component, named `<MMDDYY>_<Description>_<Component>.cdb`. Cust `.cdb` files aren't listed in `deploy.ini`.
3. Copy the needed blocks from the `.cre`: for a new entity, all of it; for a new column, just that column's `Set_Table_Column` line, as below.

A feature keeps **one** `.cdb` for its whole life. When an entity in the feature gains columns, or a new entity joins it, add to the feature's existing `.cdb` rather than creating a new dated file: new tables go at the end, new columns go into that table's own `Create_Or_Replace_Table` block, and the history gets a new line. `Create_Or_Replace_Table` only adds missing columns, so the grown file can be deployed again; only a change to an existing column needs special care.

Adding a column to a Core table:

```sql
-----------------------------------------------------------------------------
--  Module : ORDER
--
--  File   : 121426_CustomerOrderDeliveryNote_Order.cdb
--
--  IFS Developer Studio Template Version 2.6
--
--  Date    Sign    History
--  ------  ------  ---------------------------------------------------------
--  121426  SIGN    Added c_delivery_note
-----------------------------------------------------------------------------

-----------------------------------------------------------------------------
-------------------- TABLE DEFINITIONS --------------------------------------
-----------------------------------------------------------------------------

DECLARE
   table_name_ VARCHAR2(30) := 'CUSTOMER_ORDER_TAB';
   columns_    Database_SYS.ColumnTabType;
   column_     Database_SYS.ColRec;
BEGIN
   Database_SYS.Reset_Column_Table(columns_);
   Database_SYS.Set_Table_Column(columns_, 'C_DELIVERY_NOTE', 'VARCHAR2(2000)', 'Y');
   Database_SYS.Create_Or_Replace_Table(table_name_, columns_, '&IFSAPP_DATA', NULL, TRUE);
END;
/
```

`Create_Or_Replace_Table` adds the listed columns to the existing table. The last argument of `Set_Table_Column` is `'Y'` for nullable. Copy the type from the `.cre` rather than working it out.

---

## `.views`

Layout:

```sql
-----------------------------------------------------------------------------
--
--  Logical unit: CustomerOrder
--  Component:    ORDER
--
--  IFS Developer Studio Template Version 3.0
--
--  Date    Sign    History
--  ------  ------  ---------------------------------------------------------
--  YYMMDD  SIGN    Description of change
-----------------------------------------------------------------------------

layer Cust;

-------------------- COMMON COLUMN DEFINITIONS ------------------------------

-------------------- PUBLIC VIEW DEFINITIONS --------------------------------

-------------------- PRIVATE VIEW DEFINITIONS -------------------------------
```

### Add columns to a Core view: `@Override VIEW`

List **only the new columns**. The Core columns, `FROM` and `WHERE` are kept; the statement ends with a lone `;`:

```sql
@Override
VIEW Customer_Order_Join IS
SELECT
       Customer_Order_API.C_Get_Delivery_Note(order_no)   c_delivery_note,
       c_region                                           c_region
;
```

- Columns are written against the base view's columns and its table alias, if it has one.
- An enumeration column follows the generated pattern: `Example_Status_API.Decode(status) status, status status_db`.
- The entity's own main view already gets new entity attributes. Override only the *other* views.

### Columns from optional components

Never use `@DynamicComponentDependency` in a `.views` file: a view is always compiled, so use `$IF` with an `$ELSE` that keeps the column:

```sql
@Override
VIEW Customer_Order_Join IS
SELECT
   $IF Component_Example_SYS.INSTALLED $THEN
       Example_Info_API.Get_Code(order_no)   c_example_code
   $ELSE
       NULL                                  c_example_code
   $END
;
```

Any function the view calls must exist on every installation; see [[PL-SQL Annotations]].

### Column properties: `COLUMN`

For a view-only column that needs its own label or flags, declare it under COMMON COLUMN DEFINITIONS:

```sql
COLUMN C_Net_Weight IS
   Flags      = 'A----'
   Datatype   = 'NUMBER'
   Prompt     = 'Net Weight';
```

`Datatype` uses `STRING(n)`, `NUMBER`, `DATE` (see the generated `<Entity>-Base.views` for more: `Ref`, `Lookup`).

### Replace a view: `@Overtake`

`@Overtake Base` / `@Overtake Core` replaces the whole view: you copy the full `SELECT ... FROM ... WHERE` and change it. Later IFS changes to the view no longer reach you, so use it only when you must change existing columns or the join, never just to add columns.

---

## `.storage`

```sql
-----------------------------------------------------------------------------
--
--  Logical unit: CExampleThing
--  Component:    EXAMPLE
--
--  IFS Developer Studio Template Version 3.0
--
--  Date    Sign    History
--  ------  ------  ---------------------------------------------------------
--  YYMMDD  SIGN    Description of change
-----------------------------------------------------------------------------

layer Cust;

-------------------- TABLE DEFINITIONS --------------------------------------

INDEX c_example_thing_ix1 IS c_example_thing_tab (contract, part_no);

-------------------- OTHER DEFINITIONS --------------------------------------

SEQUENCE C_EXAMPLE_THING_SEQ IS INCREMENT BY 1 START WITH 1;
```

- **Never add columns here.** Columns come from the `.entity`.
- An index on a Core table goes in the `-Cust.storage` of that table's entity: `INDEX c_customer_order_ix1 IS customer_order_tab (c_region);`. Prefix index and sequence names.
- A plain table with no entity (rare, e.g. a log table) can be declared with `TABLE name_tab IS (col TYPE NULL, ...);`. Prefer an entity.
- The `.storage` file describes the objects; the `.cdb` creates them in the database. After generating, copy the new `INDEX` / `SEQUENCE` blocks from the `.cre` into the `.cdb`.

---

## `.ins`

Default data and registrations, run on deployment. For example, registering a background job with `Batch_SYS.Register_Batch_Schedule_Method(...)`. Developer Studio creates one next to each new `.cdb`.

A build (build place, the management server) runs the `.ins` automatically. A Developer Studio deploy doesn't: deploy the `.ins` by hand.

### Seed rows: plain `INSERT`s, not the component's own APIs

When the tables are new, a deployment runs the files in this order: `.cdb`, enumerations, entities, **`.ins`**, `.api`, `.apy`, `.svc`, `.cpi`. The `.ins` runs **before** the component's packages are created, so a call such as `C_Example_Type_API.New__(...)` or `C_Example_Type_API.Exists(...)` fails during a build. Whether an API call works depends on the API: framework packages (`Batch_SYS`, `Message_SYS`) and packages of components deployed earlier already exist. Core moves `.ins` files that need objects created later into the `[PostInstallationData]` section of its `deploy.ini`; Cust `.ins` files aren't listed in `deploy.ini`, so they run in the normal order.

Insert seed rows straight into the `_TAB` table. For a lookup:

```sql
-- [CExampleType]
INSERT INTO C_EXAMPLE_TYPE_TAB (EXAMPLE_TYPE, CLIENT_VALUE, ROWVERSION, SEQ_NO, ROWSTATE)
SELECT 'FIRST',  'First',  1, 10, 'Active' FROM DUAL UNION ALL
SELECT 'SECOND', 'Second', 1, 20, 'Active' FROM DUAL
;
```

- `ROWKEY` comes from its column default (`sys_guid()` in the `.cdb`). A lookup's `ROWVERSION` is a number (start at 1); `ROWSTATE` is the validity state.
- An unguarded `INSERT` fails with a duplicate key where the rows already exist, for example when the file is run again by hand. If a file must be rerunnable, add `WHERE NOT EXISTS (SELECT 1 FROM C_EXAMPLE_TYPE_TAB WHERE EXAMPLE_TYPE = '...')` to each `SELECT`; otherwise follow the team's convention.
- Seed only values the code depends on. Test or site data belongs in scripts outside the component.

---

## Verify

With the `ifs-dev` MCP server: `validate` the `.views` or `.storage` file, then `generate` it and `read_generated` the merged, deployable output:

- `<Entity>.apv`: the views with your `@Override` columns merged in, and each column's comment (`FLAGS=`, prompt).
- `<Entity>.cre`: the table, plus your indexes and sequences. This is what you copy into the `.cdb`.

The `-Base.views` and `-Base.storage` files hold only the layer generated from the model, not your Cust additions. The `.cdb` itself isn't generated or checked; compare it with the `.cre` by eye.

## Pitfalls

- **Hand-writing a column the `.entity` should own.** Add the attribute to the entity instead.
- **No `.cdb`.** The generated files change, but the database doesn't.
- **`@DynamicComponentDependency` in `.views`.** Unsupported; use `$IF ... $ELSE NULL ... $END`.
- **`@Overtake` to add a column.** `@Override` adds columns and keeps you on IFS's updates.
- **Repeating Core columns in an `@Override VIEW`.** List only the new ones.
