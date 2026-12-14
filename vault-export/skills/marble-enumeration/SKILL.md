---
name: marble-enumeration
description: Write and edit IFS Base Server enumeration model files (.enumeration), which are stored on disk as XML. Use when creating a Cust enumeration, adding values to a Core enumeration in a -Cust.enumeration file, setting db/client values, or using an enumeration as an entity attribute type. For user-editable value lists (lookups), see the marble-entity skill.
---

# IFS Base Server Enumeration Skill (`.enumeration`)

An enumeration is a fixed set of values. From it the generator writes a `<Name>_API` package with `Decode`, `Encode`, `Exist`, `Enumerate`, and a `DB_<VALUE>` constant per value. Like `.entity` files, `.enumeration` files are **XML on disk**, though Developer Studio shows them as text.

What enumerations mean and when to use one: [[Enumeration (Base Server)]]. If users must be able to add values without a code change, use a **lookup** instead; a lookup is an entity (`marble-entity` skill, [[Lookup (Base Server)]]). Checked against IFS Cloud 25R1 (25.1.16) with the 25R1-GA code generator.

---

## Common Workflows

### 1. Create a Cust Enumeration

1. Name it with your prefix: `CExampleStatus-Cust.enumeration` in `<component>/model/<component>/`.
2. Write the [[#Skeleton]] with one `VALUE` per value.
3. Give each value a `NAME` (the identifier). Add `DB_VALUE` / `CLIENT_VALUE` only when the defaults below aren't what you want.
4. Generate and check the `DB_*` constants in `<Name>.api` and the value lists in `<Name>.apy`.
5. Use it in an entity: `<DATATYPE>ENUMERATION</DATATYPE>` + `<ENUMERATION_NAME>CExampleStatus</ENUMERATION_NAME>` (`marble-entity` skill). The entity gets two view columns, `<attr>` (client value) and `<attr>_db`.

### 2. Add Values to a Core Enumeration

Write a `-Cust.enumeration` with the Core enumeration's `NAME` and `COMPONENT`, `LAYER` `Cust`, and **only the new values**. The generator appends them to the Core values.

> [!experiment] Found by Experiment: Adding Values to a Core Enumeration
> Generating `EuMember-Cust.enumeration` (APPSRV) with one new value turned the generated db value list into `Y^N^C^`: the two Core values followed by the new one. Neither IFS Core nor the 25R1 workspace this was checked in has a `-Cust.enumeration` that extends a Core one, and it wasn't deployed. It may not be the standard way, so check the effect on every entity that uses the enumeration before relying on it.

Prefix the new value's name (`CCandidate`). Core code that branches on the enumeration's values (`CASE`/`IF` on `DB_*` constants) won't know about your value, so search Core for the enumeration's `_API` usage first.

---

## File Rules

- First line `<?xml version="1.0" encoding="UTF-8"?>`; root `<ENUMERATION xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="urn:ifsworld-com:schemas:enumeration_enumeration">`.
- 3-space indent, one element per line, CRLF in Cust files (keep the file's existing line endings when editing).
- Escape `& < > ' "` as entities. No XML comments: use a `COMMENTS` block as in the `marble-entity` skill.

## Element Order

| # | Element | Notes |
|---|---------|-------|
| 1 | `CODE_GENERATION_PROPERTIES` | Double-nested. Usually empty. Rare: `DB_IMPLEMENTATION` `none`, `TITLE_TEXT` |
| 2 | `COMMENTS` | Optional |
| 3 | `NAME` | Must match the file name |
| 4 | `COMPONENT` | Upper case |
| 5 | `LAYER` | `Cust` |
| 6 | `VALUES` | `VALUE` elements |
| 7 | `SUBSETS` | Optional named subsets (below) |

Each `VALUE`: an optional double-nested `CODE_GENERATION_PROPERTIES` first, then `NAME`. Inside the properties, in this order, all optional:

| Element | Meaning | Default when omitted |
|---|---|---|
| `DB_VALUE` | Stored value | `NAME` in UPPER_SNAKE: `NotStarted` → `NOT_STARTED` |
| `CLIENT_VALUE` | Label shown to users | `NAME` split into words: `NotStarted` → `Not Started` |
| `CONSTANT_NAME` | Name of the `DB_` constant | Derived from `NAME` |
| `XML_VALUE` | Value used in XML integrations | |

The defaults were checked by generating an enumeration whose values had only `NAME`.

## Skeleton

```xml
<?xml version="1.0" encoding="UTF-8"?>
<ENUMERATION xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="urn:ifsworld-com:schemas:enumeration_enumeration">
   <CODE_GENERATION_PROPERTIES>
      <CODE_GENERATION_PROPERTIES>
      </CODE_GENERATION_PROPERTIES>
   </CODE_GENERATION_PROPERTIES>
   <NAME>CExampleStatus</NAME>
   <COMPONENT>EXAMPLE</COMPONENT>
   <LAYER>Cust</LAYER>
   <VALUES>
      <VALUE>
         <NAME>NotStarted</NAME>
      </VALUE>
      <VALUE>
         <CODE_GENERATION_PROPERTIES>
            <CODE_GENERATION_PROPERTIES>
               <DB_VALUE>WIP</DB_VALUE>
               <CLIENT_VALUE>Work in Progress</CLIENT_VALUE>
            </CODE_GENERATION_PROPERTIES>
         </CODE_GENERATION_PROPERTIES>
         <NAME>InProgress</NAME>
      </VALUE>
   </VALUES>
</ENUMERATION>
```

## Subsets

A subset names a group of the enumeration's values (used by an attribute's `ENUMERATION_SUBSET`). It comes after `</VALUES>`:

```xml
   <SUBSETS>
      <SUBSET>
         <NAME>Active</NAME>
         <VALUES>
            <SUBSET_VALUE>
               <NAME>NotStarted</NAME>
            </SUBSET_VALUE>
            <SUBSET_VALUE>
               <NAME>InProgress</NAME>
            </SUBSET_VALUE>
         </VALUES>
      </SUBSET>
   </SUBSETS>
```

About 270 Core enumerations have subsets; none of the Cust ones checked do.

## Verify

With the `ifs-dev` MCP server: `validate`, then `generate`, then `read_generated` on `<Name>.api` (the `DB_*` constants) and `<Name>.apy` (search for `Get_Db_Values___` and `Get_Client_Values___`, which return the `^`-separated lists).

## Pitfalls

- **Text syntax in the file.** It's XML on disk.
- **Changing a `DB_VALUE` after data exists.** Stored rows keep the old value. Treat db values as permanent.
- **Using an enumeration where users need to add values.** That's a lookup (`marble-entity` skill).
- **`ENUMERATION` vs `LOOKUP` in an entity attribute.** `ENUMERATION_NAME` names an enumeration for `ENUMERATION`, and a lookup entity for `LOOKUP`. Mixing them up fails at generation.
