---
title: PLSVC File
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - plsvc
  - .plsvc
  - projection implementation
  - service package
  - ${PROJECTION}
  - CRUD_Create___
related:
  - '[[Projection File Structure]]'
  - '[[Action]]'
  - '[[Function]]'
  - '[[Virtual]]'
  - '[[PL-SQL Annotations]]'
---

# PLSVC File

A ==.plsvc== file holds the PL/SQL implementation of a projection or fragment: its actions and functions, and any changes to the generated create, update, and delete logic. It has the same name as the model it implements, in the component's `source/<comp>/database/` folder:

| Model | Implementation |
|-------|----------------|
| `model/example/ExampleHandling.projection` | `source/example/database/ExampleHandling.plsvc` |
| `model/example/ExampleAssistant-Cust.fragment` | `source/example/database/ExampleAssistant-Cust.plsvc` |

Checked against IFS Cloud 25R1 (25.1.16).

---

## The Generated Service Package

At build time each projection becomes one PL/SQL package, `<Projection>_SVC` in snake case (`ExampleHandling` → `Example_Handling_SVC`). The build generates `<Projection>-Base.plsvc` with the standard code for every entity, virtual, action, and function, then combines it with your `.plsvc` and the `.plsvc` of every included fragment. A fragment has no package of its own: its code ends up in each projection that includes it.

For each action, the generated code adds a public wrapper that checks the user's access and then calls your method:

```sql
-- generated, don't edit
PROCEDURE Do_Release_Order (...)
...
   Security_SYS.Check_Access_Projection_Action('ExampleHandling', 'ReleaseOrder');
   Release_Order___(...);
```

---

## Implementing Actions and Functions

An action or function becomes a method with the name in PL/SQL form and three trailing underscores. Parameters become lower case with a trailing underscore.

| Projection | `.plsvc` |
|-----------|----------|
| `action ReleaseOrder { parameter OrderNo Text; }` | `PROCEDURE Release_Order___ (order_no_ IN VARCHAR2)` |
| `action ReleaseOrder Text { ... }` | `FUNCTION Release_Order___ (...) RETURN VARCHAR2` |
| `function GetTotals Structure(TotalsStructure) { ... }` | `FUNCTION Get_Totals___ (...) RETURN Totals_Structure_Rec` |

| Projection type | PL/SQL type |
|-----------------|-------------|
| `Text` | `VARCHAR2` |
| `Number` | `NUMBER` |
| `Boolean` | `BOOLEAN` |
| `Structure(X)` | `X_Rec` (e.g. `Totals_Structure_Rec`) |
| `List<Text>` | `Text_Arr` |

```sql
FUNCTION Get_Totals___ (
   company_   IN VARCHAR2,
   ledger_id_ IN VARCHAR2 ) RETURN Totals_Structure_Rec
IS
   rec_ Totals_Structure_Rec;
BEGIN
   ...
   RETURN rec_;
END Get_Totals___;
```

An action declared inside a virtual or entity receives the row's key as `key_`. Read the row with `Get_Record___`:

```sql
PROCEDURE Process_Lines___ (
   key_ IN Example_Virtual_Key )
IS
   rec_ Example_Virtual_Rec;
BEGIN
   rec_ := Get_Record___(key_);
   ...
END Process_Lines___;
```

---

## Overriding the Generated CRUD Methods

Use `@Override` to add logic around a generated method, and call the original with `super(...)`. Most overrides in core are on these methods:

| Method | When it runs |
|--------|--------------|
| `CRUD_Create___` | A new record is saved |
| `CRUD_Update___` | A changed record is saved |
| `CRUD_Default___` | A new record is started; sets default values |
| `CRUD_Default_Copy___` | A record is duplicated |
| `CRUD_Delete___` | A record is deleted |

```sql
@Override
PROCEDURE CRUD_Create___ (
   etag_   IN OUT VARCHAR2,
   key_    IN OUT Example_Virtual_Key,
   attr_   IN OUT VARCHAR2,
   info_   OUT    VARCHAR2,
   action_ IN     VARCHAR2 )
IS
BEGIN
   --Add pre-processing code here
   super(etag_, key_, attr_, info_, action_);
   --Add post-processing code here
END CRUD_Create___;
```

`CRUD_Default___` takes the record instead: `super(rec_);`. `CRUD_Delete___` has no `attr_`: `super(etag_, key_, info_, action_);`.

`@Overtake` replaces the generated method without calling `super(...)`. It's much rarer. See [[PL-SQL Annotations]].

---

## The `${PROJECTION}` Placeholder

`${PROJECTION}` is replaced at build time with the name of the projection the code is built into. This matters most in a fragment's `.plsvc`, because the fragment can be included in several projections. It has two uses (about 2,650 in core):

- **Virtual tables**, by far the most common. Each virtual has a generated table named `<PROJECTION>_<VIRTUAL>_VRT` (see [[Virtual]]):
  ```sql
  SELECT COUNT(*)
     INTO count_
     FROM ${PROJECTION}_EXAMPLE_LINE_VIRTUAL_VRT
    WHERE parent_objkey = key_.objkey;
  ```
- **The projection's name as a string:** `WHERE projection = '${PROJECTION}'`.

Other `${...}` strings in core `.plsvc` files, such as `${MODEL_NAME}` or `${SERVICE_WEB_USER}`, aren't build placeholders: they're tokens in text or XML templates that the code replaces itself.

---

## See Also

- [[Projection File Structure]] — the model the `.plsvc` implements
- [[Action]] and [[Function]] — what the `.plsvc` implements
- [[Java Implementation]] — implementing an action or function in Java instead
- [[Virtual]] — virtual tables and CRUD overrides
- [[PL-SQL Annotations]] — `@Override`, `@Overtake`, and the rest
