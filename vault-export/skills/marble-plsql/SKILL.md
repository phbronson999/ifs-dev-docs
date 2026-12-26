---
name: marble-plsql
description: Write and edit IFS Cust-layer PL/SQL source (.plsql for entities and utilities, .plsvc for projection implementations). Use when overriding Core methods with @Override or @Overtake and super(), adding business rules to Check_Insert___/Check_Update___/Insert___/Update___, writing new Cust methods, raising IFS errors, handling attr_ strings, implementing projection actions/functions or CRUD overrides in a .plsvc, or guarding code for optional components.
---

# IFS Cust PL/SQL Skill (`.plsql`, `.plsvc`)

`.plsql` and `.plsvc` files are plain text (not XML). IFS layers them: the generator writes a `Base` layer from the model, Core adds `<Name>.plsql`, and your `<Name>-Cust.plsql` sits on top. At build time the layers are merged into one Oracle package, so a Cust file contains **only what it adds or changes**.

Annotation reference: [[PL-SQL Annotations]]. Checked against IFS Cloud 25R1 (25.1.16) with the 25R1-GA code generator.

---

## Common Workflows

### 1. Add a Business Rule to a Core Entity

1. Find the method to hook. Read the generated Base file (`build/gen/db/<comp>/database/<comp>/<Entity>-Base.plsql`, or `read_generated` with the `ifs-dev` MCP server) and the Core `<Entity>.plsql`. With the MCP server, `find` and `trace` show what already overrides it and what it calls.
2. Pick the hook:

| Goal | Override | Where your code goes |
|---|---|---|
| Validate a new record | `Check_Insert___` | Before or after `super` |
| Validate a change | `Check_Update___` | Before or after `super` |
| Validate both | `Check_Common___` | After `super` |
| Default values for a new record | `Prepare_Insert___` | After `super` (`Client_SYS.Add_To_Attr`) |
| Side effect after a record is written | `Insert___` / `Update___` | After `super` |
| Block or clean up a delete | `Check_Delete___` / `Delete___` | Before / after `super` |
| React to a state change | `Finite_State_Set___` | After `super` |

3. Copy the method's **exact signature** from the layer below: every parameter, mode, type and `DEFAULT`. Add `@Override` and call `super(...)` with every parameter, in order.
4. Generate the `-Cust.plsql` and check for errors.

These are the methods Cust code overrides most (counted in a real 25R1 Cust workspace): `Insert___`, `Update___`, `Check_Insert___`, `Check_Update___`, then `Modify___`, `Delete___`, `Finite_State_Set___`. `Unpack___` is rarely the right hook.

### 2. Add a New Method

Prefix its name ([[Customization Naming]]), pick the suffix, and put it in the template section (below) that matches the suffix, as Core does:

| Suffix | Section | Example |
|---|---|---|
| `___` | LU SPECIFIC IMPLEMENTATION METHODS: declared only in the package body, so only the package itself can call it | `C_Calc_Weight___` |
| `__` | LU SPECIFIC PRIVATE METHODS | `C_Recalculate__` |
| `_` | LU SPECIFIC PROTECTED METHODS | `C_Refresh_Lines_` |
| none | LU SPECIFIC PUBLIC METHODS: anyone can call it through `<Name>_API` | `C_Get_Total_Weight` |

A `___` function is declared only in the package body, so SQL can't call it, not even inside its own package (`PLS-00231: function ... may not be used in SQL`, found only when the package compiles on deploy). Assign the result to a variable first: `enc_ := C_Encrypt___(value_);`, then use `enc_` in the statement.

### 3. Implement a Projection Action or Function (`.plsvc`)

1. The projection's `action DoIt` / `function GetIt` (`marble-projection` skill) is implemented in `<Projection>-Cust.plsvc` as `Do_It___` / `Get_It___`: PascalCase split into words, with `___`.
2. Parameters keep their names, lower case with `_` added: `parameter OrderNo Text` → `order_no_ IN VARCHAR2`.
3. An action or function bound to an entity takes `key_ IN <Entity>_Key` first; on a virtual, `key_ IN <Virtual>_Virtual_Key` (read the record with `Get_Record___(key_)`). An action that returns messages also takes `info_ IN OUT VARCHAR2`.
4. Generate the projection and read the generated `<Projection>-Base.plsvc` / `.svc` for the exact names and record types IFS expects.

