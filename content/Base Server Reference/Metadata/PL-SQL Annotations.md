---
title: PL/SQL Annotations
publish: true
tags:
  - ifs-base-server
  - ifs-base-server/source
aliases:
  - plsql annotations
  - '@Override'
  - '@Overtake'
  - '@Final'
  - '@SecurityCheck'
  - '@UncheckedAccess'
  - '@IgnoreUnitTest'
  - '@DynamicComponentDependency'
  - annotations
related:
  - '[[Entity (Base Server)]]'
  - '[[Utility (Base Server)]]'
---

# PL/SQL Annotations

PL/SQL annotations are lines starting with `@` in `.plsql` and `.plsvc` files. Most go directly before a procedure or function; `@ApproveTransactionStatement` and `@ApproveDynamicStatement` go before the statement they approve. They're read when the code is built, and Oracle never sees them: some change the generated code (`@Override`, `@Overtake`, `@DynamicComponentDependency`), others approve code that would otherwise be flagged.

```sql
@AnnotationName [arguments]
PROCEDURE Procedure_Name___ ...
```

Listed below from most to least used in IFS Cloud 25.1.16 core. IFS's own list is in the [Developer Studio reference: Annotations](https://developer.ifs.com/assets/pages/devstudioreference/generated/base/server/120_plsql_source/700_annotations/default.htm).

---

## `@UncheckedAccess`

The most used annotation (about 31,000 in core). Marks a method that can be called without a method security check, typically a `Get_...` function.

```sql
@UncheckedAccess
FUNCTION Get_State (
   order_no_ IN VARCHAR2 ) RETURN VARCHAR2
IS
BEGIN
   ...
END Get_State;
```

---

## `@Override`

Overrides the same method from the layer below and can call it with `super(...)`, passing the same parameters. Core uses it as much as customizations do (about 25,700 times), mostly on the generated `___` implementation methods such as `Check_Insert___`, `Insert___`, or `Raise_Record_Not_Exist___`.

```sql
@Override
PROCEDURE Check_Insert___ (
   newrec_ IN OUT example_record_tab%ROWTYPE,
   indrec_ IN OUT Indicator_Rec,
   attr_   IN OUT VARCHAR2 )
IS
BEGIN
   super(newrec_, indrec_, attr_);   -- run the original implementation
   -- additional checks
END Check_Insert___;
```

> [!note] `super()` in Overrides
> `super(...)` calls the implementation being overridden, so you can add logic before or after it without copying the whole method.

---

## `@IgnoreUnitTest`

Excludes a method from unit test requirements, with a reason:

```sql
@IgnoreUnitTest TrivialFunction
PROCEDURE Validate_Insert_Modify___ (
```

Reasons used in core, by count: `TrivialFunction`, `DMLOperation`, `NoOutParams`, `MethodOverride`, `PipelinedFunction`.

---

## `@ApproveDynamicStatement`

Approves a dynamic SQL statement such as `EXECUTE IMMEDIATE`. It goes directly before the statement, with the approval date and user:

```sql
BEGIN
   @ApproveDynamicStatement(2025-01-15,cuser)
   EXECUTE IMMEDIATE stmt_ USING value_;
END;
```

---

## `@ApproveTransactionStatement`

Approves an explicit `COMMIT`, `ROLLBACK`, or `SAVEPOINT`. Like `@ApproveDynamicStatement`, it goes directly before the statement, with a date and user:

```sql
   @ApproveTransactionStatement(2025-01-15,cuser)
   COMMIT;
```

---

## `@DynamicComponentDependency`

Marks code that depends on a component that may not be installed, one listed as `DYNAMIC` in the component's `deploy.ini`. The build turns the annotation into conditional compilation, `$IF Component_<Comp>_SYS.INSTALLED $THEN ... $END`, so the code is left out where the component is missing.

```sql
@DynamicComponentDependency PROJ
PROCEDURE Link_To_Project___ (
   objkey_     IN VARCHAR2,
   project_id_ IN VARCHAR2 )
IS
BEGIN
   Project_Connection_Util_API.Create_Connection('ExampleRecord', objkey_, project_id_);
END Link_To_Project___;
```

> [!warning] Always Annotate Optional Component Dependencies
> If your PL/SQL code calls an API from a component that is not always installed (e.g., `PROJ`, `CBSINT`), you **must** annotate it with `@DynamicComponentDependency <COMPONENT>`. Without it, deployment fails on any installation that doesn't have that component.

### Manual `$IF` for Functions Consumed by Views or `.plsvc`

`@DynamicComponentDependency` alone is only safe when the annotated procedure or function is called **exclusively from other PL/SQL**. If a `.views` file or a `.plsvc` service implementation references it too, most commonly through `DbSqlImplementation` on a derived entity attribute, the annotation is not enough: use a manual `$IF Component_<Comp>_SYS.INSTALLED $THEN ... $ELSE ... $END` around the body instead.

