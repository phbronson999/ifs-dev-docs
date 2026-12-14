---
name: marble-utility
description: Write and edit IFS Base Server utility model files (.utility, stored as XML) and their PL/SQL packages. Use when creating a Cust utility package for logic that doesn't belong to one entity, or when adding methods to a Core utility from a -Cust file.
---

# IFS Base Server Utility Skill (`.utility`)

A utility is a PL/SQL package with no table: shared logic that doesn't belong to one entity. The `.utility` model file only **declares** it; it holds no methods. All the code goes in the matching `.plsql` file (`marble-plsql` skill). The generated package is `<Name>_API`, split at capitals: `CExampleUtil` → `C_Example_Util_API`.

Background: [[Utility (Base Server)]]. Checked against IFS Cloud 25R1 (25.1.16) with the 25R1-GA code generator.

---

## Common Workflows

### 1. Create a Cust Utility

1. `<component>/model/<component>/CExampleUtil-Cust.utility` with the [[#Skeleton]].
2. `<component>/source/<component>/database/CExampleUtil-Cust.plsql` with the template from the `marble-plsql` skill. Put the methods in it.
3. Generate both and check `C_Example_Util_API` in the output.

### 2. Add to or Change a Core Utility

1. `<Name>-Cust.utility`, identical to the Core one plus `<LAYER>Cust</LAYER>` (see the skeleton).
2. `<Name>-Cust.plsql`: new methods, and `@Override` / `@Overtake` of Core methods (`marble-plsql` skill).

---

## Skeleton

The whole file. The same shape is used for a new utility and for a Cust file over a Core utility:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<UTILITY xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns="urn:ifsworld-com:schemas:utility_utility">
   <NAME>CExampleUtil</NAME>
   <COMPONENT>EXAMPLE</COMPONENT>
   <LAYER>Cust</LAYER>
</UTILITY>
```

- An empty double-nested `CODE_GENERATION_PROPERTIES` block before `NAME` is also valid (Developer Studio sometimes writes one).
- Rare properties seen in Core: `DB_PACKAGE_NAME` (sets the package name instead of deriving it from `NAME`) and `TITLE_TEXT`.
- 3-space indent, CRLF in Cust files, no XML comments.

## Naming

- Prefix new utilities, e.g. `CExampleUtil` (see [[Customization Naming]]). Not every Core utility ends in `Util`: `PickCustomerOrder` and `InvoiceCustomerOrder` are utilities too.

## Verify

With the `ifs-dev` MCP server: `validate` both files, `generate` the `.plsql` (it carries the code), and `read_generated` the output to confirm the package spec lists your public methods.

## Pitfalls

- **Putting methods in the `.utility` file.** It only declares the package. Methods go in the `.plsql`.
- **Using a utility for data that belongs to an entity.** If the logic reads and writes one entity's table, it usually belongs in that entity's `.plsql`.
