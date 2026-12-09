---
title: Configuration Management
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Application Configuration Package
  - ACP
  - appconfig
related:
  - '[[Customization Development Flow]]'
  - '[[Deliveries to a Remote Use Place]]'
---

# Configuration Management

Configurations (custom fields, custom entities, page configurations, lobbies, workflows, and so on) aren't code, but they still have to move from where they're built to UAT and production, and survive release updates. IFS's approach is to keep them in the Customer Solution repository as exported **Application Configuration Packages** (ACPs), and import them into each environment.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Configuration Management](https://docs.ifs.com/techdocs/ale/en/020_build_studio/035_configuration_management/), and the IFS Cloud 25R1 documentation, [Configuration Lifecycle Management](https://docs.ifs.com/techdocs/25r1/040_tailoring/225_configuration/850_configuration_lifecycle_management/), checked in December 2026. The installer import settings are new in 25R1.

> [!warning] Consider a Cust-layer customization instead
> Configurations are built in the client, not in Developer Studio. In our experience, in the Build Place they don't follow the same rules as Cust or core layer development. For example, a custom entity's definition can't be changed afterwards without custom scripting. When a requirement could be met either way, building it as a Cust-layer customization in Developer Studio (see [[Customization Development Flow]]) is easier to develop and maintain.

---

## Application Configuration Packages

An ACP bundles configuration items so they can be exported and imported together.

- **Export** from the Application Configuration Package page, with a version and comment. The result is a zip with one package XML file (name, export time, item list) and an `Items` folder with one file per item.
- **Import** in Solution Manager (**Import Configuration**) validates, imports, and then publishes the items. Solution Manager imports one package at a time. The installer can import several and works out the dependencies.
- Items are identified by their `ROWKEY`. The same item created separately in two environments has two different rowkeys, so it conflicts on import. Create each item once and move it from there.
- An item belongs to only one ACP.
- Import adds and updates, but never deletes. Items removed from a package have to be deleted by hand in the target environment.

---

## The Configuration Lifecycle

The Customer Solution repository is the one place that should always hold the latest correct version of every configuration.

1. **Create** the configuration in a configuration environment: a DEV environment in the Build Place, or a CFG environment in the Use Place. IFS recommends CFG, because workflows, queries, and lobbies can be hard to build and test without real data.
2. **Export and commit** it on a topic branch (see the folders below). If a feature needs both code and configuration, put them on the same branch and merge them in one pull request.
3. Optionally import it into UAT by hand for testing.
4. **Merge** the pull request to `master`.
5. **Deliver** any code the configuration depends on: order a delivery and install it in UAT, then production. Skip this when the change is configuration only.
6. **Import** the configuration into UAT, after the delivery it depends on.
7. **Import** it into production after UAT testing.

> [!important] Changes made directly in UAT or production
> If something is configured directly in UAT or production, export it and commit it to the repository just as if it had been made in CFG. Otherwise the repository no longer has the latest version.

---

## Where ACPs Go in the Repository

| Folder | What happens to it |
|--------|--------------------|
| `<component>/nobuild/appconfig/<acp name>` | Kept in the repository only. Imported by hand. |
| `<component>/server/appconfig` | Included in deliveries and imported by the installer when the delivery is installed. |
| `<component>/nobuild/lobby` | Lobby pages and elements (not in an ACP), imported by hand. |
| `<component>/server/lobby` | Lobby pages and elements installed with the delivery. |

Commit the extracted contents of an exported zip, not the zip itself. Each package must be complete: every item it depends on must also be in the repository. ACPs can live in a component of their own (for example `config/server/appconfig`).

When only a few items changed, still export the whole package, but commit only the changed item files plus the package XML file, which changes on every export.

### Importing with Deliveries

Packages in `server/appconfig` are imported by the installer when a delivery is installed. From 25R1, this is controlled by two settings:

| Setting | Default |
|---------|---------|
| **Import Application Configuration Packages (ACP) from Installer** | On |
| **Import Page Configurations from Installer** | Off |

Page configurations are only imported when both are on. The import is logged in `import_application_configurations.log`, in the installer's `importData_<timestamp>` log folder (see [[Installer Logs and Troubleshooting]]).

Importing through deliveries also puts the configurations into new DEV and topic environments automatically. The cost is that every configuration change then needs a delivery and its downtime, which is slower than importing by hand. IFS suggests it for large sets of finished, stable configurations.

---

## Release Updates

A release update can upgrade configuration metadata as part of its data upgrade. To keep the repository right:

1. Make sure the CFG environment matches the repository before starting.
2. Follow the release update until its delivery is installed in CFG. Release update deliveries for CFG should usually leave configurations out, so they don't overwrite the upgraded ones.
3. Check the impact with the Configuration Analyzer, the IFS Lobby Analyzer, and **Rebase Client Configuration** for page configurations, and fix what they find.
4. Export the changed configurations, commit them, and continue from step 2 of the lifecycle above.

---

## See Also

- [[Customization Development Flow]]: topic branches and pull requests
- [[Deliveries to a Remote Use Place]]: ordering and installing deliveries
- [[Service and Release Updates]]: the release update steps