```sql
@DynamicComponentDependency PROJ
FUNCTION C_Decode_Project_List (
   db_list_ IN VARCHAR2 ) RETURN VARCHAR2
IS
   full_client_list_ VARCHAR2(32000);
   full_db_list_     VARCHAR2(32000);
BEGIN
   IF (db_list_ IS NULL) THEN
      RETURN NULL;
   END IF;
   C_Enumerate_Projects(full_client_list_);
   full_client_list_ := replace(full_client_list_, Client_SYS.field_separator_, Client_SYS.text_separator_);
   C_Enumerate_Projects_Db(full_db_list_);
   full_db_list_ := replace(full_db_list_, Client_SYS.field_separator_, Client_SYS.text_separator_);
   RETURN Domain_SYS.Decode_List_(full_client_list_, full_db_list_, db_list_);
END C_Decode_Project_List;
```

This compiles fine on its own. But once an entity's derived attribute wires it up:

```marble
public CProjectListDesc TEXT(2000) A----/DERIVED {
   DbSqlImplementation "Example_Record_API.C_Decode_Project_List(c_project_list)";
}
```

The generated `.views` file calls `C_Decode_Project_List` unconditionally. On an installation without `PROJ`, the view references a function that doesn't exist, and deployment fails.

The fix is to replace the annotation with a manual `$IF`, so the function itself is **always** declared and compiled, and only its behavior is conditional:

```sql
FUNCTION C_Decode_Project_List (
   db_list_ IN VARCHAR2 ) RETURN VARCHAR2
IS
   full_client_list_ VARCHAR2(32000);
   full_db_list_     VARCHAR2(32000);
BEGIN
   IF (db_list_ IS NULL) THEN
      RETURN NULL;
   END IF;

   $IF Component_Proj_SYS.INSTALLED $THEN
      C_Enumerate_Projects(full_client_list_);
      full_client_list_ := replace(full_client_list_, Client_SYS.field_separator_, Client_SYS.text_separator_);
      C_Enumerate_Projects_Db(full_db_list_);
      full_db_list_ := replace(full_db_list_, Client_SYS.field_separator_, Client_SYS.text_separator_);
      RETURN Domain_SYS.Decode_List_(full_client_list_, full_db_list_, db_list_);
   $ELSE
      RETURN NULL;
   $END
END C_Decode_Project_List;
```

> [!danger] `.views` Overrides Must Always Use `$IF`, Never the Annotation Alone
> When overriding a `.views` file, `@DynamicComponentDependency` by itself is **unsupported**. Always use the manual `$IF Component_<Comp>_SYS.INSTALLED $THEN ... $ELSE ... $END` form. A view is always compiled against the database, so an annotation-only function it depends on is guaranteed to break deployment on installations without the component. This same rule applies to `.plsvc` files.

### `$IF` Inside Declarations

`$IF` isn't limited to guarding executable statements. It can also wrap a **declaration**, which makes something conditional that PL/SQL's own syntax would never allow to be conditional. This is useful when a declaration (e.g. a `CURSOR`) refers to something, like a table, that only exists when the optional component is installed.

```sql
PROCEDURE C_Enumerate_Projects_Db (
   db_values_ OUT VARCHAR2 )
IS
   temp_ VARCHAR2(32000);

   $IF Component_Proj_SYS.INSTALLED $THEN
      CURSOR get_db_values IS
         SELECT project_id
         FROM   project_tab
         ORDER  BY project_id ASC;
   $END
BEGIN
   $IF Component_Proj_SYS.INSTALLED $THEN
      FOR rec_ IN get_db_values LOOP
         temp_ := temp_||rec_.project_id||Client_SYS.field_separator_;
      END LOOP;
   $END
   db_values_ := temp_;
END C_Enumerate_Projects_Db;
```

Here `project_tab` only exists when the component is installed, so the `CURSOR` declaration itself is wrapped in `$IF ... $END`, with the matching usage (`FOR rec_ IN get_db_values LOOP`) wrapped the same way in the body. `@DynamicComponentDependency` can't express this: it annotates a whole procedure or function, never a declaration inside one.

---

## `@SecurityCheck`

Declares the security check a method performs, written as a call: `<Lu>.<Check>(<arguments>)`.

```sql
@SecurityCheck Company.UserAuthorized(company_)
PROCEDURE Get_Log_Code_Part (
   code_part_ OUT VARCHAR2,
   company_   IN  VARCHAR2 )
IS
BEGIN
   ...
END Get_Log_Code_Part;
```

---

## `@ServerOnlyAccess`

Marks a procedure as callable only from server-side code, not directly from Aurena/projection layer actions.

---

## `@AllowTableOrViewAccess`

Permits direct access to a named table or view, given as the argument:

```sql
@AllowTableOrViewAccess COLS
```

---

## `@Overtake`

