---
title: Build Your First Screen
publish: true
tags:
  - ifs-marble
  - ifs-marble/guide
  - ifs-marble/tutorial
aliases:
  - first screen tutorial
  - Marble tutorial
  - getting started tutorial
  - hello world
related:
  - '[[Thinking in Marble]]'
  - '[[Glossary]]'
  - '[[Client File Structure]]'
  - '[[Projection File Structure]]'
  - '[[Fragment]]'
  - '[[Build a Complete Feature]]'
---

# Build Your First Screen

This tutorial walks through the files behind a typical IFS Cloud screen. By the end you will have written a projection file and a client file for a list page with a detail form, a LOV dropdown, a badge, and a command button. It shows how those pieces fit together; on their own, these files don't produce a working screen.

> [!info] Prerequisites
> Read [[Thinking in Marble]] first. This tutorial assumes you understand the four-layer stack and the three rules. If a term is unfamiliar, check the [[Glossary]].

> [!warning] What has to exist first
> These files only build and run on top of things this tutorial doesn't create:
> - **A real component.** `EXAMPLE` is a placeholder.
> - **A deployed `LeaveRequest` Base Server entity** with the attributes, keys and state machine used here.
> - **The referenced entity.** `Employee` is a placeholder; there's no `Employee` entity in IFS core. Point the reference and the selector at an entity that exists.
> - **A `.plsvc` implementation** of the `SubmitLeaveRequest` action.
>
> [[Build a Complete Feature]] builds the same feature with all of these in place.

---

## What You'll Build

A **Leave Request** tracker — a screen where employees can view and submit leave requests, and managers can see all requests in a list.

```marble
┌─────────────────────────────────────────────────────────┐
│  Leave Requests                              [+ New]     │
│─────────────────────────────────────────────────────────│
│  Request ID  │ Employee  │ Type    │ Start    │ Status   │
│  LR-00001    │ Smith, J  │ Vacation│ 2024-06-01│ ● Open  │
│  LR-00002    │ Jones, A  │ Sick    │ 2024-06-03│ ● Open  │
│  LR-00003    │ Davis, M  │ Vacation│ 2024-05-20│ ✓ Closed│
└─────────────────────────────────────────────────────────┘

Clicking a row opens the detail form:

┌─────────────────────────────────────────────────────────┐
│  Leave Request: LR-00001                  ● Open        │
│─────────────────────────────────────────────────────────│
│  Request ID   LR-00001    Company    10               │
│  Employee     [Smith, John          ▼]  John Smith      │
│  Leave Type   Vacation                                  │
│  Start Date   2024-06-01                               │
│  End Date     2024-06-10                               │
│  Reason       ________________________________          │
│               [Submit Request]                          │
└─────────────────────────────────────────────────────────┘
```

You will build this in ten steps. Each step shows exactly what to add and why.

---

## The Files You'll Create

| File | Type | Purpose |
|------|------|---------|
| `LeaveRequestHandling-Cust.projection` | Projection | Data contract: entity, entityset, reference, action |
| `LeaveRequest-Cust.client` | Client | UI: employee selector, list page, form page, navigator entry, command |

Cust-layer files carry a `-Cust` suffix; the name inside the file leaves it off. The employee LOV's selector goes straight in the client file. IFS core often packages selectors in [[Fragment|fragments]] so many screens can share them, but for one screen a separate fragment is just an extra file.

---

## Step 1: Create the Projection File

Every screen starts with the projection. Create `LeaveRequestHandling-Cust.projection`.

The file opens with three header lines:

```marble
projection LeaveRequestHandling;  -- the file name without -Cust; client files refer to it
component EXAMPLE;                -- the IFS component this belongs to
layer Cust;                       -- Cust = customization layer (your code)
```

> [!note] `layer Cust`
> Using `layer Cust` marks this as your customization code. IFS upgrades won't overwrite it. `layer Core` is reserved for IFS-supplied base code — never use it for your own files.

---

## Step 2: Define the Entity

The `LeaveRequest` Base Server entity already defines the data. Its attributes and keys (`RequestId`, `Company`, `EmployeeId`, `LeaveType`, `StartDate`, `EndDate`, `Reason`, `Objstate`) are exposed once Step 3 adds an entityset, so the projection doesn't redeclare them. Add an `@Override` block, in the `ENTITY DETAILS` section, only for what you need to add or change:

```marble
------------------------------ ENTITY DETAILS -------------------------------

@Override
entity LeaveRequest {
   crud = Read, Create, Update, Delete;

   attribute EmployeeId Text {
      label = "Employee";
   }

   reference EmployeeRef(Company, EmployeeId) to Employee(Company, EmployeeId);
}
```

**What each part does:**

