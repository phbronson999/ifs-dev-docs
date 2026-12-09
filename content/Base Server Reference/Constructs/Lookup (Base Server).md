---
title: Lookup (Base Server)
publish: true
tags:
  - ifs-base-server
  - ifs-base-server/model
aliases:
  - lookup entity
  - DbImplementation lookup
related:
  - '[[Enumeration (Base Server)]]'
  - '[[Entity (Base Server)]]'
---

# Lookup (Base Server)

A ==lookup== is an entity that behaves like an enumeration. Its values are rows in a table instead of entries in a model file, so they can be added or changed from the client without a redeploy. Other entities use it as an attribute type, just like an enumeration.

A lookup is a normal `.entity` file with the code generation property `DbImplementation "lookup"`.

> [!abstract] Syntax Skeleton
> ```marble
> entityname <LookupName>;
> component  <COMPONENT>;
> layer      Cust;
>
> codegenproperties {
>    DbImplementation  "lookup";
> }
>
> attributes {
>    key    <KeyName>          TEXT(<n>)  KMI-L;
>    public <ClientValueName>  TEXT(<n>)  A-IU-;
>    [public <OtherAttribute>  ...;]
> }
> ```

---

## Rules

| Rule | Description |
|------|-------------|
| One key | A lookup can only have a single `key` attribute. Its value is what gets stored in entities that use the lookup. |
| Second attribute is the client value | The attribute after the key is always used as the client value (the display text), whatever it's named. |
| Values are rows | Values are maintained as data, so they can be edited from the client. |
| Retiring values | Optional, but good practice: add `validity ActiveHiddenBlocked;` so a value that's no longer used can be hidden or blocked instead of deleted. |

### Code Generation Properties

Only `DbImplementation "lookup"` is required. The others are common on lookups but optional. See [[Code Generation Properties]] for the full list.

| Property | Description |
|----------|-------------|
| `DbImplementation "lookup"` | Makes the entity a lookup. |
| `DbObjversionStyle "number"` | Uses a number for the row version. |
| `DbSortColumn "<COLUMN_NAME>"` | The column that sets the order of the values, e.g. `SEQ_NO`. |

---

## Example

```marble
entityname ProductColor;
component  EXAMPLE;
layer      Cust;

validity   ActiveHiddenBlocked;   -- values can be hidden or blocked instead of deleted

codegenproperties {
   DbImplementation  "lookup";
   DbObjversionStyle "number";
   DbSortColumn      "SEQ_NO";
}

attributes {
   key    ColorCode    TEXT(35)  KMI-L;
   public Description  TEXT(35)  A-IU-;   -- second attribute: the client value
   public SeqNo        NUMBER    A-IU-;   -- sort order, see DbSortColumn
}
```

---

## Using a Lookup in Another Entity

Declare the attribute with the `LOOKUP(<Name>)` type. Add `/LIST` to hold several values.

```marble
attributes {
   public Color   LOOKUP(ProductColor)       A-IUL;
   public Colors  LOOKUP(ProductColor)/LIST  A-IU-;
}
```

**Don't add an association** to the lookup. The lookup type already validates the value against the lookup's own rows, and an association can't validate it the same way.

---

## What Gets Generated

A lookup generates the normal entity API and table, plus the same value methods as an enumeration (`Exist`, `Encode`, `Decode`, `Enumerate`, …). Code that works with an enumeration works with a lookup. See [[Enumeration (Base Server)#What Gets Generated]].

---

## Lookup vs. Enumeration

| | Enumeration | Lookup |
|-|-------------|--------|
| Defined in | `.enumeration` file | `.entity` file with `DbImplementation "lookup"` |
| Values stored in | The model file | A database table |
| Changing values | Edit the file and redeploy | Edit from the client |
| Attribute type | `ENUMERATION(<Name>)` | `LOOKUP(<Name>)` |

> [!tip] Prefer a Lookup When Values Will Change
> If users or admins will need to add or change values after go-live, use a lookup. An enumeration needs a code change and deployment for every new value.

---

## See Also

- [[Enumeration (Base Server)]] — fixed value sets defined in a model file
- [[Entity (Base Server)]] — the `LOOKUP(<Name>)` attribute type and `/LIST`
- [[Code Generation Properties]] — `DbImplementation` and the other properties