Replaces a method from a named layer completely, without calling it. The layer is `Base` (the generated code) or `Core`:

```sql
@Overtake Core
PROCEDURE Check_Insert___ (
   newrec_ IN OUT example_record_tab%ROWTYPE,
   indrec_ IN OUT Indicator_Rec,
   attr_   IN OUT VARCHAR2 )
IS
BEGIN
   -- replaces the Core implementation; no super()
   ...
END Check_Insert___;
```

In core, the layer is often followed by an approval, e.g. `@Overtake Base (approved: 2022-02-28, cuser)`.

### `$SEARCH`: Changing Part of an Overtaken Method

Inside an `@Overtake` method, `$SEARCH` finds a piece of the lower layer's code and changes only that piece, so you don't have to copy the whole method. Each block ends with `$END`:

| Form | Effect |
|------|--------|
| `$SEARCH <code>` `$REPLACE <new code>` `$END` | Replace the code (an empty `$REPLACE` deletes it) |
| `$SEARCH <code>` `$APPEND <new code>` `$END` | Add code after it |
| `$PREPEND <new code>` `$SEARCH <code>` `$END` | Add code before it |
| `$ADD <declaration>` `$END` | Add a declaration in the `IS` section |

```sql
@Overtake Core
PROCEDURE Check_Common___ (
   ...
IS
BEGIN
   $SEARCH
      Doc_Title_API.Exist(newrec_.doc_class, newrec_.doc_no);
   $REPLACE
      C_Doc_Title_Util_API.Exist(newrec_.doc_class, newrec_.doc_no);
   $END
END Check_Common___;
```

The code must still parse with the `$` lines read as comments; if it can't, use the `$TEXTSEARCH` / `$TEXTREPLACE` / ... variants. A `$` keyword inside a `--` comment is still processed, so comment one out with `/* */`. Core uses `$SEARCH` in 19 `.plsql` files.

---

## `@Final`

Prevents the method from being overridden in a higher layer. Used almost only on `___` implementation methods.

```sql
@Final
FUNCTION Get_Etag___ (
   ...
```

---

## `@Deprecated`

Marks a procedure or function as deprecated.

```sql
@Deprecated
FUNCTION Get_Old_Value (
   ...
```

---

## Quick Reference Table

Ordered by usage in 25.1.16 core.

| Annotation | Placed before | Purpose |
|-----------|---------------|---------|
| `@UncheckedAccess` | Method | Callable without a method security check |
| `@Override` | Method | Override the method from the layer below; `super(...)` calls it |
| `@IgnoreUnitTest <Reason>` | Method | Exclude from unit test requirements |
| `@ApproveDynamicStatement(<date>,<user>)` | Statement | Approve dynamic SQL |
| `@ApproveTransactionStatement(<date>,<user>)` | Statement | Approve `COMMIT` / `ROLLBACK` / `SAVEPOINT` |
| `@DynamicComponentDependency <Comp>` | Method | Depends on an optional component |
| `@SecurityCheck <Lu>.<Check>(...)` | Method | Declares the security check performed |
| `@ServerOnlyAccess` | Method | Server-side calls only |
| `@AllowTableOrViewAccess <Name>` | Package or method | Allow direct access to a table or view |
| `@ApproveGlobalVariable` | Declaration | Allow a package-level global variable |
| `@IgnoreTableOrViewAccess` | | Rare (about 250 in core) |
| `@Overtake <Layer>` | Method | Replace the method from `Base` or `Core` without `super()` |
| `@Final` | Method | Prevent overriding |
| `@Deprecated` | Method | Mark as deprecated |
| `@ApproveScaViolation` | | Rare (about 50 in core) |
| `@ObjectConnectionMethod` | Method | Rare (about 40 in core) |
| `@SecurityCheckIfNotNull` | Method | Rare (6 in core) |
| `@RmcomAccessCheck` | Method | About 130 in core; IFS's page has no description |
| `@ExcludeValidityViewComment` | `VIEW` | Leave out the data validity comments on a view of a validity-enabled entity (11 in core) |
| `@UpdateAnalyzer #Comment=<text>` | Method | Ext/Cust only: Update Analyzer always reports the method as high impact |

Also in IFS's list, with no use in 25.1.16 core:

| Annotation | Note |
|-----------|------|
| `@ReadOnlyAccess` | Deprecated: replaced by `@UncheckedAccess` |
| `@DynamicDependency <condition>` | Compiles the method only when a condition is true (`$IF <condition> $THEN ... $END`) |
| `@ProjectAccessCheck`, `@ProjectAccessFilter` | IFS's pages have no description |
| `@IgnoreCursorWhereClause`, `@IgnoreMissingMethodDef`, `@IgnoreMissingSysInit` | Obsolete since IFS Applications 9 |

---

## See Also

- [[Entity (Base Server)]] — entity model that generates the PL/SQL skeleton
- [[Utility (Base Server)]] — utility model for stateless packages
