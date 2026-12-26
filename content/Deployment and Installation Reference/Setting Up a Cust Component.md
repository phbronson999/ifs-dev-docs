---
title: Setting Up a Cust Component
publish: true
tags:
  - ifs-deployment
  - ifs-deployment/profile
aliases:
  - new Cust component
  - customization component
  - create a component
  - customComponents
related:
  - '[[Component Deployment Profile File]]'
  - '[[Dynamic Component Dependencies]]'
  - '[[Component Folder and File Structure]]'
  - '[[Build a Complete Feature]]'
---

# Setting Up a Cust Component

Changes to an IFS component go in `-Cust` files inside that component's folder. Work that doesn't belong to one IFS component, such as new entities, utilities, projections and clients of your own, can go in a component of your own with `Type=Cust`. Setting one up takes three pieces: the component folder, its `deploy.ini`, and an entry in the solution set. `EXAMPLE` stands in for your component.

> [!note] Checked against IFS Cloud 25R1
> Based on a working Cust component in a 25R1 (25.1.16) customization workspace and IFS's [Solution Set details](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/030_patching_system/100_solution_set/) page. IFS doesn't document these steps as one procedure, and details may differ in other releases.

---

## 1. The Component Folder

The folder sits in the workspace next to the IFS components you customize, named in lowercase:

```
example/
├── deploy.ini
├── model/
│   └── example/        .entity, .enumeration, .utility, .projection, .fragment, .client
└── source/
    └── example/
        └── database/   .plsql, .plsvc, .views, .storage, .cdb, .ins
```

The layout is the same as any component's (see [[Component Folder and File Structure]]). Add folders as you need them.

Inside the files, the component name is in upper case: `component EXAMPLE;` in models and `Component: EXAMPLE` in file headers. `.cdb` file names end in the mixed-case name, for example `121026_LeaveRequest_Example.cdb`.

## 2. `deploy.ini`

```ini
[Comments]
Date    Sign    History
-----   ----    ------------------------------------------------------------------
121026  SIGN    Added EXAMPLE component

[Component]
Name=Example

[ComponentName]
Description=Example Customizations

[ComponentType]
Type=Cust

[Connections]
FNDBAS=STATIC
ENTERP=STATIC

[ExampleVersions]
25.1.16=Example Customizations Version 25.1.16
```

- `[ExampleVersions]` is mandatory, and its prefix must match `Name`. The workspace's component uses the IFS version it runs on, and added a line when its customizations were upgraded to a new release. It has no `[ExampleUpgrade]` section.
- List every IFS component your code calls under `[Connections]` as `STATIC`, and add more as your code starts using them. See [[Dynamic Component Dependencies#Setting Up Your Own Component]] for why they should be `STATIC`.
- Cust `.cdb` and `.ins` files aren't listed in `deploy.ini`.
- Add `[CapMergeFiles]` only if objects in your component fail to compile in the default order.

The full file format is in [[Component Deployment Profile File]].

## 3. Add It to the Solution Set

The solution set file, `fndbas/solutionset.yaml` in the workspace, lists the active components. According to IFS, it also lists "any components added as part of a customization that should also be included in the solution set". Add yours under `customComponents`:

```yaml
customComponents:
  example: true
```

A component set to `false` is inactive (see [Solution Set details](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/030_patching_system/100_solution_set/)). IFS says adding or modifying a solution set must be done as a delivery.

Commit the component folder and its `deploy.ini` together with the solution set change. In one project, a sanity build ordered after the component was added to `solutionset.yaml`, but before its `deploy.ini` existed, failed during database generation.

`solutionset.yaml` can't be layered, so it needs extra care in updates (see [[Service and Release Updates#Non-Layered Files]]). During a release update, your custom components have to be added back to it.

## 4. Getting It into an Environment

A Build Place build or a delivery that contains the component installs it and registers its dependencies from `deploy.ini`. Until then, your development database doesn't know about it. [[Build a Complete Feature#Step 1: Add the Component Dependency|Build a Complete Feature]] shows how to register a dependency in a development database when you need it sooner.

## 5. IFS Components That Call Your Component

If `-Cust` files in IFS components call your component's code, each of those components needs `Example=DYNAMIC` in a workspace copy of its `deploy.ini`, and the calling code needs `@DynamicComponentDependency EXAMPLE`. See [[Dynamic Component Dependencies#Setting Up Your Own Component]].

---

## See Also

- [[Component Deployment Profile File]] — `deploy.ini` sections and syntax
- [[Dynamic Component Dependencies]] — dependencies between your component and IFS components
- [[Component Folder and File Structure]] — where each file type lives
- [[Build a Complete Feature]] — building a feature in the component