- `@Override entity LeaveRequest` — builds on the Base Server entity instead of defining a new one
- `crud = Read, Create, Update, Delete` — enables all four operations on the list and form
- `attribute EmployeeId` — changes one attribute for this projection (here, its label). The name and type match the Base Server attribute.
- `reference EmployeeRef(...)` — references on the Base Server entity aren't exposed automatically, so the employee LOV needs this one declared here

> [!tip] Types at a Glance
> `Text` = VARCHAR, `Number` = numeric, `Date` = date only, `Timestamp` = date+time, `Boolean` = yes/no, `LongText` = multi-line text (CLOB equivalent).

---

## Step 3: Expose the Entity with an Entityset

The entityset makes the entity queryable by a client page. Add it in the `MAIN ENTRY POINTS` section, above the `ENTITY DETAILS` section that holds the `@Override` entity:

```marble
----------------------------- MAIN ENTRY POINTS -----------------------------

entityset LeaveRequestSet for LeaveRequest;
```

One line. Every page that wants to show `LeaveRequest` data will declare `using LeaveRequestSet`.

> [!note] Entityset vs Entity
> The entity is the *blueprint*. The entityset is the *public endpoint*. A page binds to the entityset; the entityset resolves to the entity. You can have multiple entitysets for one entity with different filters or ordering — but one is enough to start.

---

## Step 4: Declare the Action

Add the action that submits a request. When the user clicks "Submit Request," this is what runs on the server. It goes in the `ACTIONS` section, after `ENTITY DETAILS`:

```marble
---------------------------------- ACTIONS ----------------------------------

action SubmitLeaveRequest {
   initialcheck none;
   parameter RequestId  Text;
   parameter Company    Text;
}
```

- `initialcheck none` — skips the framework's default pre-save check (appropriate for workflow actions)
- `parameter` lines — the data the client must pass when calling this action