---

## File Template (`.plsql`)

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

-------------------- PUBLIC DECLARATIONS ------------------------------------


-------------------- PRIVATE DECLARATIONS -----------------------------------


-------------------- LU SPECIFIC IMPLEMENTATION METHODS ---------------------


-------------------- LU SPECIFIC PRIVATE METHODS ----------------------------


-------------------- LU SPECIFIC PROTECTED METHODS --------------------------


-------------------- LU SPECIFIC PUBLIC METHODS -----------------------------


-------------------- LU CUST NEW METHODS -------------------------------------
```

- Overrides of `___` methods (`Check_Insert___`, `Insert___`) go under LU SPECIFIC IMPLEMENTATION METHODS; new methods under the section for their suffix. The build doesn't enforce sections, but keep them for readers and tools that search for the marker lines.
- Developer Studio's template adds the last marker, `LU <LAYER> NEW METHODS`, to every file outside the Core layer. Real Cust files almost always leave it empty: new methods go in the section for their suffix.
- `layer Cust;` is required.
- Add a history line on every change. New history lines go at the **top** of the block, right under the header lines, so the newest entry is first (Cust files consistently do this; Core mixes both orders). Same-date entries are newest first too, and a continuation line stays with its entry.
- A `.plsvc` has the same header with `--  Logical unit: <Projection>`, then `layer Cust;`, then the methods, with no section markers.

---

## Overriding

```sql
@Override
PROCEDURE Check_Insert___ (
   newrec_ IN OUT c_example_thing_tab%ROWTYPE,
   indrec_ IN OUT Indicator_Rec,
   attr_   IN OUT VARCHAR2 )
IS
BEGIN
   IF newrec_.quantity < 0 THEN
      Error_SYS.Record_General(lu_name_, 'CNEGQTY: Quantity can''t be negative.');
   END IF;
   super(newrec_, indrec_, attr_);
END Check_Insert___;
```

```sql
@Override
PROCEDURE Insert___ (
   objid_      OUT    VARCHAR2,
   objversion_ OUT    VARCHAR2,
   newrec_     IN OUT c_example_thing_tab%ROWTYPE,
   attr_       IN OUT VARCHAR2 )
IS
BEGIN
   super(objid_, objversion_, newrec_, attr_);
   C_Log_Created___(newrec_);   -- after super: the record exists now
END Insert___;
```

- `@Override` on its own line directly above `PROCEDURE`/`FUNCTION`. Stack other annotations one per line.
- **The signature must match the layer below exactly.** Some Core methods have extra defaulted parameters (`Check_Insert___` on some entities takes several more); copy them all and pass them all to `super`.
- `super(...)` is lower case, without a package name.
- To change a value before the base runs, change `newrec_` (or a copy you pass to `super`) before the call.
- `@Overtake Core` (or `@Overtake Base`) replaces the method completely, with no `super`: you copy the whole body and change it. Later IFS fixes to that method no longer reach you, so prefer `@Override`. To change one statement, use `$SEARCH`/`$REPLACE` inside the `@Overtake` method ([[PL-SQL Annotations]]).

---

## IFS Idioms

**Errors.** `lu_name_` is a constant in every entity and utility package:

```sql
Error_SYS.Record_General(lu_name_, 'CNOTALLOWED: Order :P1 can''t be moved to site :P2.', order_no_, contract_);
Error_SYS.Appl_General(lu_name_, 'CNODELETE: Removal is not permitted.');
```

The text before the colon is the message key: upper case, prefixed, unique within the LU. `:P1`, `:P2`, ... are filled from the extra arguments. Double `'` inside the string.

**`attr_` strings** carry column values between layers, keyed by upper-case column names:

