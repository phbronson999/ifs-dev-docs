---
title: Interpolation
publish: true
tags:
  - ifs-marble/client
  - ifs-marble/concept
aliases:
  - string interpolation
  - interpolation value
  - number expression
  - ${}
  - '#{}'
  - $[]
  - computed field expression
related:
  - '[[Commands and Expressions]]'
  - '[[Display Controls]]'
  - '[[Property Index]]'
---

# Interpolation

Client string values can contain placeholders that are filled in at runtime. Marble has three forms, and they aren't interchangeable:

| Form | What it produces | Typical use |
|------|------------------|-------------|
| `${...}` | The text of a value: an attribute, reference, variable, or context value | Labels, messages, `set`, `computedfield` text |
| `#{...}` | A calculated number or date | `set` and `computedfield` values that need arithmetic, aggregates, or date functions |
| `$[...]` | An attribute value of the current record or row | Keys and filters in `navigate`, `bulknavigate`, and `details` URLs |

All three are evaluated in the client. Core counts below are from IFS Cloud 25.1.16 `.client` and `.fragment` files.

---

## `${...}` — Interpolation Value

`${...}` inserts a value into the text at its position. A string can mix static text with any number of interpolation values:

```marble
label = "${Description}";
success("${TotalQtyReceived} ${UoM} of ${PartNo} was successfully received.");
set Result = "Task '${ScheduleName}' has been queued as a background job.";
computedfield PartInfo {
   value = "${PartNoRef.PartNo} - ${PartDescription}";
}
```

### What Can Go Inside

| Reference | Meaning |
|-----------|---------|
| `${Attr}` | An attribute of the current record |
| `${Ref.Attr}` | An attribute of a referenced entity |
| `${parent.Attr}` | An attribute of the parent record |
| `${selection.Attr}` | An attribute of the selected record(s) |
| `${context.Company.Attr}` | A value from the company context |
| `${searchcontext.Attr}`, `${initcontext.Attr}` | A value from the page's search context or init context |
| `${error.Message}`, `${error.Count}` | The failed call's error, inside `when FAIL` (see [[Commands and Expressions#Handling the Result: `when SUCCESS` / `when FAIL`\|when FAIL]]) |
| `${VariableName}` | A variable declared in the command |

There are no format specifiers (such as `${Date:format}`). To format a number, use the field's `format` property, or calculate it with `#{...}`.

### Where It's Used

Core uses `${...}` on about 30,000 lines. The most common places, by line count:

| Property or statement | Lines |
|-----------------------|-------|
| `label` | ~16,400 |
| `set` | ~2,600 |
| `navigate` | ~2,400 |
| `error`, `success`, `info`, `warning`, `alert` | ~2,700 together |
| `confirm`, `inquire`, `messagebox` | ~1,500 together |
| `description` | ~560 |
| `text` (e.g. `markdowntext`) | ~540 |
| `value` (`computedfield`) | ~340 |

`${...}` also appears inside the quoted side of an `if` or `when` comparison, for example `if [Name != "${FirstNameVar} ${LastNameVar}"]`. Property expressions in square brackets (`visible`, `editable`, `enabled`, `required`, `emphasis`) use plain attribute names, not `${...}`.

---

## `#{...}` — Number Expression

`#{...}` calculates a number or date value. IFS's [Computed Fields documentation](https://docs.ifs.com/techdocs/25r1/040_tailoring/225_configuration/200_client_configurations/305_computed_fields/) notes that the expression is calculated on the client side.

```marble
-- Arithmetic:
set QtyToReceive = "#{VarReservedQty - VarReceivedQty}";
set CreditAmount = "#{CreditAmount * -1}";

-- Dates:
set VoucherDate = "#{toDate(today())}";
set ExpirationDate = "#{toDate(addDays(ManufacturedDate, DurabilityDay))}";

-- Aggregate over a child array:
computedfield TotalAmount {
   value  = "#{OrderLineArray.sum(Amount)}";
   type   = Number;
   format = ifscurrency;
}

-- Ternary:
computedfield RemainingPercentage {
   value = "#{parent.Amount == 0 ? 0 : 100 - DistributionArray.sum(Percentage)}";
   type  = Number;
}
```