> [!tip] You Don't Write the PL/SQL Here
> The `action` declaration is the contract. The PL/SQL implementation goes in the `.plsvc` file (same name as the projection). Writing that file is outside this tutorial's scope — here you're defining what the client can call.
>
> Until the `.plsvc` has a `Submit_Leave_Request___` procedure that calls the entity's PL/SQL, the action doesn't do anything. [[Build a Complete Feature#Step 6: Implement the Action|Build a Complete Feature, Step 6]] shows that file.

---

## Step 5: Create the Client File

Create `LeaveRequest-Cust.client`. The header names the client and the projection it consumes:

```marble
client LeaveRequest;
component EXAMPLE;
layer Cust;
projection LeaveRequestHandling;
```

> [!note] Client and Projection Names
> The `projection` line must name an existing projection. The client's own name doesn't have to match it: IFS core pairs `client AddCompanySites;` with `projection AddCompanySitesHandling;`, for example.

---

## Step 6: Add the Employee Selector

The employee LOV needs a selector: the dropdown that lists employees to pick from. Add it to the client file in the `SELECTORS` section:

```marble
--------------------------------- SELECTORS ---------------------------------

selector ReferenceEmployeeSelector for Employee {
   static EmployeeId;          -- the "code" column shown in the LOV field
   static Name;                -- the description shown next to the code
}
```

`for Employee` names the entity the `EmployeeRef` reference points to. The projection's reference is all the data side needs; no extra entityset or query is required.

> [!note] Naming Convention
> The selector is named `ReferenceEmployeeSelector` — the `Reference` prefix is the IFS convention for LOV selectors. This name is what the client uses in `lov EmployeeRef with ReferenceEmployeeSelector`.

---

## Step 7: Declare the Command

The command wires a client button to the server action. Declare it now, next to the selector, so it's ready when the list uses it in Step 8. It goes in the `COMMANDS` section, after `MAIN PAGES` and just above `SELECTORS`:

```marble
--------------------------------- COMMANDS ----------------------------------

command SubmitRequestCommand for LeaveRequest {
   label   = "Submit Request";
   mode    = SelectedRecords;
   enabled = [Objstate = "Open"];   -- only enabled on Open requests

   bulkexecute {
      call SubmitLeaveRequest(RequestId, Company);
   }
}
```

- `mode = SelectedRecords` — the command appears when one or more rows are selected
- `enabled = [Objstate = "Open"]` — grays out the button for already-submitted requests
- `bulkexecute` — runs once per selected row; calls the action declared in the projection

> [!note] `bulkexecute` vs `execute`
> Use `bulkexecute` + `bulknavigate`/`call` when the command operates on multiple selected rows. Use `execute` when the command operates on a single record (e.g., from a form page). For commands triggered from a list, `bulkexecute` is almost always correct.

---

## Step 8: Build the List Page

Add the page and its list to the client file. The page goes in `MAIN PAGES` and the list in `LISTS`, further down:

```marble
-------------------------------- MAIN PAGES ---------------------------------

page List using LeaveRequestSet {
   label = "Leave Requests";
   startupmode = search;         -- wait for user to search before loading data
   list LeaveRequestList;
}

----------------------------------- LISTS -----------------------------------

list LeaveRequestList for LeaveRequest {
   orderby = StartDate desc;        -- newest requests first
   editmode = SingleCellEdit;
   multiselect = [true];

   fieldranking RequestId, EmployeeId, LeaveType, StartDate, Objstate;

   field RequestId {
      size = Small;
   }
   field StartDate {
      size = Small;
   }
   field EndDate {
      size = Small;
   }

   -- LOV column: shows EmployeeId code + name description
   lov EmployeeRef with ReferenceEmployeeSelector {
      label = "Employee";
      size  = Medium;
      description = EmployeeRef.Name;
   }

   field LeaveType {
      size = Medium;
   }

   -- Badge: status chip colored by Objstate value
   badge Objstate {
      label = "Status";
      emphasis StateOpen      = [Objstate = "Open"];
      emphasis StateReleased  = [Objstate = "Submitted"];
      emphasis StateCompleted = [Objstate = "Approved"];
      emphasis StateClosed    = [Objstate = "Closed"];
      emphasis StateCancelled = [Objstate = "Rejected"];
   }

   -- Command from Step 7: appears as an action button on selected rows
   command SubmitRequestCommand;
}
```

> [!tip] `startupmode = search`
> `startupmode` is optional. With `startupmode = search`, the page opens with an empty grid and a search bar, and data loads only after the user applies a filter. It's a choice for pages where users usually look for specific records.

---

## Step 9: Build the Detail Form

Add the form page and its group. This is what the user sees after clicking a row. The page joins the list page in `MAIN PAGES`; the group goes in `GROUPS`:

```marble
-------------------------------- MAIN PAGES ---------------------------------

-- The form page: shows the group for one selected record
page Form using LeaveRequestSet {
   label = "Leave Request";
   group LeaveRequestGroup;
}

---------------------------------- GROUPS -----------------------------------

group LeaveRequestGroup for LeaveRequest {
   label = "";    -- no panel header; the page title serves as context

   field RequestId {
      size = Small;
      editable = [false];
   }
   field Company {
      size = Small;
      editable = [false];
   }

   lov EmployeeRef with ReferenceEmployeeSelector {
      label       = "Employee";
      size        = Medium;
      description = EmployeeRef.Name;
      editable    = [Objstate = "Open"];   -- lock after submission
   }

   field LeaveType {
      size     = Medium;
      editable = [Objstate = "Open"];
   }
   field StartDate {
      size     = Small;
      editable = [Objstate = "Open"];
   }
   field EndDate {
      size     = Small;
      editable = [Objstate = "Open"];
   }
   field Reason {
      size      = FullWidth;
      multiline = true;
      editable  = [Objstate = "Open"];
   }
}
```

> [!tip] `editable = [Objstate = "Open"]`
> This pattern — locking all fields once a request is no longer Open — is the standard IFS form approach. The user can only edit fields while the record is in its initial state. After submission, the form becomes read-only automatically.

---

## Step 10: Add the Navigator Entry

Without a navigator entry, the page can only be reached by URL. Add this to register it in the IFS application menu. `NAVIGATOR ENTRIES` is the first section, right after the header:

```marble
----------------------------- NAVIGATOR ENTRIES -----------------------------

navigator {
   entry LeaveRequestNavEntry parent HrNavigator.LeaveManagementEntry at index 500 {
      label = "Leave Requests";
      page  List;
   }
}
```

- `parent HrNavigator.LeaveManagementEntry` — places this under an existing menu group
- `at index 500` — controls its sort position within that group (higher index = lower in menu)
- `page List` — the page to open when the user clicks the menu entry

> [!note] Parent Navigator Groups
> `HrNavigator.LeaveManagementEntry` is a fictional parent used for this tutorial. In a real project, find the correct parent by looking at neighboring features in the same module. The `Navigator.md` reference covers the full syntax.

---

## The Complete Files

Here are the two final files as they stand after all ten steps, with each part in the section Developer Studio uses for it (see [[Client File Structure]] and [[Projection File Structure]]).

### `LeaveRequestHandling-Cust.projection`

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

   attribute EmployeeId Text {
      label = "Employee";
   }

   reference EmployeeRef(Company, EmployeeId) to Employee(Company, EmployeeId);
}

---------------------------------- ACTIONS ----------------------------------

action SubmitLeaveRequest {
   initialcheck none;
   parameter RequestId  Text;
   parameter Company    Text;
}
```

### `LeaveRequest-Cust.client`

```marble
client LeaveRequest;
component EXAMPLE;
layer Cust;
projection LeaveRequestHandling;

----------------------------- NAVIGATOR ENTRIES -----------------------------

navigator {
   entry LeaveRequestNavEntry parent HrNavigator.LeaveManagementEntry at index 500 {
      label = "Leave Requests";
      page  List;
   }
}

-------------------------------- MAIN PAGES ---------------------------------

page List using LeaveRequestSet {
   label = "Leave Requests";
   startupmode = search;
   list LeaveRequestList;
}

page Form using LeaveRequestSet {
   label = "Leave Request";
   group LeaveRequestGroup;
}

--------------------------------- COMMANDS ----------------------------------

command SubmitRequestCommand for LeaveRequest {
   label   = "Submit Request";
   mode    = SelectedRecords;
   enabled = [Objstate = "Open"];
   bulkexecute {
      call SubmitLeaveRequest(RequestId, Company);
   }
}

--------------------------------- SELECTORS ---------------------------------

selector ReferenceEmployeeSelector for Employee {
   static EmployeeId;
   static Name;
}

---------------------------------- GROUPS -----------------------------------

group LeaveRequestGroup for LeaveRequest {
   label = "";
   field RequestId {
      size = Small;
      editable = [false];
   }
   field Company {
      size = Small;
      editable = [false];
   }
   lov EmployeeRef with ReferenceEmployeeSelector {
      label       = "Employee";
      size        = Medium;
      description = EmployeeRef.Name;
      editable    = [Objstate = "Open"];
   }
   field LeaveType {
      size = Medium;
      editable = [Objstate = "Open"];
   }
   field StartDate {
      size = Small;
      editable = [Objstate = "Open"];
   }
   field EndDate {
      size = Small;
      editable = [Objstate = "Open"];
   }
   field Reason {
      size = FullWidth;
      multiline = true;
      editable = [Objstate = "Open"];
   }
}

----------------------------------- LISTS -----------------------------------

list LeaveRequestList for LeaveRequest {
   orderby = StartDate desc;
   editmode = SingleCellEdit;
   multiselect = [true];
   fieldranking RequestId, EmployeeId, LeaveType, StartDate, Objstate;

   field RequestId {
      size = Small;
   }
   field StartDate {
      size = Small;
   }
   field EndDate {
      size = Small;
   }
   lov EmployeeRef with ReferenceEmployeeSelector {
      label = "Employee";
      size  = Medium;
      description = EmployeeRef.Name;
   }
   field LeaveType {
      size = Medium;
   }
   badge Objstate {
      label = "Status";
      emphasis StateOpen      = [Objstate = "Open"];
      emphasis StateReleased  = [Objstate = "Submitted"];
      emphasis StateCompleted = [Objstate = "Approved"];
      emphasis StateClosed    = [Objstate = "Closed"];
      emphasis StateCancelled = [Objstate = "Rejected"];
   }
   command SubmitRequestCommand;
}
```

---

## What You've Covered

| Concept | Where it appeared |
|---------|------------------|
| Projection file structure | Step 1 |
| `@Override` entity: `crud`, attribute change, reference | Step 2 |
| Entityset | Step 3 |
| Action declaration | Step 4 |
| Client file header | Step 5 |
| LOV selector | Step 6 |
| `command` with `bulkexecute` and `call` | Step 7 |
| List with `orderby`, `editmode`, `fieldranking` | Step 8 |
| `lov` with `description` | Step 8, Step 9 |
| `badge` with `emphasis` | Step 8 |
| Group with conditional `editable` | Step 9 |
| Navigator entry | Step 10 |

---

## What's Not Covered Here

This tutorial builds the most common screen pattern. These topics go deeper:

| Topic | Reference |
|-------|-----------|
| Validate commands (onChange recalculation) | [[Fields and LOV]] |
| Dialog for data entry | [[Dialog]] + [[Structure]] |
| Multi-step assistant wizard | [[Assistant]] + [[Virtual]] |
| Master-detail with nested lists | [[List]] → Bind section |
| Charts and calendar views | [[Charts]], [[Data Views]] |
| Search context (advanced filtering) | [[Selector and Search Context]] |
| State machine and Objstate transitions | [[Entity]] → Objstate section |
| Layer override on existing screens | [[Projection File Structure]] → Override section |

---

## Common First-Screen Errors

> [!warning] Build fails with an unknown selector
> The name after `with` in `lov EmployeeRef with ReferenceEmployeeSelector` must match a `selector` declared in the client, or in a fragment the client includes.

> [!warning] Command is always grayed out
> The `enabled = [Objstate = "Open"]` expression evaluates against the selected record. If you're testing with a record that's already in "Submitted" state, the button is correctly disabled. Try with an "Open" record.
