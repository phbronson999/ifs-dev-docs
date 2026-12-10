---
title: IFS Base Server Reference
publish: true
tags:
  - ifs-base-server
  - index
aliases:
  - Base Server Reference
  - Base Server Layer
related:
  - '[[Marble Language Reference/README|IFS Marble Language Reference]]'
---

# IFS Base Server Reference

The **Base Server layer** is the foundation of every IFS Cloud component. It defines the business entities (Logical Units), enumerations, and utilities that the Aurena/Marble layer builds on top of. You cannot write a meaningful projection or client without understanding what the base server has already defined.

> [!info] Official Reference
> IFS maintains a generated reference at [developer.ifs.com — Base Server Syntax](https://developer.ifs.com/assets/pages/devstudioreference/generated/base/server/default.htm). Sub-pages require an IFS-approved browser session.

---

## The Critical XML Gotcha

> [!warning] These Files Look Like Text — They Are Actually XML
> `.entity` and `.enumeration` files appear to be text/code in Developer Studio. They are **not**. The IDE displays them in a text-like editor, but the underlying files are stored as **XML**.
>
> `.overview` files are also XML, but are displayed as a **visual diagram** (boxes connected by lines) — you never see the underlying text at all.
>
> `.plsql`, `.views`, `.plsvc`, `.storage`, `.ddlsource`, `.dmlsource` are **real text files** that can be edited in any editor.

---

## File Types at a Glance

| Extension | Format | Purpose | Who creates it |
|-----------|--------|---------|----------------|
| `.entity` | XML (IDE text view) | Defines a Logical Unit — the core business object | Developer Studio model editor |
| `.enumeration` | XML (IDE text view) | Defines a fixed set of named values | Developer Studio model editor |
| `.utility` | XML (IDE text view) | Declares a stateless utility package | Developer Studio model editor |
| `.dbchange` | XML (IDE text view) | Database upgrade/migration change set | Developer Studio |
| `.overview` | XML (visual diagram) | Entity relationship diagram | Developer Studio diagram editor |
| `.plsql` | PL/SQL text | Oracle PL/SQL package — the business logic | Hand-coded |
| `.views` | SQL text | Oracle view definitions | Hand-coded or generated |
| `.storage` | SQL text | Table and index DDL | Hand-coded or generated |
| `.ddlsource` | SQL text | Additional DDL | Hand-coded |
| `.dmlsource` | SQL text | DML scripts (data patches) | Hand-coded |
| `.upg` | SQL text | Upgrade script from one component version to the next, listed in `deploy.ini` (e.g. `2110.upg`) | Hand-coded |
| `.cdb` | SQL text | Database object changes for a release (e.g. `25R1-GA.cdb`) | Hand-coded |
| `.ins` | SQL text | Installation data, e.g. registering a batch schedule method | Hand-coded |

> [!note] `.dbchange`, `.ddlsource`, and `.dmlsource`
> Developer Studio offers these file types, but IFS Cloud 25.1.16 core and the 25R1 customization workspace have no real examples of them.

---

## Layer Architecture

```marble
Aurena UI (.client / .fragment)
         │ consumes
         ▼
Projection API (.projection / .fragment)
         │ maps to PL/SQL via naming convention
         ▼
Service Implementation (.plsvc)
         │ calls
         ▼
Oracle PL/SQL Package (.plsql)  ◄── This is the Base Server layer
         │ reads/writes
         ▼
Oracle Database (.views / .storage / tables)
```

The Base Server layer is everything from `.plsql` downward. The entity model (`.entity`) is the design-time definition that **generates** the `.plsql` and `.views` skeleton — you then fill in the business logic by hand.

---

## Notes in This Vault

### Model Definitions (XML-backed)

```base
filters:
  and:
    - file.hasTag("ifs-base-server/model")
views:
  - type: table
    name: Model Definitions (XML-backed)
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

### PL/SQL & Source Files

```base
filters:
  and:
    - file.hasTag("ifs-base-server/source")
views:
  - type: table
    name: "PL/SQL & Source Files"
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

---

## Key Concepts

**Logical Unit (LU)** — The fundamental building block. An entity is a Logical Unit. Its PL/SQL package is named `<EntityName>_API`. Its database view is `<ENTITY_NAME>`. Every attribute in the entity becomes a column.

**Component** — The IFS module that owns the LU (e.g., `SHPORD`, `CONFIG`, `MPCCOM`). Every file declares which component it belongs to.

**Layer** — `Core` for IFS base code, `Ext`/`Cust` for customizations. Setting `layer Ext` or `layer Cust` signals that this file is a customization and should not be overwritten by IFS upgrades.

**Code Generation** — The entity/enumeration/utility model files are design artifacts. Developer Studio **generates** the PL/SQL package skeleton, view definitions, and table DDL from them. You then add business logic to the generated skeleton.

---

## See Also

- [[Entity (Base Server)]] — full entity reference
- [[Enumeration (Base Server)]] — enumeration definition
- [[Lookup (Base Server)]] — enumeration-like entity whose values are edited from the client
- [[Utility (Base Server)]] — utility package declaration
- [[Attribute Control Flags]] — decoding AMIUL, KMI-L, A-IUL etc.
- [[Code Generation Properties]] — `codegenproperties` on entities, attributes, and associations
- [[Overview Diagram]] — the visual entity relationship diagram
- [[PL-SQL Annotations|PL/SQL Annotations]] — @Override, @Final, @SecurityCheck etc.
- [[Marble Language Reference/README|IFS Marble Language Reference]] — the Aurena/projection layer that builds on this
- [[Component Deployment Profile File]] — the `deploy.ini` that declares, versions, and upgrades the component these constructs belong to
