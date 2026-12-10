---
title: Model Your First Entity
publish: true
tags:
  - ifs-marble
  - ifs-marble/guide
  - ifs-marble/tutorial
aliases:
  - model the foundation
  - first entity tutorial
  - build your first entity
related:
  - '[[Entity (Base Server)]]'
  - '[[Attribute Control Flags]]'
  - '[[Build Your First Screen]]'
  - '[[Thinking in Marble]]'
---

# Model Your First Entity

This tutorial builds a minimal entity, deploys it, and puts a page on top of it — a real, working screen backed by a real, deployed table.

> [!info] Prerequisites
> Read [[Thinking in Marble]] first. The full syntax reference is [[Entity (Base Server)]] and [[Attribute Control Flags]] — this tutorial applies them, it doesn't repeat them.

---

## What You'll Build

A **`LeaveRequest`** entity, a projection that exposes it, and a single list page that displays it.

---

## Step 1: Create the `.entity` File

In Developer Studio, use **New → Entity**. Name it `LeaveRequest`.

```marble
entityname  LeaveRequest;
component   EXAMPLE;
layer       Cust;
description "Employee leave request";
```

---

## Step 2: Add Attributes

```marble
attributes {
   key     RequestId  NUMBER      KMI-L;
   public  LeaveType  TEXT(20)    A-IUL;
   public  StartDate  DATE        A-IUL;
   public  EndDate    DATE        A-IUL;
   public  Reason     TEXT(2000)  A-IUL;
}
```

See [[Attribute Control Flags]] for what `KMI-L` and `A-IUL` mean.

---

## Step 3: Build and Deploy

Save the `.entity` file. Developer Studio generates a set of files under "Generated Files," including a `.cre` (the raw `CREATE`/`ALTER` SQL for your new Cust-layer table/columns) alongside the `-Base.plsql`, `-Base.views`, and `-Base.storage` files. The `.cre` is not deployed automatically — you have to turn it into a `.cdb` and deploy that first:

1. Right-click the **component** in Solution Explorer → **New → Database scripts → Database Change Script...**
2. Name the script when prompted.
   > [!todo] Confirm naming convention
   > A real example seen was `020625_ConfigConvert_Config.cdb` (date + description + component). Verify the actual naming rule against [[Component Deployment Profile File]] and document it here.
3. This creates a new folder containing the empty `.cdb` (alongside a paired `.ins` file). Open the entity's generated `.cre` file and copy its SQL content into the new `.cdb`.
4. Deploy the `.cdb` — not via the component-level "Generate and Deploy Modified Files..." or "Generate Code and Deploy Entire Component" actions, but by right-clicking the `.cdb` file itself.
   > [!todo] Confirm exact command name
   > The specific context-menu action for deploying a single `.cdb` file hasn't been pinned down yet — fill in once confirmed.
5. Once the `.cdb` is deployed, build/deploy the `.entity` itself.

Once both are deployed, `LEAVE_REQUEST_TAB` and the `LEAVE_REQUEST` view exist in your schema, and `LeaveRequest_API` is a compiled package.

---

## Step 4: Wrap It in a Projection

Create `LeaveRequestHandling.projection`:

```marble
projection LeaveRequestHandling;
component EXAMPLE;
layer Cust;

----------------------------- MAIN ENTRY POINTS -----------------------------

entityset LeaveRequestSet for LeaveRequest;

------------------------------ ENTITY DETAILS -------------------------------

@Override
entity LeaveRequest {
   crud = Read, Create, Update, Delete;
}
```

The entityset exposes every attribute and key from Step 2, so the projection doesn't redeclare them. The `@Override` block only adds what the Base Server entity doesn't set: here, `crud` to allow creating, editing and deleting rows from the page.

---

## Step 5: Add a Page

Create `LeaveRequest.client`:

```marble
client LeaveRequest;
component EXAMPLE;
layer Cust;
projection LeaveRequestHandling;

-------------------------------- MAIN PAGES ---------------------------------

page List using LeaveRequestSet {
   label = "Leave Requests";
   list  LeaveRequestList;
}

----------------------------------- LISTS -----------------------------------

list LeaveRequestList for LeaveRequest {
   field RequestId;
   field LeaveType;
   field StartDate;
   field EndDate;
}
```

Build and open the page. You should see an empty grid you can add rows to.

---

## What You've Covered

| Concept | Where it appeared |
|---|---|
| Creating a `.entity` file | Step 1 |
| Attributes and [[Attribute Control Flags\|flags]] | Step 2 |
| Deploying a Cust-layer `.cre` via a `.cdb` before deploying the entity | Step 3 |
| Wrapping an entity in a projection | Step 4 |
| A minimal list page | Step 5 |

---

## See Also

- [[Entity (Base Server)]] — full `.entity` syntax reference
- [[Attribute Control Flags]] — the flag string reference used in Step 2
- [[Build Your First Screen]] — a fuller screen built the same way
