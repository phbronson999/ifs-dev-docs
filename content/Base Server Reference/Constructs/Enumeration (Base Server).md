---
title: Enumeration (Base Server)
publish: true
tags:
  - ifs-base-server
  - ifs-base-server/model
aliases:
  - enumeration definition
  - base server enumeration
  - enumerationname
related:
  - '[[Entity (Base Server)]]'
  - '[[Enumeration]]'
  - '[[Lookup (Base Server)]]'
---

# Enumeration (Base Server)

An ==enumeration== defines a fixed set of named values that represent a property in the application — a coded lookup table. Enumerations are used as attribute types in entities and as `Enumeration(Name)` typed attributes in projections.

Like the `.entity` file, the `.enumeration` file is **displayed as text in Developer Studio but stored as XML**.

> [!warning] Values Can Only Change Through a Deployment
> An enumeration's values can only be edited in the `.enumeration` file, and every change has to be redeployed. If you expect the values to change, consider a [[Lookup (Base Server)|lookup]] entity instead. Its values can be edited from the client.

> [!abstract] Syntax Skeleton
> ```marble
> enumerationname <EnumName>;
> component       <COMPONENT>;
> [layer          <Cust>;]
>
> values {
>    value <Identifier>;
>    value <Identifier> {
>       [DbValue      "<database value>";]
>       [ClientValue  "<display text>";]
>       [ConstantName "<constant name>";]
>       [XmlValue     "<xml value>";]
>    }
> }
>
> [subsets {
>    subset <SubsetName> (<Value1>, <Value2>, ...);
> }]
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `enumerationname` | Yes | The name of the enumeration. Must match the filename without `.enumeration`. |
| `component` | Yes | The IFS component that owns this enumeration. |
| `layer` | Cust only | `Cust` for customizations. Omit for Core. |
| `values { }` | Yes | The list of values. |
| `value <Identifier>` | Yes (inside `values`) | Declares one value. The identifier is the value's name in code and in the projection/client. It must start with a letter. |
| `subsets { }` | No | Optional named subsets of the full value list. |
| `subset` | No (inside `subsets`) | Declares a named subset of values, useful for filtered dropdowns. |

### Value Properties

Properties go in a `{ }` block after the value. Each one is optional. A value with no properties ends with `;`.

| Property | Description |
|----------|-------------|
| `DbValue` | The string stored in the database column. |
| `ClientValue` | The text shown to the user. Translatable. |
| `ConstantName` | The name used for the value's generated PL/SQL constant (`DB_<ConstantName>`), when the identifier isn't a good fit. |
| `XmlValue` | The value used when the enumeration is written to XML. |

---

## Example

```marble
enumerationname ReasonCode;
component       EXAMPLE;
layer           Cust;

values {
   value RC05 {
      DbValue      "05";
      ClientValue  "Folded Material";
      ConstantName "05";
      XmlValue     "05";
   }
   value Holes {
      DbValue      "HOLES";
      ClientValue  "Holes";
   }
   value StartUp {
      DbValue      "START_UP";
      ClientValue  "Start Up";
   }
}
```

An identifier must start with a letter, so a numeric code like `05` can't be used directly. `RC05` is the identifier, and the properties carry the real code: `DbValue "05"` is what's stored, and `ConstantName "05"` makes the generated constant `DB_05` instead of `DB_RC05`.

---

## What Gets Generated

Building the enumeration generates a PL/SQL package named after the enumeration with underscores between words, plus `_API` (`ReasonCode` → `Reason_Code_API`):

| Generated file | Content |
|---------------|---------|
| `<EnumName>.api` | Package specification |
| `<EnumName>.apy` | Package body |
| `<EnumName>-<Layer>LANG.ins` | Calls `Language_Refreshed` so client values are translated |

The package contains:

| Member | Description |
|--------|-------------|
| `DB_<NAME>` constants | One per value, holding its `DbValue` (e.g. `DB_HOLES CONSTANT VARCHAR2(5) := 'HOLES'`). |
| `Exist`, `Exist_List`, `Exist_Db`, `Exist_List_Db` | Raise an error if a client value, DB value, or list of them is not valid. |
| `Exists`, `Exists_List`, `Exists_Db`, `Exists_List_Db` | Same checks, returning `TRUE`/`FALSE`. |
| `Enumerate`, `Enumerate_Db`, `Enumerate_Client_And_Db` | Return all client values, DB values, or both. |
| `Encode`, `Encode_List` | Client value(s) → DB value(s). |
| `Decode`, `Decode_List` | DB value(s) → client value(s). |
| `Get_Client_Value`, `Get_Db_Value` | Value at a position in the full list. |
| `Identifier_To_Db_Value`, `Db_Value_To_Identifier` | Convert between the identifier and the DB value. |
| `Language_Refreshed`, `Init` | Framework methods. |

The `_List` variants work on a delimited list of values, for attributes declared with `/LIST` (see [[Entity (Base Server)]]).

---

## Using Enumerations in Projections

In a `.projection` file, reference a base server enumeration as an attribute type:

```marble
attribute Reason Enumeration(ReasonCode) {
   label = "Reason";
}
```

A projection can also declare its own enumeration, whether or not one exists in the base server. This is useful for values that only matter to one page, like a filter or report option:

```marble
enumeration ReportType {
   value = "Weekly" {
      label = "Weekly Extract";
   }
   value = "Monthly" {
      label = "Monthly Summary";
   }
}
```

Enumerations declared only in a projection don't behave the same way in the client as base server enumerations. See [[Enumeration]] for the projection syntax.

---

## Patterns & Tips

> [!tip] Identifier vs. DB Value vs. Client Value
> The identifier names the value in code. `DbValue` is what's stored in the table, and `ClientValue` is what the user sees. Keeping them separate lets you change the display text, or use short codes in the database, without touching code that refers to the identifier.

> [!tip] Subsets Power Filtered LOVs
> A subset restricts a dropdown to some of the enumeration's values. A projection attribute or parameter uses it as its type, `Enumeration(<EnumName>.<SubsetName>)`, and a client field can switch subsets with `when [<condition>] use subset <SubsetName>;` (see [[Advanced Controls]]).

---

## See Also

- [[Entity (Base Server)]] — entities use enumerations as attribute types
- [[Lookup (Base Server)]] — an enumeration whose values can be edited from the client
- [[Enumeration]] (projection) — declaring and labeling enumerations in a projection