```sql
Client_SYS.Clear_Attr(attr_);
Client_SYS.Add_To_Attr('QUANTITY', 0, attr_);
value_ := Client_SYS.Get_Item_Value('ORDER_NO', attr_);
Client_SYS.Set_Item_Value('STATUS_DB', 'OPEN', attr_);   -- enumeration columns: use the _DB name for the db value
```

**Change detection:** `Validate_SYS.Is_Changed(oldrec_.quantity, newrec_.quantity)`.

**Reading other entities:** call their public API (`Inventory_Part_API.Get_Description(contract_, part_no_)`, `Xxx_API.Get(...)` returns a `Public_Rec`). Use the views, not `_TAB` tables, from outside the owning LU.

**Naming:** parameters and local variables end in `_` (`order_no_`, `rec_`). Cursors are lower case (`get_lines`). Always close a method with `END <Name>;`.

**Background jobs:** `Transaction_SYS.Deferred_Call(...)`.

**Notifying a user in Aurena:** call `Fnd_Stream_API.Create_New_Notification(from_user_, to_user_, notes_, web_url_, header_, message_, reference_, notify_app_)`, which writes a stream item of type `NOTIFICATION` (pass `NULL` for `notify_app_` unless you also want a mobile push). Items written with `Fnd_Stream_API.New_Stream_Item` and stream type `Fnd_Stream_Type_API.DB_GENERAL` don't show in Aurena's notification panel.

**Transactions:** don't `COMMIT` in business logic. Every transaction statement (`COMMIT`, `ROLLBACK`, `SAVEPOINT x`, `ROLLBACK TO x`) needs `@ApproveTransactionStatement(<YYYY-MM-DD>,<sign>)` on the line directly before it, or `validate` and the build reject it with `Transactional statement. Needs to be approved with the @ApproveTransactionStatement annotation.` A savepoint per row lets a loop roll back one failed row and carry on:

```sql
FOR rec_ IN get_rows LOOP
   BEGIN
      @ApproveTransactionStatement(2026-01-15,SIGN)
      SAVEPOINT c_process_row;
      C_Process_Row___(rec_);
   EXCEPTION
      WHEN OTHERS THEN
         @ApproveTransactionStatement(2026-01-15,SIGN)
         ROLLBACK TO c_process_row;
         C_Log_Error___(rec_, SQLERRM);   -- record the error on the row, then continue
   END;
END LOOP;
```

---

## Optional Components

Most deployment failures in Cust code come from getting this wrong. **The guards must match the `[Connections]` in the `deploy.ini` of the component the file belongs to.** See [[Dynamic Component Dependencies]].

| Where the code lives | What it calls | `deploy.ini` | In the code |
|---|---|---|---|
| Your own component (`EXAMPLE`) | IFS components | List each one `STATIC` in `EXAMPLE`'s `deploy.ini` | Call directly. No annotation, no `$IF` |
| A Core component (`-Cust.plsql` in `order`) | Your component | Add `Example=DYNAMIC` to that component's `deploy.ini` (a workspace copy of the Core one) | Follow the rules below |
| Any component | A component it lists `DYNAMIC` | Already listed | Follow the rules below |

Never make two components `STATIC` to each other. That's a circular dependency.

**Rules for a `DYNAMIC` dependency:**

`@DynamicComponentDependency` is allowed **only on `___` implementation methods** (not in the package spec). It is rejected on public methods, and Core never uses it on `__` methods.

```sql
@DynamicComponentDependency EXAMPLE
PROCEDURE C_Notify_Example___ (
   order_no_ IN VARCHAR2 )
IS
BEGIN
   Example_Notify_API.Send(order_no_);
END C_Notify_Example___;
```

and every call to it is guarded:

```sql
$IF Component_Example_SYS.INSTALLED $THEN
   C_Notify_Example___(newrec_.order_no);
$END
```