### What It Supports

| Feature | Notes |
|---------|-------|
| Arithmetic | `+`, `-`, `*`, `/`, and parentheses |
| Ternary | `<condition> ? <value> : <value>`. Comparisons inside use `==` and `!=`. Number expressions only; it can't choose between two texts. |
| Aggregates | Method style on a child array: `Array.sum(Expr)`, `Array.count(Attr)`, `Array.max(Attr)`, `Array.avg(Attr)`, `Array.min(Attr)`. The inner expression can be a ternary. |
| Date and time functions | `today()`, `now()`, `toDate(...)`, `toTimestamp(...)`, `toTimestampUtc(...)`, `addDays(...)`, `addHours(...)` |
| Other | `round(...)` |

Core uses `#{...}` on about 1,200 lines, mostly in `set` (~785) and `computedfield` `value` (~390). The most common functions are `sum` (~250), `toDate` (~85), and `today` (~50). `min` is documented by IFS but has no core usage.

> [!warning] Aggregates Load Every Child Record
> Because aggregates are calculated in the client, all child records must be loaded. IFS limits aggregates to 2,000 rows; above that, the field shows a warning instead of a value.

> [!note] Number Fields Use Only the First Expression
> In a `computedfield` with `type = Number`, only the first `#{...}` is used, and any other text is ignored. To combine text with a calculated number, leave the type as text: `value = "Total: #{OrderLineArray.sum(Amount)}";`.

---

## `$[...]` — Attribute Value in Navigation URLs

`$[Attr]` inserts an attribute of the current record, or of each selected row in `bulknavigate`, into a navigation URL:

```marble
navigate "page/ExampleDetail/Form?$filter=OrderNo eq $[OrderNo]";
bulknavigate "page/ExampleCosts/Form?$filter=OrderNo eq $[OrderNo] and ReleaseNo eq $[ReleaseNo]";
details = "page/ExampleDetail/Form;$filter=OrderNo eq $[OrderNo]";
navigate "page/ExampleLog/List?contexts=Company:$[Company]";
```

Core uses `$[...]` on about 16,000 lines, in `navigate` (~5,700), `bulknavigate` (~4,000), `details` (~2,200), and `download`/`upload` URLs. It rarely appears elsewhere; when it does, it's in a `set` that builds a URL.

URLs can also use `${...}`, usually for variables, references, and context values. Core often mixes both in one URL, and quotes text values used in a `$filter` with single quotes:

```marble
navigate "page/ExampleLog/List?contexts=Company:$[Company]&$filter=ReportType eq '${ReportType}'";
```

| Statement | Lines with `$[...]` | Lines with `${...}` |
|-----------|--------------------|--------------------|
| `navigate` | ~5,700 | ~2,400 |
| `bulknavigate` | ~4,000 | ~210 |
| `details` | ~2,200 | ~290 |

---

## Page Configuration Computed Fields

When you add a computed field through page configuration (Tailoring) instead of in code, its `Expression` uses the same `${...}` and `#{...}` syntax, with a `Datatype` of `Text` or `Number`. IFS's examples:

```
datatype: Text
expression: Hello, ${Name}

datatype: Number
expression: #{Orderlines.sum(Price * Quantity)}
format: decimal
```

This is described in the IFS Cloud 25R1 [Computed Fields](https://docs.ifs.com/techdocs/25r1/040_tailoring/225_configuration/200_client_configurations/305_computed_fields/) documentation, and the 26R2 page matches. Check the documentation for your release.

---

## Not Client Interpolation: `${PROJECTION}`

In a `.plsvc` file, `${PROJECTION}` looks the same but is a different mechanism: a placeholder in PL/SQL that's replaced with the projection name, typically when naming a virtual's generated table (`${PROJECTION}_example_virtual_vrt`). See [[PLSVC File]].

---

## See Also

- [[Commands and Expressions]] — `set`, `navigate`, `bulknavigate`, and feedback statements that use interpolation
- [[Display Controls]] — `computedfield` and `staticfield`
- [[Property Index]] — properties that accept interpolated text
- [[PLSVC File]] — `${PROJECTION}` in service implementations
