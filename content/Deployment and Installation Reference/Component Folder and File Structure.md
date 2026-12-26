---
title: Component Folder and File Structure
publish: true
tags:
  - ifs-deployment
  - ifs-deployment/structure
aliases:
  - component checkout structure
  - component folder structure
  - server/reports/images
  - manualdeploy
  - lobby folder structure
  - fndbas folder structure
  - platform component folders
  - install.tem location
related:
  - '[[Component Deployment Profile File]]'
  - '[[Base Server Reference/README|IFS Base Server Reference]]'
  - '[[Marble Language Reference/README|IFS Marble Language Reference]]'
---

# Component Folder and File Structure

Every IFS Cloud **component** checkout (e.g. `shpord`, `fndbas`, `taxled`) follows the same top-level folder layout on disk. [[Component Deployment Profile File|deploy.ini]] documents *how* a component is versioned and installed, and [[Base Server Reference/README|IFS Base Server Reference]] / [[Marble Language Reference/README|IFS Marble Language Reference]] document *what's inside* a `.entity` or `.client` file — but neither documents *where in the folder tree* a given file type physically lives. This note fills that gap: the physical map of a component's checkout, including several build/delivery folders that IFS ships and consumes but doesn't document publicly.

> [!info] Ordinary components vs. the platform component
> The [Top-Level Layout](#top-level-layout) below is the structure common to every component, verified against `shpord`, `taxled`, and `fndbas` alike. `fndbas` (Foundation1) is also the **platform component** — it additionally ships the Ant/Helm build and installer tooling, integration/replication infrastructure, and workflow definitions used to build and install *all* of IFS Cloud. Those extra folders are real, but they're specific to `fndbas` acting as the platform component, not something every component has — they're broken out separately under [Platform-Component Additions](#platform-component-additions-seen-only-in-fndbas).

---

## Top-Level Layout

```
<component>/
├── deploy.ini
├── manualdeploy/
│   └── database/
│       └── <component>/
│           └── *.sql
├── model/
│   └── <component>/
│       ├── *.client
│       ├── *.fragment
│       ├── *.projection
│       ├── *.entity
│       ├── *.enumeration
│       ├── *.utility
│       ├── *.overview
│       ├── *.filter
│       ├── *.report
│       ├── *.dimension
│       └── *.fact
├── server/
│   ├── lobby/
│   │   ├── pages/
│   │   │   └── *.page.xml
│   │   ├── elements/
│   │   │   └── *.element.xml
│   │   └── datasources/
│   │       └── *.datasource.xml
│   ├── reports/
│   │   ├── layouts/
│   │   │   └── *.rdl
│   │   ├── schemas/
│   │   │   └── *.xsd
│   │   ├── images/
│   │   │   └── <COMPONENT>/
│   │   │       └── <REPORT_NAME>/
│   │   │           ├── *.gif
│   │   │           └── *.jpg
│   │   └── samplexml/
│   │       └── *.xml
│   └── translation/
│       └── *.lng
├── source/
│   └── <component>/
│       ├── database/
│       │   ├── *.plsql
│       │   ├── *.views
│       │   ├── *.storage
│       │   ├── *.rdf
│       │   ├── *.upg
│       │   ├── *.cdb
│       │   ├── POST_*.sql
│       │   └── BIServices/
│       │       ├── *.cre
│       │       ├── *.apv
│       │       └── *.ins
│       └── projection/
│           └── packages/
│               └── <Name>/
│                   └── com/
│                       └── ifsworld/
│                           └── projection/
│                               └── *.java
└── test/
    └── <component>/
        └── database/
            ├── *.pltst
            └── *.plsvt
```

- `<component>/` — e.g. `shpord/`
- `deploy.ini` — see [[Component Deployment Profile File]]
- `manualdeploy/database/<component>/*.sql` — scripts NOT run automatically by the installer
- `model/<component>/` — flat folder, no subfolders
- `server/reports/images/`, `server/reports/samplexml/` — not present in every component
- `test/<component>/database/*.pltst` — entity tests; `*.plsvt` — service/projection tests

---

## `model/<component>/`

A single **flat** folder — no subfolders — holding every Marble model file for the component, already documented elsewhere in this vault:

| Extension | Documented in |
|---|---|
| `.client`, `.fragment` | [[Marble Language Reference/README|IFS Marble Language Reference]] → Client |
| `.projection` | [[Marble Language Reference/README|IFS Marble Language Reference]] → Projection |
| `.entity`, `.enumeration`, `.utility`, `.overview` | [[Base Server Reference/README|IFS Base Server Reference]] |
| `.filter` | Reusable named query filter, referenced from `.projection`/`.client` files |
| `.report` | Report model declaration — the design-time counterpart to the `.rdl`/`.xsd` pair under `server/reports/` and the `.rdf` under `source/<component>/database/` |
| `.dimension`, `.fact` | BI model declarations — the design-time counterpart to the `.cre`/`.apv`/`.ins` files under `source/<component>/database/BIServices/` |

All of these are created through the normal Developer Studio **model editors** (New → Entity, New → Client File, etc.) — nothing in `model/` is meant to be hand-placed.

---

## `source/<component>/`

### `database/`

PL/SQL and generated SQL, keyed by Logical Unit or projection name:

| Extension | Pairs with | Created by |
|---|---|---|
| `.plsql`, `.views`, `.storage` | `<Name>.entity` in `model/` | Skeleton **generated** by Developer Studio from the entity model; business logic then hand-written into the generated `.plsql`. See [[Base Server Reference/README|IFS Base Server Reference]]. |
| `.plsvc` | `<Name>Handling.projection` in `model/` | Skeleton generated when a projection action/function is given a PL/SQL server implementation; body hand-written. |
| `.rdf` | `<Name>.report` in `model/`, `<Name>Rep.rdl`/`.xsd` in `server/reports/` | **Fully generated** — its header literally reads *"This file is generated and will be overwritten at next model change."* Don't hand-edit. |
| `.upg` | Listed in `deploy.ini`'s `[<component>Upgrade]` | Hand-written upgrade script, one per version-to-version step. See [[Component Deployment Profile File]]. |
| `.cdb` | In core, named after a release/service-update baseline (e.g. `25R1-GA.cdb`, `25R1-SU05.cdb`). In the Cust layer, named `<MMDDYY>_<Description>_<Component>.cdb` | Hand-written database change script. In core, a correction script for a specific release baseline — distinct from `.upg`, which is keyed to a version transition rather than a release tag. In the Cust layer, it's how new tables and columns reach the database, so it's required for them; Cust `.cdb` files aren't listed in `deploy.ini`. See [[Build a Complete Feature]]. |
| `POST_<COMPONENT>_*.sql` | Listed in `deploy.ini`'s `[PostInstallationData]` / `[PostInstallationDataSeq]` | Hand-written; runs after all components are deployed. See [[Component Deployment Profile File#`[PostInstallationData]`, `[PostInstallationDataSeq]`, and `[PostInstallationObject]`\|Component Deployment Profile File]]. |

#### `database/BIServices/`

Backing objects for the component's BI fact/dimension model (`.dimension`/`.fact` files in `model/`): `.cre` (materialized view table create), `.apv` (Application View / access-layer objects), `.ins` (metadata insert scripts registering the BI object), plus their own `.upg` entries. Scaffolded from the BI model, with generated SQL bodies filled in by hand where the model can't express the logic.

### `projection/packages/<Name>/com/ifsworld/projection/*.java`

Java implementations for projection actions/functions/stream handlers, used instead of `.plsvc` when the logic needs a Java library or an external call the PL/SQL layer can't make cleanly (e.g. `DocObjectAttachmentControlActionsImpl.java`, `...FunctionsImpl.java`, `...StreamAttributesHandlerImpl.java`). Developer Studio generates the class skeleton and the `com/ifsworld/projection/` package path when a projection action/function's implementation language is set to Java; the method bodies are hand-written.

---

## `server/`

Everything under `server/` is delivery/runtime content — none of it is a Marble source file, and none of it is documented under [[Marble Language Reference/README|IFS Marble Language Reference]] or [[Base Server Reference/README|IFS Base Server Reference]].

### `server/lobby/`

Exported IFS Aurena **Lobby** content — dashboards, KPIs, and their data sources — as XML, one file per object, named `<DISPLAY NAME> - <guid>.<type>.xml`:

| Subfolder | File suffix | Contents |
|---|---|---|
| `pages/` | `.page.xml` | A Lobby page (the dashboard container) |
| `elements/` | `.element.xml` | A single tile/KPI/chart element placed on a page |
| `datasources/` | `.datasource.xml` | The query backing an element |

These are authored in the Lobby Designer web UI at runtime, then **exported and checked in manually** — there's no Developer Studio model editor for them. This is also where [[Component Deployment Profile File#`[ObsoleteFilesRemove]`|`[ObsoleteFilesRemove]`]] entries most often point, since renamed/replaced Lobby elements leave the old exported file behind unless explicitly removed.

### `server/reports/`

| Subfolder | Contents | Created by |
|---|---|---|
| `layouts/` | `<Name>Rep.rdl` — the report layout definition | Generated/maintained by the RDLC report designer tied to the `.report` model file |
| `schemas/` | `<Name>Rep.xsd` — the XML schema describing the report's data shape | Generated alongside the `.rdl` |
| `images/` | Static `.gif`/`.jpg`/etc. assets referenced by report layouts, under `images/<COMPONENT>/<REPORT_NAME>/` | **Not generated at all — placed manually.** Plain binary assets; nothing in Developer Studio's model or report editors creates this folder or copies images into it for you. |
| `samplexml/` | `<Name>.xml` — a sample data document for a report, used to preview/validate the layout against real-shaped data outside the running application | Hand-placed alongside the layout; not tied to a specific model file |

> [!warning] `server/reports/images/` is easy to miss
> This folder doesn't exist in every component — only where a report layout actually embeds an image (confirmed in `fndbas/server/reports/images/FNDBAS/FUNCTIONAL_AREA_CONFLICT_REP/*.gif` and `taxled/server/reports/images/TAXLED/<REPORT_NAME>/page-*.jpg`). The path segments below `images/` are the **component name in uppercase**, then the **report name in uppercase**, matching the `<Name>Rep` report's registered name. Because nothing scaffolds this folder, a report that references an image will build/deploy fine right up until something actually tries to render the image — and the error won't point you at `server/reports/images/` since it isn't mentioned in any official file-structure reference.
>
> `samplexml/` follows the same rule: seen in `fndbas` and `taxled`, absent from `shpord` — present only where someone added a sample data file for that component's reports, not scaffolded by any tool.

### `server/translation/`

`<Component>_<MainType>-<Layer>.lng` — IFS Foundation Language Files, one per main type (`BI`, `CONFIGCLIENT`, `LU_BasicData`, `LU_LogicalUnit`, `SVC`, `WEB`, `WEB_FieldDescription`). Plain text, structured as a `CS:` (context string) tree mirroring the client/projection labels that need translation.

---

## `manualdeploy/database/<component>/`

Scripts intentionally **excluded** from the automatic merge/deploy process — the name is literal. Typically named `<Component>cl.sql` ("cleanup"); the one surveyed in `shpord` (`Shpordcl.sql`) drops obsolete backup tables and columns left over from earlier upgrades. Unlike everything under `source/<component>/database/`, files here require a DBA (or explicit manual step in the install run) to execute — they are not picked up by `deploy.ini`'s merge sections.

---

## `test/<component>/database/`

PL/SQL unit tests, split by what they test:

| Extension | Tests |
|---|---|
| `.pltst` | An entity/Logical Unit (e.g. `ShopOrd.pltst`, `ManufacturedPartUtil.pltst`) |
| `.plsvt` | A projection/service handling package (e.g. `CreateShopOrderReportsHandling.plsvt`, `UnParkShopOrderDialog.plsvt`) |

---

## Platform-Component Additions (seen only in `fndbas`)

`fndbas` (Foundation1) is the **platform component** — besides everything above, it also ships the tooling used to build and install *all* of IFS Cloud, plus integration/replication/workflow infrastructure that a normal business component like `shpord` has no reason to carry. These folders sit at the same level as `model/`, `server/`, `source/`, and `test/`, or as extra subfolders within them:

```
fndbas/
├── build/                          -- the Ant build system itself
│   ├── build.xml
│   ├── build.properties
│   ├── IfsBuildTasks/               -- custom Ant task Java classes
│   └── artifact/
│       └── manifest_fndbas_*.xml    -- one manifest per shipped build artifact/module
├── template/
│   └── fndbas/
│       ├── *.tem                   -- install.tem, default.tem, define.tem, biservices.tem, ...
│       └── *.dbt                   -- Oracle DB creation templates (per OS / storage layout)
├── ifsinstaller/                   -- Kubernetes/Helm installer (image-versions, master-chart-template, ...)
├── ifsinstallerupdater/             -- installer self-update tooling
├── nobuild/
│   ├── *.sql                       -- one-off generator scripts (not deployed content themselves)
│   └── connect_config/
│       └── *.sql                   -- scripts that generate IFS Connect .ins config
├── server/
│   ├── reports/
│   │   ├── signatures/
│   │   │   └── *.png                -- digital-signature / watermark images a report can stamp onto output
│   │   ├── stdlogo/
│   │   │   └── *.gif                -- the standard IFS logo image available for reports to embed
│   │   └── fonts/
│   │       ├── userconfig.xml
│   │       └── base/
│   │           └── ttf/
│   │               └── *.ttf        -- bundled TrueType fonts for the report rendering engine
│   ├── profiles/
│   │   └── *.xml                   -- default user profile definitions
│   └── connect_config/
│       └── *.xml                   -- IFS Connect routing/queue configuration
├── source/fndbas/
│   ├── framework/                  -- {bpa, database, fndext, fndrpn, thirdparty}: platform framework code
│   ├── fetch/                      -- report/data fetch service (src/, test/)
│   ├── replication/
│   │   └── *.plsql                 -- mobile/offline replication send & receive packages
│   ├── transformers/
│   │   └── <Name>/                 -- standalone Java (Ant/NetBeans) projects for IFS Connect message transforms
│   ├── workflow/
│   │   └── bpmn/
│   │       └── *.bpmn              -- Camunda process definitions backing Workflow/BPA actions
│   └── server/
│       └── lib/                    -- placeholder for third-party jars
└── test/
    ├── batstests/
    │   └── *.bats                  -- Bash (BATS) tests for the install shell scripts
    ├── installertst/                -- Maven/Java unit tests for the installer
    └── installerupdater/
```

| Folder | What it is |
|---|---|
| `build/` | The Ant build system source — `build.xml`/`build.properties`, custom Ant tasks, and one `manifest_fndbas_*.xml` per build artifact it produces (`ifs-fnd-connect`, `ifs-code-generator`, `ifsinstaller`, `translation-downloader`, etc.). This is the tooling that builds every component's checkout into a deliverable — not something authored per-component. |
| `template/<component>/*.tem` | The actual `.tem` template files referenced throughout [[Component Deployment Profile File]] — `install.tem` (with the `BootStrapSection` that `[Bootstrap]` entries merge into), `default.tem`, `define.tem` (target of `[<component>Defines]`), `biservices.tem`, `cdb_template.tem`. `.dbt` files alongside them are Oracle database-creation templates (per OS and storage layout combination). |
| `ifsinstaller/`, `ifsinstallerupdater/` | The Kubernetes/Helm-based cloud installer and its self-update mechanism. Owned entirely by `fndbas`. |
| `nobuild/` | Scripts that generate other deploy files but aren't themselves deployed — e.g. `connect_config/ConnectConfig.sql` generates the `.ins` file that registers IFS Connect configuration. "nobuild" describes the scripts' role (build-time generators), not a folder the merge process ignores the way `[IgnoreDeployFiles]` does. |
| `server/reports/signatures/` | Digital-signature / watermark PNGs (e.g. `ifsapp.png`, `fullwatermark.png`) that a report layout can stamp onto its output. |
| `server/reports/stdlogo/` | The standard logo image (`IFSlogbw.gif`) available for any report to embed. |
| `server/reports/fonts/` | Bundled TrueType fonts under `base/ttf/*.ttf` plus a `userconfig.xml`, used by the report rendering engine. Also confirmed in `ucfont`, so it's not strictly unique to `fndbas`, but it's still rare — most components have no `fonts/` folder at all. |
| `server/profiles/` | Default user profile XML (e.g. `fndbas_IFS_Standard_default.xml`). |
| `server/connect_config/` | IFS Connect routing/queue configuration XML, generated from `nobuild/connect_config/`. |
| `source/fndbas/framework/` | Platform framework code split into `bpa` (Business Process Automation), `database`, `fndext`, `fndrpn` (report printing node), and `thirdparty` (bundled libraries like a PDF library). |
| `source/fndbas/replication/*.plsql` | Mobile/offline replication packages, named `<Entity>RSP`/`<Entity>RRP` (replication send/receive package). |
| `source/fndbas/transformers/<Name>/` | Each is a self-contained Java project (own `build.xml`, `src/`, `test/`) implementing one IFS Connect message transformer (`ToUpper`, `ToMixedCase`, `JSONTransformerGeneric`, etc.). |
| `source/fndbas/workflow/bpmn/*.bpmn` | Camunda BPMN process definitions backing the Workflow/BPA feature. |
| `test/batstests/`, `test/installertst/`, `test/installerupdater/` | Tests for the build/install tooling itself (shell-script tests via BATS, Java tests via Maven) — not tests of business logic the way `test/<component>/database/*.pltst` is. |

> [!info] If you're working in an ordinary component
> None of this applies to a component like `shpord`, `taxled`, or similar — you'll only encounter these folders if you're touching `fndbas` itself or the platform build/install tooling.

---

## Generated vs. Manual — Quick Reference

| Created by the normal Developer Studio flow | Must be created/placed manually |
|---|---|
| Everything in `model/<component>/` (`.entity`, `.client`, `.projection`, `.report`, `.dimension`, `.fact`, etc.) | `manualdeploy/database/<component>/*.sql` |
| `.plsql` / `.views` / `.storage` skeletons (body hand-filled) | `server/reports/images/**` — no editor creates this folder or copies images into it |
| `.plsvc` skeletons (body hand-filled) | `server/lobby/**` — exported from the Lobby Designer UI, checked in by hand |
| `.rdf` (fully generated, never hand-edited) | Java classes' method bodies under `source/<component>/projection/packages/**/*.java` (skeleton is generated, logic is not) |
| `.rdl` / `.xsd` report layout + schema (via the report designer) | `.upg`, `.cdb`, and `POST_*.sql` scripts (hand-written; `.cdb` files aren't listed in `deploy.ini` to run: Cust `.cdb` files never are, and in 25.1.16 core the only `.cdb` entry is one under `[ObsoleteFilesRemove]`) |
| `BIServices/*.cre` / `.apv` / `.ins` scaffolding | — |

---

## See Also

- [[Component Deployment Profile File]] — `deploy.ini`, the file that ties `.upg`, `POST_*.sql`, and `[ObsoleteFilesRemove]` entries back to specific files in this tree
- [[Base Server Reference/README|IFS Base Server Reference]] — the content format of `.entity`, `.enumeration`, `.utility`, `.plsql`, `.views`, `.storage`
- [[Marble Language Reference/README|IFS Marble Language Reference]] — the content format of `.client`, `.projection`, `.fragment`
- [[README|Deployment and Installation Reference]] — section index