- Write `$IF` / `$END` at the start of the line.
- **A public method can't take the annotation.** If a public method in a Core component needs your component (say you add `C_Get_Example_Info` to `Customer_Order_API` so it can be called from outside), guard its body with `$IF ... $ELSE ... $END` instead. Do this even if nothing calls it yet. The package then compiles when `EXAMPLE` isn't there yet, and the build deploys it again when `EXAMPLE` is deployed:

  ```sql
  FUNCTION C_Get_Example_Info (
     order_no_ IN VARCHAR2 ) RETURN VARCHAR2
  IS
  BEGIN
  $IF Component_Example_SYS.INSTALLED $THEN
     RETURN Example_Info_API.Get_Info(order_no_);
  $ELSE
     RETURN NULL;
  $END
  END C_Get_Example_Info;
  ```

- **A function used by a view (`DB_SQL_IMPLEMENTATION`, `.views`) or a `.plsvc` must not rely on the annotation alone**: use the same `$IF ... $ELSE ... $END` body. See [[PL-SQL Annotations]].

---

## `.plsvc` CRUD Overrides

```sql
@Override
PROCEDURE CRUD_Create___ (
   etag_   IN OUT VARCHAR2,
   key_    IN OUT C_Example_Thing_Key,
   attr_   IN OUT VARCHAR2,
   info_   OUT    VARCHAR2,
   action_ IN     VARCHAR2 )
IS
BEGIN
   Client_SYS.Set_Item_Value('DESCRIPTION', UPPER(Client_SYS.Get_Item_Value('DESCRIPTION', attr_)), attr_);
   super(etag_, key_, attr_, info_, action_);
END CRUD_Create___;
```

`CRUD_Default___ (key_, attr_ IN OUT, info_ OUT)` sets defaults after `super`; `CRUD_Update___` and `CRUD_Delete___` follow the `CRUD_Create___` shape. Copy the exact signature from the generated `<Projection>-Base.plsvc`. Business rules belong in the entity's `.plsql` (so every caller gets them), not in the `.plsvc`.

---

## Verify

With the `ifs-dev` MCP server: `validate` the file, then `generate` it. **Always run both.**

- `validate` parses the PL/SQL and catches syntax errors in method bodies, such as a missing `END IF;`. It can point a few lines past the real mistake, at the end of the method. **`generate` doesn't check bodies**: it merges broken PL/SQL into the package without an error.
- Generating a `-Cust.plsql` regenerates its entity (or utility) and merges all layers into `<Name>.apy`. Your methods appear there next to the ones they override, traced as `<Method> (Base)` / `(Cust)`.
- An `@Override` with no matching method in the layers below fails with `ERROR : Method X in layer Cust overrides, but no matching method or function signature was found. (X(<parameter types>))`. That covers both a wrong signature and a method that doesn't exist.
- **The generator stops at the first such error.** Fix it and generate again until it's clean.
- `generate_diff` shows what your change does to the merged package.
- `findings` for the file (rules `CONNECTION_MISSING` and `DYNAMIC_NOT_GUARDED`) checks your calls against `deploy.ini`: a component missing from `[Connections]`, or a `DYNAMIC` one used without a guard. If it suggests annotating a public method, use `$IF ... $ELSE ... $END` instead (see [Optional Components](#optional-components)).

`validate` and `generate` don't check names or types inside method bodies: a misspelled column or API call only fails when Oracle compiles the deployed package, which the developer does from Developer Studio.

## Pitfalls

- **Signature mismatch on `@Override`.** Copy it from the generated Base or the Core file, including defaulted parameters.
- **Forgetting `super`** in an `@Override` silently drops the Core behavior.
- **Validation in `Insert___`.** By then the record is being written; validate in `Check_*___`.
- **`@Overtake` when `@Override` would do.** It cuts you off from IFS fixes to that method.
- **Guards that don't match `deploy.ini`.** Calling a `DYNAMIC` component without guards fails on deployment when it isn't installed yet. Guard with the annotation on `___` methods and `$IF` around each call, or with `$IF ... $ELSE ... $END` inside public methods. For a `STATIC` dependency, call it directly.
- **`@DynamicComponentDependency` on a public method.** It's rejected; use `$IF ... $ELSE ... $END` in the body.
- **Editing generated files** (`*-Base.plsql`, `.api`, `.apy` under `build/gen`). They're overwritten on the next generation.
