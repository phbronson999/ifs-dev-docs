---
title: Attribute Modifiers
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - attribute keywords
  - fetch
  - editable expression
  - format ifscurrency
  - attribute format
  - required expression
  - lovcolumn
related:
  - '[[Entity]]'
  - '[[Query]]'
  - '[[Virtual]]'
  - '[[Structure]]'
  - '[[Enumeration]]'
---

# Attribute Modifiers

Attribute modifiers are the sub-keywords inside an `attribute` block that control how a field behaves: what data it maps to, how it's labeled, whether it can be edited, how it's formatted, and what validation applies. They appear in entities, queries, virtuals, and structures.

```marble
attribute <AttrName> <Type> {
   fetch      = "<expression>";
   label      = "<UI label>";
   maxlength  = <n>;
   required   = [<expression>];
   editable   = [<expression>];
   insertable = [<expression>];
   updatable  = [<expression>];
   lovcolumn  = [<expression>];
   default    = "<SQL expression>";
   format     = <uppercase|lowercase|ifscurrency|decimal|percentage>;
   validate [<condition>] message "<error>";
}
```

All modifiers are optional. An attribute with no body (`attribute OrderNo Text;`) takes its defaults from the base server entity.

Listed below from most to least used in IFS Cloud 25.1.16 core.

---

## Modifier Reference

### `label`

```marble
attribute DateCreated Timestamp {
   label = "Date Created";
}
```

The text shown as the column header or field label. If omitted, a label is derived from the attribute name (PascalCase → separate words).

---

### `fetch`

Overrides what the projection reads for this attribute.

| `fetch` form | What it does |
|---|---|
| `"column_name"` | Maps to a database view column (snake_case) |
| `"Pkg_API.Get_Value(col1, col2)"` | Calls a PL/SQL function for every row. Prefer a reference where you can, see below. |
| `"SQL_expression"` | Any Oracle SQL expression (DECODE, NVL, TO_CHAR, etc.) |
| `"sys_guid()"` | Oracle built-in: generates a GUID |
| `"'literal'"` | Returns a fixed string |
| `"1"` | Returns a fixed number |

