---
title: Singleton
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - singleton definition
  - SingletonSetDefinition
  - single-record datasource
related:
  - '[[Query]]'
  - '[[Entity]]'
  - '[[Entityset]]'
  - '[[Structure]]'
  - '[[../../Client/Layout/Singleton|Singleton (Client)]]'
---

# Singleton

A ==singleton== is a datasource that returns a single record, typically the one for the current user. In a projection it goes under the `SINGLETONS` section divider, next to `entity`, `query`, and `structure`.

> [!note] Rare in Projections
> No `.projection` file in IFS Cloud 25.1.16 core declares a `singleton`. Singletons are used almost entirely on the client side: 907 core client declarations, written as `singleton <Name>(<Array>)` off an existing entity or array. See [[../../Client/Layout/Singleton|Singleton (Client)]]. The projection construct below comes from the grammar (rule `SingletonSetDefinition`) and one experiment, not from real-world use.

The grammar has two forms.

> [!abstract] Syntax — Form 1: Wrapping an Existing Entity
> ```marble
> singleton <SingletonName> for <EntityOrQueryOrVirtual> {
>    where = "<SQL condition that selects exactly one row>";
> }
> ```

```marble
singleton Me for PersonInfo {
   where = "person_id = User_API.Get_Current_Person";
}
```

`Me` wraps the existing `PersonInfo` entity, and `where` narrows it to the current user's record. The wrapped entity already has a real `from`, so this form reads an actual table or view.

> [!abstract] Syntax — Form 2: Defined From Scratch
> ```marble
> singleton <SingletonName> {
>    from  = "<db_view_or_table>";
>    where = "<SQL condition>";
>    keys  = Attr1, Attr2;
>
>    attribute <Name> <Type> { ... }
>    -- also: computeditem, action, function, array, aggregate
> }
> ```

This looks like a [[Query]], but it doesn't behave like one:

> [!experiment] Found by Experiment: Form 2 Ignores `from` and `where`
> A test singleton was deployed against a real view:
> ```marble
> singleton TestSing {
>    from  = "example_record";
>    where = "record_id = 1001";
>    keys  = RecordId;
>    attribute RecordId Number;
>    attribute Quantity Number;
>    attribute ResourceId Text;
> }
> ```
> The generated service function selected from `dual`, not from the view:
> ```plsql
> FUNCTION Test_Sing RETURN Test_Sing_Rec
> IS
>    result_ Test_Sing_Rec;
> BEGIN
>    General_SYS.Init_Method(Example_Handling_SVC.lu_name_, 'Example_Handling_SVC', 'Test_Sing', trace_only_ => TRUE);
>    SELECT (record_id),
>           (quantity),
>           (resource_id)
>       INTO result_
>       FROM dual;
>    RETURN result_;
> END Test_Sing;
> ```
> Deployment failed because `resource_id` doesn't exist against `dual`. `from` and `where` were accepted but had no effect. `keys` did work: it generated a key record type and seeded the default selector.
>
> What the build generated:
> - The fetch function above, in the projection's `.plsvc` service package (`TestSing` → `Test_Sing`)
> - `Test_Sing_Rec` (one field per attribute) and `Test_Sing_Default_Copy_Rec` (the same shape, for a new record's defaults)
> - `Test_Sing_Key`, from `keys`
> - A default selector, the same as for a new entity:
>   ```marble
>   selector TestSingSelector for TestSing {
>      label = "${RecordId}";
>      static RecordId;
>   }
>   ```
>
> **Consequence:** in a Form 2 singleton, every attribute needs its own self-contained `fetch` (a function call, literal, or calculation). It can't read a table or view. Whether Form 2 is meant for this kind of fully computed record, or its body is meant to be completed by hand like a utility, isn't known.

---

## Keywords

| Keyword | Form | Description |
|---------|------|-------------|
| `singleton <Name> for <Entity/Query/Virtual>` | 1 | Wraps an existing data shape. The body only needs a `where`. |
| `singleton <Name> { ... }` | 2 | Defines the singleton from scratch, with its own attributes. |
| `where` | Both | Form 1: the condition that selects the single row. Form 2: had no effect in testing. |
| `from` | 2 | Had no effect in testing: the generated query selected from `dual`. |
| `keys` | 2 | Generates a `<Name>_Key` record type and the default selector. |
| `attribute` / `computeditem` / `action` / `function` / `array` / `aggregate` | 2 | As in [[Entity]] and [[Query]]. In Form 2, each attribute needs a self-contained `fetch`. |

---

## Exposing a Singleton to the Client

Like an entity or query, a singleton needs an `entityset` before a client can use it:

```marble
entityset MeSet for Me;
```

The client then uses it through the [[../../Client/Layout/Singleton|Singleton (Client)]] construct.

---

## Which to Use

- To read **one row of a real table or view**, use Form 1 (`singleton <Name> for <Entity> { where = "..."; }`).
- For a **set of computed values**, a [[Structure]] does the same job without suggesting it reads a table.
- In most cases, a client-side singleton off an existing entity or array is what IFS itself uses.

---

## See Also

- [[Query]] — Form 2 looks like a query but doesn't behave like one
- [[Entity]] — Form 1 wraps an existing entity (or query/virtual)
- [[Structure]] — the usual choice for a computed set of values
- [[Entityset]] — required to expose a singleton to a client
- [[../../Client/Layout/Singleton|Singleton (Client)]] — how singletons are actually used in practice
