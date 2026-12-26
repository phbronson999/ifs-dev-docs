---
title: Generated Files
publish: true
tags:
  - ifs-deployment
  - ifs-deployment/structure
aliases:
  - build/gen
  - generated code
  - .apy file
  - .api file
  - .apv file
  - .cre file
  - .svc file
  - .cpi file
  - -Base files
related:
  - '[[Component Folder and File Structure]]'
  - '[[PL-SQL Annotations]]'
  - '[[PLSVC File]]'
  - '[[Fragment]]'
---

# Generated Files

When you save a model or source file, Developer Studio generates the code that's actually deployed. You rarely need to open it, but knowing where your code ends up helps with debugging, and lets you check what a change will do before you deploy it. This is most useful when layering makes it hard to tell what your Cust code inherits from Core and what it replaces.

> [!note] Checked against IFS Cloud 25R1
> The folder layout and file types here come from a 25R1 (25.1.16) Developer Studio project. Details may differ in other releases.

Generated files are under the project's `build/gen/` folder. Every one of them is marked "Do not edit" and is overwritten the next time its model is saved. Files only exist for models that have been generated in this project, and they can be older than your latest source change.

---

## Folder Layout

| Folder | Contains |
|--------|----------|
| `gen/db/<component>/database/<component>/` | The database code that gets deployed, plus the `-Base` files it's built from. This is the folder you'll use. |
| `gen/meta/<component>/model/<component>/TranslationPaths/` | Translation extracts for Cust-layer models: `translationDb_<Name>-Cust.xml` (entity and PL/SQL texts), `translationProjection_<Name>-Cust.xml` and `translationWeb_<Name>-Cust.xml` (client texts). Each text's `Origin` attribute shows which file or fragment it came from. |
| `gen/projection/` | Java interface stubs for projection actions implemented in Java, and a `Category.csv` per projection. |
| `gen/replication/<component>/database/<component>/` | Site-replication packages (`<Name>RRP-Base.plsql`, `<Name>RSP-Base.plsql`) for entities with replication enabled. |

---

## `-Base` Files vs. Final Files

`gen/db` holds two kinds of files:

- **`-Base` files** (`layer Base;`) are generated from the model alone: what the framework produces before any Core or Cust code is added. They aren't deployed.
- **Final files** combine the `-Base` code with the Core and Cust layers. These are what's deployed, so they show what will actually run.

To check what your Cust code does, look in the final file. Your `@Override` code, the Core code it overrides, and anything included from fragments are only there.

---

## Files by Source

### Entity and PL/SQL (`.entity`, `.plsql`, `.views`, `.storage`)

| Generated file | What it is | Kind |
|----------------|-----------|------|
| `<Name>-Base.plsql` | The framework's PL/SQL from the entity: CRUD, `Unpack___`, `Check_*`, `Get_*`, state machine | `-Base` |
| `<Name>-Base.views` | The generated view and column comments | `-Base` |
| `<Name>-Base.storage` | The generated table and columns | `-Base` |
| `<Name>.api` | Package specification of `<Name>_API` | Final |
| `<Name>.apy` | Package body of `<Name>_API` | Final |
| `<Name>.apv` | `CREATE VIEW` script for the entity's views | Final |
| `<Name>.cre` | Script that creates the table, sequences, indexes and constraints | Final |
| `<Name>LANG.ins`, `<Name>-CustLANG.ins`, `<Name>REPL_TRG.ins` | Small install scripts: language refresh, replication triggers | Final |
| `<Name>EntityMiddletierMetaData.json` | The entity's basic CRUD OData API | Template |

**The `.apy` shows how layers combine.** A method with code in several layers becomes one procedure with a nested procedure per layer. For an `@Override` of `Update___` in a Cust `.plsql`, the `.apy` has local procedures `Base`, `Core` and `Cust`. The outer procedure calls `Cust`, and `super(...)` in your code becomes a call to `Core`, which calls `Base`. Each one logs a trace with its layer, such as `Example_API.Update___ (Cust)`. Search the `.apy` for those strings to find each layer's code.

**Cust view changes are merged into the `.apv`.** A `$IF Component_<X>_SYS.INSTALLED` block in a Cust `.views` file becomes dynamic SQL in the `.apv`, added only when that component is installed.

### Projection (`.projection`, `.plsvc`)

| Generated file | What it is | Kind |
|----------------|-----------|------|
| `<Projection>-Base.projection` | The projection text with included fragments, without Cust `@Override` changes | `-Base` |
| `<Projection>-Base.plsvc` | Declarations for the projection's PL/SQL: record types and `Do_<Action>` wrappers | `-Base`, mostly |
| `<Projection>.svc` | Creates the `<Projection>_SVC` package, creates virtual-entity tables, and registers the projection's entitysets, entities, actions and metadata | Final |
| `<Projection>MiddletierMetaData.json` | The projection's OData metadata. The `.svc` loads the same content into the database. | Final |
| `<Projection>MiddletierDocMetaData.json` | A documentation variant of the above | Final |
| `<Projection>ClientMetaDataForProjection.json` | The projection described for the client | Final |

The `.svc` is where your `.plsvc` code ends up, next to the Core code and with the same `(Cust)`/`(Core)` trace strings as the `.apy`. Code from included fragments is marked with `-- Fragment <COMPONENT>/<FragmentName>` comments.

`-Base.plsvc` isn't purely pre-Cust: it also declares actions that only the Cust projection adds. Use the `.svc` for the final result.

### Client (`.client`, `.fragment`)

| Generated file | What it is | Kind |
|----------------|-----------|------|
| `<Client>-Base.client` | Default selectors, lists, state commands and badges generated for the projection's entities. It has no pages, assistants or navigator entries, and none of your client code. | `-Base` |
| `<Client>.cpi` | Script that loads the client's metadata into the database as JSON through `Model_Design_SYS` | Final |
| `<Client>ClientMetaData.json` | The same client metadata as a JSON file | Final |

The `.cpi` and `ClientMetaData.json` hold the client after everything is combined: Core, your Cust `@Override` changes, and every included fragment, including fragments included by other fragments. Use them to check what a page, group or assistant looks like after your overrides. See [[Assistant#Customizing a Core Assistant|Customizing a Core Assistant]].

A `.fragment` has no generated files of its own and isn't deployed on its own. Its code is deployed with each projection and client that includes it, and deploying a fragment from Developer Studio deploys all of them (checked on 25R1).

### Reports

| Generated file | What it is | Kind |
|----------------|-----------|------|
| `<Report>.rdf` | The report's `<REPORT>_RPI` package | Final |

---

## Where to Look

| To check… | Open |
|-----------|------|
| PL/SQL logic after your overrides, and which layer runs | `.apy` (search for `(Cust)`, `(Core)`, `(Base)`) |
| Public method signatures | `.api` |
| View definitions | `.apv` |
| Table, columns, sequences and indexes | `.cre` |
| Projection actions and functions after your overrides | `.svc` |
| What the projection exposes | `MiddletierMetaData.json`, `ClientMetaDataForProjection.json` |
| A page, group or assistant after overrides and fragments | `.cpi` or `ClientMetaData.json` |
| What the framework generates before any layer's code | The `-Base` files |
| Which file or fragment a translatable text came from | `gen/meta/…/translation*-Cust.xml` |

---

## See Also

- [[Component Folder and File Structure]] — where the source files you edit live
- [[PL-SQL Annotations]] — `@Override`, `@Overtake` and `super`
- [[PLSVC File]] — the projection's PL/SQL implementation
- [[Fragment]] — including fragments in clients, projections and other fragments