A `fetch` attribute is read-only by default. A `fetch` that calls a Get method is slow on large sets; IFS recommends a `reference` read in the client as `<RefName>.<Attribute>` instead. See [[Entity#Patterns & Tips]].

> [!note] `fetch` in Entities vs. Queries
> In a [[Query]], attributes usually need `fetch` because the query maps to a view. In an `@Override` [[Entity]], add `fetch` only to change the column mapping or compute a new value.

---

### `editable`

```marble
-- Always read-only:
attribute PartDescription Text {
   editable = [false];
}

-- Editable only when creating a new record:
attribute OrderNo Text {
   editable = [ETag = null];
}

-- Editable based on another field's value:
attribute IndirectJobId Text {
   editable = [Contract != null];
}
```

A client-side expression: whether the user can change the field. `ETag = null` is the standard "editable only on insert" pattern (6,000+ uses in core). An existing record has an ETag, so the field becomes read-only once the record is saved.

---

### `format`

```marble
attribute OrderNo Text {
   format = uppercase;
}
attribute LevelCost Number {
   format = ifscurrency;
}
```

| Format value | Effect |
|---|---|
| `uppercase` | Input is uppercased. By far the most common. |
| `ifscurrency` | Number shown in the IFS currency format |
| `decimal` | Number shown as a decimal |
| `percentage` | Number shown as a percentage |
| `lowercase` | Input is lowercased. Rare. |

---

### `maxlength`

```marble
attribute OrderNo Text {
   maxlength = 12;
}
```

Maximum number of characters for a `Text` attribute. Usually taken from the base server attribute (`TEXT(12)`); set it to override, or on attributes with no base server column, such as virtual and structure attributes.

---

### `required`

```marble
attribute Contract Text {
   required = [true];
}

-- Required only in some cases:
attribute LotBatchNo Text {
   required = [LotTracked = "TRUE"];
}
```

A client-side expression. When true, the field is marked as required and the record can't be saved while it's empty. An attribute that's mandatory (`M`) on the base server entity is already required; see [[Attribute Control Flags]].

---

### `lovcolumn`

```marble
attribute Description Text {
   lovcolumn = [true];
}
```

Whether the attribute appears as a column when the entity is shown in an LOV.

---

### `insertable` and `updatable`

```marble
attribute CurrencyCode Text {
   fetch = "Company_Finance_API.Get_Currency_Code(company)";
   insertable = [false];
   updatable  = [false];
}
```

Whether the attribute is sent to the server when a record is created (`insertable`) or updated (`updatable`). Unlike `editable`, which controls what the user can change, these control what's saved. They're commonly set to `[false]` together on computed (`fetch`) attributes.

> [!note] `editable = [false]` + `insertable = [true]`
> In IFS code, this combination is used for fields the user can't edit but a client `init command` sets with `set <Attribute> = ...` (e.g. a default employee in a dialog).

---

### `default`

```marble
attribute ValidFrom Date {
   default = "trunc(sysdate)";
}
attribute Active Boolean {
   default = "TRUE";
}
attribute Status Text {
   default = "'OPEN'";             -- a text literal keeps its own quotes
}
```

The value a new record starts with: a SQL expression evaluated on the server.

---

### `validate`

```marble
attribute QtyToDistribute Number {
   editable = [true];
   validate [QtyToDistribute >= 0] message "Negative values are not allowed";
}
```

Used on entity, virtual, and structure attributes.

> [!warning] `validate` Blocks the Save; `editable` Blocks the Input
> `validate [condition]` is checked when the value is updated. It doesn't stop the user from entering a value, but if the condition fails, the message is shown and the row can't be saved until it's fixed. To stop the user from changing a field in the first place, use `editable = [expression]`.

---

### Less Common Modifiers

| Modifier | Applies to | Description |
|----------|-----------|-------------|
| `alias` | Any | An external name for the attribute, e.g. a tag in an integration message (`alias = "InvoiceNo";`). Not a display label. |
| `implementationtype` | Any | Overrides the generated database type, e.g. `implementationtype = "VARCHAR2(100)";`. |
| `displaytimezone` | `Timestamp` | The time zone the value is shown in, e.g. `displaytimezone = ServerTimezone;`. |
| `additionaltimezones` | `Timestamp` | Other time zones the client can show the value in. |
| `inlined` | `LongText` | `inlined = [true]` sends the content with the record instead of separately. |
| `fileinfo { filename <Attr>; mimetype <Attr>; }` | `Stream` | Names the sibling attributes holding the file's name and MIME type. |
| `multiselect` | `Enumeration`, `Lookup` | `multiselect = [true]` lets the attribute hold several values. |

---

## Complete Example — Many Modifiers on an Entity

```marble
@Override
entity ExampleAgreement {
   attribute AgreementId Text {
      label = "Agreement ID";
      maxlength = 20;
      required = [true];
      editable = [ETag = null];        -- set when creating, locked afterwards
      format = uppercase;
      lovcolumn = [true];
   }
   attribute CustomerId Text {
      label = "Customer No";
      maxlength = 20;
      required = [true];
      lovcolumn = [true];
   }
   attribute AgreementType Text {
      label = "Agreement Type";
      format = uppercase;
      insertable = [true];
      updatable = [true];
   }
   attribute ValidFrom Date {
      default = "trunc(sysdate)";      -- new records start with today's date
   }
   attribute FeeAmount Number {
      format = ifscurrency;
   }
   attribute ApprovedBy Text {
      maxlength = 30;
      editable = [false];              -- set by the server
   }
   attribute CurrencyCode Text {
      fetch = "Company_Finance_API.Get_Currency_Code(company)";
      insertable = [false];            -- computed, never saved
      updatable = [false];
      lovcolumn = [false];
   }
}
```

---

## Patterns & Tips

> [!tip] `ETag = null` Is the Standard Insert-Only Pattern
> The ETag is set once a record exists. For fields that should only be set when the record is created (keys, initial classification), `editable = [ETag = null]` is the idiomatic way.

> [!tip] Only Override What You Change
> In `@Override entity SomeLu { attribute SomeAttr Text { label = "..."; } }`, list only the modifiers you're changing. Everything else comes from the base server entity.

---

## See Also

- [[Entity]] — attributes on LU-backed entities
- [[Query]] — attributes on read-only queries
- [[Virtual]] — attributes on assistant data
- [[Structure]] — attributes on structures
- [[Enumeration]] — `Enumeration(<Name>)` as an attribute type
- [[Attribute Control Flags]] — base server flags that set many of these defaults
