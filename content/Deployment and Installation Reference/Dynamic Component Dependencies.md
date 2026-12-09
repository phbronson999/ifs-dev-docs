---
title: Dynamic Component Dependencies
publish: true
tags:
  - ifs-deployment
  - ifs-deployment/profile
aliases:
  - '@DynamicComponentDependency'
  - dynamic dependency
  - optional component
  - Component_SYS.INSTALLED
related:
  - '[[Component Deployment Profile File]]'
  - '[[PL-SQL Annotations]]'
  - '[[Projection File Structure]]'
---

# Dynamic Component Dependencies

Every component lists the components it uses in the `[Connections]` section of its `deploy.ini` (see [[Component Deployment Profile File#`[Connections]`]]):

```ini
[Connections]
Mfgstd=STATIC
Order=DYNAMIC
Purch=DYNAMIC
```

- **`STATIC`**: the component must be installed first. Code can use it freely.
- **`DYNAMIC`**: the component may not be installed. Every piece of code that uses it must be marked with `@DynamicComponentDependency <COMPONENT>`, in every file type.

Dependencies can go both ways (in core, `Shpord` lists `Order` as `DYNAMIC`, and `Order` lists `Shpord` as `DYNAMIC`), and the same component can be `STATIC` for one component and `DYNAMIC` for another. In 25.1.16 core, about 2,700 connections are `DYNAMIC` and about 550 are `STATIC`.

> [!warning] A Missing Annotation Breaks Deployment
> If code uses a `DYNAMIC` component without `@DynamicComponentDependency`, deployment fails on installations that don't have that component.

Checked against IFS Cloud 25R1 (25.1.16).

---

## Where the Annotation Goes

The annotation goes on its own line directly before the item that uses the optional component.

| File type | Core files using it | Typically annotates |
|-----------|--------------------:|---------------------|
| `.client` | ~2,100 | `include fragment`, `field`, `group`, navigator `entry` |
| `.projection` | ~1,500 | `include fragment`, `reference`, `attribute`, `entityset` |
| `.fragment` | ~860 | `include fragment`, `reference`, client items |
| `.plsvc` | ~390 | a procedure, function, or type |
| `.plsql` | ~60 | a procedure or function |

It isn't used in `.entity`, `.utility`, `.views`, or `.storage` files in core. In an `.entity`, an association to an optional component uses `DynamicComponentReference "<COMPONENT>";` instead (see [[Entity (Base Server)]]); in a `.views` file, use a manual `$IF` (see [[#What the Build Does With It]]).

In PL/SQL, annotate private `___` methods: in core, 131 of 132 annotated `.plsql` methods are private. Since 25R1, the annotation is rejected on public methods.

```marble
-- .projection / .fragment
@DynamicComponentDependency PURCH
include fragment ValidSupplierLovSelector;

@Override
entity ExampleRecord {
   @DynamicComponentDependency PURCH
   reference VendorNoRef(VendorNo) to ValidSupplierLov(VendorNo);
}
```

```marble
-- .client
@DynamicComponentDependency PURCH
include fragment ValidSupplierLovSelector;

group ExampleGroup for ExampleRecord {
   @DynamicComponentDependency PURCH
   field VendorNoRef;
}
```

```sql
-- .plsql / .plsvc
@DynamicComponentDependency PURCH
FUNCTION Get_Supplier_Name___ (
   vendor_no_ IN VARCHAR2 ) RETURN VARCHAR2
IS
BEGIN
   RETURN Supplier_API.Get_Vendor_Name(vendor_no_);
END Get_Supplier_Name___;
```

The annotation isn't needed for `STATIC` dependencies. In core, `Order` never annotates its `STATIC` dependencies `Rceipt` and `Shpmnt`, but annotates its `DYNAMIC` dependency `Purch` hundreds of times. A few annotations on `STATIC` dependencies remain in core from before a dependency was changed; they do no harm.

---

## What the Build Does With It

In PL/SQL, the build turns the annotation into conditional compilation on the component's `INSTALLED` constant, so the code is only compiled where the component exists:

```sql
-- generated
$IF Component_Purch_SYS.INSTALLED $THEN
   ...
$END
```

In generated projection files (`<Projection>-Base.projection`, `-Base.plsvc`), the annotation is kept as it is.

You can also write `$IF Component_<Comp>_SYS.INSTALLED $THEN ... $ELSE ... $END` yourself. This is needed when an annotated function would disappear but something else still calls it, such as a view. See [[PL-SQL Annotations#Manual `$IF` for Functions Consumed by Views or `.plsvc`]].

---

## Runtime Check: `Dictionary_SYS.Component_Is_Active`

`Dictionary_SYS.Component_Is_Active('<COMP>')` is a normal runtime check (about 175 uses in core `.plsql`). It decides whether to run some code, but the code inside still has to compile without the component, so it can't call the component's packages directly. Use it together with the annotation or `$IF`, or with dynamic SQL.

```sql
IF (Dictionary_SYS.Component_Is_Active('PURCH')) THEN
   ...
END IF;
```

---

## Setting Up Your Own Component

When your customizations live in a component of your own (here `Example`), and Cust files in IFS components call into it, the dependencies run in both directions. This setup works through deployment and an upgrade:

**In your component's `deploy.ini`:**

```ini
[Component]
Name=Example

[ComponentType]
Type=Cust

[Connections]
Fndbas=STATIC
Enterp=STATIC
Invent=STATIC
Order=STATIC
...

[ExampleVersions]
25.1.16=Example Customizations Version 25.1.16
```

- List every IFS component your code calls as `STATIC`. With `DYNAMIC`, there's no install-order guarantee, and your component can be deployed before the components it needs, so its code fails to compile.
- The `[<Name>Versions]` section is mandatory. Without it, the component is generated but never registered during installation.

**In each IFS component whose Cust files call your component:**

Add a `deploy.ini` to the component in the workspace (a copy of the Core one), with one extra line:

```ini
[Connections]
...
Example=DYNAMIC
```

and mark that code with `@DynamicComponentDependency EXAMPLE` (or `$IF Component_Example_SYS.INSTALLED`, or `DynamicComponentReference "EXAMPLE"` on an entity association).

> [!warning] `STATIC` Works in One Direction Only
> `Order=STATIC` in your component's `deploy.ini` lets your component call `Order` without any markers. It does **not** let `Order`'s customizations call your component: `Order` still needs `Example=DYNAMIC` and the annotations. Never make two components `STATIC` to each other. That's a circular dependency with no valid deployment order, and core never does it: wherever one component is `STATIC` to another, the reverse is `DYNAMIC`.

> [!experiment] Found by Experiment: `DynamicComponentReference` Fails on a View's First Creation
> An entity association with `DynamicComponentReference "<COMPONENT>"` generates a `Database_SYS.Include_Dynamic_Module('<COMPONENT>')` check in the entity's generated view. During a deployment, that check came out false while the view was first being created, even though the component was installed. The view took its "not installed" branch and failed with errors such as ORA-00904 / ORA-00907, and no later pass corrected it. Where the target component was already a `STATIC` dependency, removing `DynamicComponentReference` fixed it. This was seen in one customization project and may not apply everywhere.

> [!tip] Compile Order Inside Your Component
> If objects in your component depend on each other and fail to compile in the default order, list them in order in `[CapMergeFiles]` (see [[Component Deployment Profile File]]). Core uses the same mechanism.

---

## See Also

- [[Component Deployment Profile File]] — `deploy.ini` and the `[Connections]` section
- [[PL-SQL Annotations]] — `@DynamicComponentDependency` and manual `$IF` in PL/SQL
- [[Projection File Structure]] — annotated `include fragment` lines
