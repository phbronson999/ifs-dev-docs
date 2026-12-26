---
title: Build a Complete Feature
publish: true
tags:
  - ifs-marble
  - ifs-marble/guide
  - ifs-marble/tutorial
aliases:
  - complete feature tutorial
  - full stack tutorial
  - end to end tutorial
related:
  - '[[Build Your First Screen]]'
  - '[[Entity (Base Server)]]'
  - '[[Component Deployment Profile File]]'
  - '[[PL-SQL Annotations]]'
---

# Build a Complete Feature

[[Build Your First Screen]] shows how the projection and client fit together, but it leans on things it doesn't create. This tutorial builds the same **Leave Request** feature from the bottom up, so every piece is real and the screen works at the end: the component dependency, the Base Server entity with its state machine, the table script, the PL/SQL, and then the projection, its `.plsvc` and the client.

> [!info] Prerequisites
> This tutorial is best followed after you've read the rest of this documentation. [[Build Your First Screen]] starts the learning path and this one ends it; in between, the notes on the client and projection layers, the [[Base Server Reference/README|Base Server Reference]] (entities, state machines, PL/SQL annotations) and the [[Deployment and Installation Reference/README|Deployment and Installation Reference]] cover the pieces this tutorial puts together. It reuses their patterns and doesn't explain them again.

> [!warning] What This Tutorial Assumes
> - Developer Studio is set up and connected to a Build Place or another test environment you can deploy to.
> - Your Cust component already exists and is registered. To set up a new one, see [[Setting Up a Cust Component]]. `EXAMPLE` stands in for your component.

> [!note] Checked against IFS Cloud 25R1
> The file formats and patterns here come from the 25R1 (25.1.16) core and a 25R1 customization workspace. Details may differ in other releases.

---

## What You'll Build

A leave request that an employee creates, submits, and a manager approves or rejects:

```marble
Open ──Submit──▶ Submitted ──Approve──▶ Approved
  │                  └──────Reject───▶ Rejected
  └──Cancel──▶ Cancelled
```

## The Files You'll Create

All paths are relative to the component folder (`example/`). Cust-layer files carry a `-Cust` suffix.

| File | Folder | Purpose |
|------|--------|---------|
| `deploy.ini` | `example/` | Declares the dependency on the PERSON component |
| `LeaveRequest-Cust.entity` | `model/example/` | Base Server entity: attributes, keys, reference, state machine |
| `LeaveRequest-Cust.storage` | `source/example/database/` | The sequence that numbers requests |
| `121026_LeaveRequest_Example.cdb` | `source/example/database/` | Creates the table and sequence; copied from the generated `.cre` |
| `LeaveRequest-Cust.plsql` | `source/example/database/` | Request numbering, date validation, the Submit guard condition, and a public `Submit_Request` procedure |
| `LeaveRequestHandling-Cust.projection` | `model/example/` | Exposes the entity, the employee reference and the `SubmitLeaveRequest` action |
| `LeaveRequestHandling-Cust.plsvc` | `source/example/database/` | Implements the `SubmitLeaveRequest` action |
| `LeaveRequest-Cust.client` | `model/example/` | Navigator entry, pages, commands, selector, list and form |

---

## Step 1: Add the Component Dependency

The employee on each request is a **`CompanyPerson`**, which belongs to the **PERSON** component. Your component calls PERSON code directly, so it needs a `STATIC` dependency on it. Add the line under `[Connections]` in `example/deploy.ini`:

```ini
[Connections]
FNDBAS=STATIC
ENTERP=STATIC
PERSON=STATIC
```

`STATIC` means PERSON must be installed, and is installed before your component. A `DYNAMIC` dependency is for optional components; see [[Dynamic Component Dependencies]]. The full file format is in [[Component Deployment Profile File]].

The `deploy.ini` line only takes effect when a Build Place build or a delivery installs the component. Until then, your development database doesn't know about the dependency, and Developer Studio warns that it can't determine it. Register it yourself by running this in the development database. It does what the `[Connections]` line does during a build or delivery:

```sql
BEGIN
   Installation_SYS.Register_Dependency('EXAMPLE', 'PERSON', 'STATIC');
END;
/
```

> [!warning] Don't Commit This Script
> Run it once in your development database and don't save it anywhere in the codebase. Builds and installations register the dependency from `deploy.ini`.

Then refresh Developer Studio's model cache so it picks up the change in the database.

> [!tip] Why `CompanyPerson`
> `CompanyPerson` keeps this example simple. Other employee-related tables have row-level security and aren't always useful for a lookup like this one.

---

## Step 2: Model the Entity

Create `LeaveRequest-Cust.entity` in Developer Studio. It holds the attributes, the reference to `CompanyPerson`, and the state machine:

```marble
entityname  LeaveRequest;
component   EXAMPLE;
layer       Cust;
description "Employee leave request";

attributes {
   key     CompanyId  TEXT(20)    KMI-L;
   key     RequestId  NUMBER      K---L;   -- set from a sequence in Step 4
   public  EmpNo      TEXT(11)    AMIUL;
   public  LeaveType  TEXT(20)    AMIUL;
   public  StartDate  DATE        AMIUL;
   public  EndDate    DATE        AMIUL;
   public  Reason     TEXT(2000)  A-IUL;
}

associations {
   reference CompanyPersonRef CompanyPerson(CompanyId, EmpNo)/NOCHECK;
}

states {
   startstate { always transitionTo Open; }
   state Open {
      on Submit [ReasonGiven] transitionTo Submitted;
      on Cancel transitionTo Cancelled;
   }
   state Submitted {
      on Approve transitionTo Approved;
      on Reject  transitionTo Rejected;
   }
   endstate Approved { }
   endstate Rejected { }
   endstate Cancelled { }
}
```

- `CompanyId` and `RequestId` together identify a request. `RequestId` isn't entered by the user; Step 4 fills it in.
- `CompanyPersonRef` makes the generated `Check_Common___` procedure check that the employee exists in that company whenever a request is saved. The keys match `CompanyPerson`'s own keys, `CompanyId` and `EmpNo`.
- `/NOCHECK` turns off the pre-delete check, so a `CompanyPerson` record can still be removed while leave requests point to it. Leave it off if that delete should be blocked instead. See [[Entity (Base Server)#Delete Behavior Suffixes|Delete Behavior Suffixes]].
- `[ReasonGiven]` is a **guard condition** on the `Submit` transition: a request can be saved without a reason, but not submitted. The framework calls a PL/SQL function named after it, `Reason_Given___`, which you implement in Step 4.
- You don't declare a state attribute. The framework adds the `ROWSTATE` column and exposes it as `Objstate` (the database value, like `Open`) and `State` (the translated display value).

See [[Entity (Base Server)]] for the full syntax, including the `states` block, and [[Attribute Control Flags]] for flag strings like `AMIUL`.

---

## Step 3: Create the Table Script

In the Cust layer, a `.cdb` script creates the entity's table. The generated `.cre` runs only when a component is installed for the first time: according to IFS, a delivery doesn't run `.cre` files for components that are already installed, and a fresh install skips `.cdb` files. So the `.cdb` is what adds the table to databases that already have the component.

First, declare the request-number sequence in `LeaveRequest-Cust.storage`:

```marble
layer Cust;

-------------------- SEQUENCE DEFINITIONS -----------------------------------
SEQUENCE LEAVE_REQUEST_SEQ IS INCREMENT BY 1 START WITH 1 NOCACHE;
```

Then create the `.cdb`. Don't write its contents by hand; copy them from the `.cre` that Developer Studio generates:

1. Save the `.entity` and `.storage` files. Developer Studio generates a set of files under **Generated Files**, including a `.cre` with the SQL for the new table, next to the `-Base.plsql`, `-Base.views` and `-Base.storage` files.
2. Right-click the **component** in Solution Explorer and choose **New → Database scripts → Database Change Script...**.
3. Name it `<MMDDYY>_<Description>_<Component>.cdb`, for example `121026_LeaveRequest_Example.cdb`. Developer Studio creates the empty `.cdb` in a new folder, with a paired `.ins` file.
4. Open the generated `.cre` and copy its SQL into the `.cdb`.

For this entity the script creates the table, its primary key, the `ROWKEY` constraint and the sequence, each block between `[IFS COMPLETE BLOCK …]` comments and ending with `/`:

```sql
--  Module : EXAMPLE
--  File   : 121026_LeaveRequest_Example.cdb

-------------------- TABLE DEFINITIONS --------------------------------------

-- [IFS COMPLETE BLOCK DECLAREEND]
DECLARE
   table_name_ VARCHAR2(30) := 'LEAVE_REQUEST_TAB';
   columns_    Database_SYS.ColumnTabType;
BEGIN
   Database_SYS.Reset_Column_Table(columns_);
   Database_SYS.Set_Table_Column(columns_, 'COMPANY_ID', 'VARCHAR2(20)',   'N');
   Database_SYS.Set_Table_Column(columns_, 'REQUEST_ID', 'NUMBER',         'N');
   Database_SYS.Set_Table_Column(columns_, 'EMP_NO',     'VARCHAR2(11)',   'N');
   Database_SYS.Set_Table_Column(columns_, 'LEAVE_TYPE', 'VARCHAR2(20)',   'N');
   Database_SYS.Set_Table_Column(columns_, 'START_DATE', 'DATE',           'N');
   Database_SYS.Set_Table_Column(columns_, 'END_DATE',   'DATE',           'N');
   Database_SYS.Set_Table_Column(columns_, 'REASON',     'VARCHAR2(2000)', 'Y');
   Database_SYS.Set_Table_Column(columns_, 'ROWVERSION', 'DATE',           'N');
   Database_SYS.Set_Table_Column(columns_, 'ROWKEY',     'VARCHAR2(50)',   'N', 'sys_guid()');
   Database_SYS.Set_Table_Column(columns_, 'ROWSTATE',   'VARCHAR2(20)',   'N');
   Database_SYS.Create_Or_Replace_Table(table_name_, columns_, '&IFSAPP_DATA', NULL, TRUE);
END;
-- [END IFS COMPLETE BLOCK]
/

-- [IFS COMPLETE BLOCK DECLAREEND]
DECLARE
   index_name_ VARCHAR2(30) := 'LEAVE_REQUEST_PK';
   table_name_ VARCHAR2(30) := 'LEAVE_REQUEST_TAB';
   columns_    Database_SYS.ColumnTabType;
BEGIN
   Database_SYS.Reset_Column_Table(columns_);
   Database_SYS.Set_Table_Column(columns_, 'COMPANY_ID');
   Database_SYS.Set_Table_Column(columns_, 'REQUEST_ID');
   Database_SYS.Create_Constraint(table_name_, index_name_, columns_, 'P', '&IFSAPP_INDEX', NULL, TRUE, TRUE);
END;
-- [END IFS COMPLETE BLOCK]
/

-- [IFS COMPLETE BLOCK DECLAREEND]
DECLARE
   index_name_ VARCHAR2(30) := 'LEAVE_REQUEST_RK';
   table_name_ VARCHAR2(30) := 'LEAVE_REQUEST_TAB';
   columns_    Database_SYS.ColumnTabType;
BEGIN
   Database_SYS.Reset_Column_Table(columns_);
   Database_SYS.Set_Table_Column(columns_, 'ROWKEY');
   Database_SYS.Create_Constraint(table_name_, index_name_, columns_, 'U', '&IFSAPP_INDEX', NULL, TRUE, TRUE);
END;
-- [END IFS COMPLETE BLOCK]
/

-------------------- SEQUENCE DEFINITIONS -----------------------------------

-- [IFS COMPLETE BLOCK DECLAREEND]
DECLARE
   sequence_name_ VARCHAR2(30) := 'LEAVE_REQUEST_SEQ';
BEGIN
   Database_SYS.Create_Sequence(sequence_name_, 'INCREMENT BY 1 START WITH 1 NOCACHE', TRUE);
END;
-- [END IFS COMPLETE BLOCK]
/
```

- The columns follow the entity's attributes in `UPPER_SNAKE` case. `ROWVERSION`, `ROWKEY` and `ROWSTATE` are framework columns every entity like this one needs; `ROWSTATE` exists because the entity has a state machine.
- The primary key and `ROWKEY` constraints are named `<TABLE>_PK` and `<TABLE>_RK`.

Deploy the `.cdb` by right-clicking the `.cdb` file itself, not with the component-level **Generate and Deploy Modified Files...** or **Generate Code and Deploy Entire Component** actions. Then generate and deploy the entity. Once both are deployed, `LEAVE_REQUEST_TAB`, the `LEAVE_REQUEST` view and the `Leave_Request_API` package exist in your schema.

---

## Step 4: Write the PL/SQL

Create `LeaveRequest-Cust.plsql`. It implements the `ReasonGiven` guard condition, numbers new requests, checks the dates whenever they change, and adds a public procedure that submits a request by its keys. The projection's action calls that procedure in Step 6.

```plsql
layer Cust;

-------------------- LU SPECIFIC IMPLEMENTATION METHODS ---------------------

-- Guard condition for the Submit transition ([ReasonGiven] in the entity)
FUNCTION Reason_Given___ (
   rec_ IN leave_request_tab%ROWTYPE ) RETURN BOOLEAN
IS
BEGIN
   IF (rec_.reason IS NULL) THEN
      Error_SYS.Record_General(lu_name_, 'NOREASON: Enter a reason before submitting the request.');
   END IF;
   RETURN TRUE;
END Reason_Given___;

@Override
PROCEDURE Insert___ (
   objid_      OUT    VARCHAR2,
   objversion_ OUT    VARCHAR2,
   newrec_     IN OUT leave_request_tab%ROWTYPE,
   attr_       IN OUT VARCHAR2 )
IS
BEGIN
   newrec_.request_id := leave_request_seq.nextval;
   super(objid_, objversion_, newrec_, attr_);
END Insert___;

@Override
PROCEDURE Check_Common___ (
   oldrec_ IN     leave_request_tab%ROWTYPE,
   newrec_ IN OUT leave_request_tab%ROWTYPE,
   indrec_ IN OUT Indicator_Rec,
   attr_   IN OUT VARCHAR2 )
IS
BEGIN
   super(oldrec_, newrec_, indrec_, attr_);
   IF (newrec_.start_date IS NOT NULL AND newrec_.end_date IS NOT NULL)
      AND (indrec_.start_date OR indrec_.end_date)
      AND (Validate_SYS.Is_Changed(oldrec_.start_date, newrec_.start_date)
        OR Validate_SYS.Is_Changed(oldrec_.end_date, newrec_.end_date)) THEN
      IF (newrec_.end_date < newrec_.start_date) THEN
         Error_SYS.Record_General(lu_name_, 'ENDBEFORESTART: The end date can''t be before the start date.');
      END IF;
   END IF;
END Check_Common___;

-------------------- LU SPECIFIC PUBLIC METHODS -----------------------------

PROCEDURE Submit_Request (
   company_id_ IN VARCHAR2,
   request_id_ IN NUMBER )
IS
   info_       VARCHAR2(2000);
   objid_      VARCHAR2(2000);
   objversion_ VARCHAR2(2000);
   attr_       VARCHAR2(32000);
BEGIN
   Get_Id_Version_By_Keys___(objid_, objversion_, company_id_, request_id_);
   Submit__(info_, objid_, objversion_, attr_, 'DO');
END Submit_Request;
```

- **Guard conditions** are `BOOLEAN` functions that take the record. The name comes from the condition in the entity: `ReasonGiven` becomes `Reason_Given___`. Developer Studio generates an empty shell for each one, and it won't compile until you implement it. This one raises an error instead of returning `FALSE`, so the user sees why the request can't be submitted; IFS core uses the same approach (`ConfigFormula`'s `SyntaxValid` condition).
- **`Insert___`** takes the next value from the sequence before the row is saved. A sequence never rolls back, so there's no point wrapping `nextval` in its own function.
- **`Check_Common___`** runs on every insert and update. The generated version already checks the `CompanyPersonRef` reference, in the same shape: only when the key values are set, were sent in this save (`indrec_`), and have changed (`Validate_SYS.Is_Changed`), it calls `Company_Person_API.Exist(newrec_.company_id, newrec_.emp_no)`. The date check follows that pattern, so it only runs when a date changes.
- **`Submit_Request`** looks up the row's `objid` and `objversion` from its keys with the generated `Get_Id_Version_By_Keys___`, then fires the generated `Submit__` event, which runs the `ReasonGiven` guard condition. Core uses the same two calls, for example in `CustomerOrder.plsql`.
- **`@Override`** replaces a generated method; `super(...)` runs the original. See [[PL-SQL Annotations]].
- The **event methods** (`Submit__`, `Approve__`, `Reject__`, `Cancel__`) and the state machine itself (`Finite_State_Machine___` and friends) are generated from the `states` block. They only change the state: anything else that should happen on a transition, like notifying someone or updating another record, you implement in the `.plsql` yourself.

Deploy the `.plsql` and `.storage` with the entity.

---

## Step 5: Expose It in a Projection

Create `LeaveRequestHandling-Cust.projection`. The entityset exposes every attribute on the entity; the `@Override` block adds `crud` and the employee reference, which isn't exposed automatically:

```marble
projection LeaveRequestHandling;
component EXAMPLE;
layer Cust;
description "Leave Requests";
category Users;

----------------------------- MAIN ENTRY POINTS -----------------------------

entityset LeaveRequestSet for LeaveRequest;

------------------------------ ENTITY DETAILS -------------------------------

@Override
entity LeaveRequest {
   crud = Read, Create, Update, Delete;

   reference CompanyPersonRef(CompanyId, EmpNo) to CompanyPerson(CompanyId, EmpNo);
}

---------------------------------- ACTIONS ----------------------------------

action SubmitLeaveRequest {
   initialcheck none;
   ludependencies = LeaveRequest;
   parameter CompanyId Text;
   parameter RequestId Number;
}
```

- `SubmitLeaveRequest` is the button's server call for Submit. Its parameters are the request's keys. Step 6 implements it.
- `ludependencies = LeaveRequest` tells the client to refresh leave request data after the action runs, so the new state shows.
- `initialcheck none` skips the framework's access check before the action runs. See [[Action]] for the other options.

Approve, Reject and Cancel have no action. The entity's **state events are available to the client automatically**, so a command can run `call Approve();` on the selected record. IFS core does this throughout, for example `call Approve();` in the `ConfigurationCombinationTable` client, with no `Approve` action in its projection.

> [!tip] Action or State Event?
> Submit goes through an action so you can see every file that's normally involved. When a button only fires one event, calling the event directly is enough, as Approve, Reject and Cancel do. An action is worth it when the button needs extra input, has to update other records, or calls several APIs. See [[Action]] and [[PLSVC File]].

---

## Step 6: Implement the Action

Create `LeaveRequestHandling-Cust.plsvc` in `source/example/database/`. It has the projection's name, and holds one procedure per action, named after the action with `___` on the end. The work is already in the `.plsql`, so the procedure just calls it:

```plsql
-----------------------------------------------------------------------------
--
--  Logical unit: LeaveRequestHandling
--  Component:    EXAMPLE
--
-----------------------------------------------------------------------------

layer Cust;

PROCEDURE Submit_Leave_Request___ (
   company_id_ IN VARCHAR2,
   request_id_ IN NUMBER )
IS
BEGIN
   Leave_Request_API.Submit_Request(company_id_, request_id_);
END Submit_Leave_Request___;
```

Without this procedure the action doesn't do anything: the projection only declares what the client can call. Saving, updating and deleting rows needs no `.plsvc` code; the framework handles those, and errors from the `.plsql` (like the date check) reach the user on their own. See [[PLSVC File]].

---

## Step 7: Build the Client

Create `LeaveRequest-Cust.client`. The sections follow the order in [[Client File Structure]]:

```marble
client LeaveRequest;
component EXAMPLE;
layer Cust;
projection LeaveRequestHandling;

----------------------------- NAVIGATOR ENTRIES -----------------------------

navigator {
   entry LeaveRequestNavEntry parent PersonNavigator.EmployeeAdministration at index 900 {
      label = "Leave Requests";
      page  List;
   }
}

-------------------------------- MAIN PAGES ---------------------------------

page List using LeaveRequestSet {
   label = "Leave Requests";
   list LeaveRequestList {
      details = "page/LeaveRequest/Form?$filter=CompanyId eq $[CompanyId] and RequestId eq $[RequestId]";
   }
}

page Form using LeaveRequestSet {
   label = "Leave Request";
   group LeaveRequestGroup;
}

--------------------------------- COMMANDS ----------------------------------

command SubmitCommand for LeaveRequest {
   label   = "Submit";
   enabled = [Objstate = "Open" and Reason != null];
   execute {
      call SubmitLeaveRequest(CompanyId, RequestId);
   }
}

command ApproveCommand for LeaveRequest {
   label   = "Approve";
   enabled = [Objstate = "Submitted"];
   execute {
      call Approve();
   }
}

command RejectCommand for LeaveRequest {
   label   = "Reject";
   enabled = [Objstate = "Submitted"];
   execute {
      call Reject();
   }
}

command CancelCommand for LeaveRequest {
   label   = "Cancel";
   enabled = [Objstate = "Open"];
   execute {
      call Cancel();
   }
}

--------------------------------- SELECTORS ---------------------------------

selector ReferenceCompanyPersonSelector for CompanyPerson {
   static EmpNo;
   static EmployeeName;
}

---------------------------------- GROUPS -----------------------------------

group LeaveRequestGroup for LeaveRequest {
   label = "";
   field CompanyId;
   field RequestId;
   lov CompanyPersonRef with ReferenceCompanyPersonSelector {
      label       = "Employee";
      description = CompanyPersonRef.EmployeeName;
      search      = EmpNo, PersonId, Fname, Lname;
      hidekey     = [true];
   }
   field LeaveType;
   field StartDate;
   field EndDate;
   field Reason {
      multiline = true;
   }
}

----------------------------------- LISTS -----------------------------------

list LeaveRequestList for LeaveRequest {
   orderby = StartDate desc;

   field CompanyId;
   field RequestId;
   lov CompanyPersonRef with ReferenceCompanyPersonSelector {
      label       = "Employee";
      description = CompanyPersonRef.EmployeeName;
      search      = EmpNo, PersonId, Fname, Lname;
      hidekey     = [true];
   }
   field LeaveType;
   field StartDate;
   field EndDate;
   field Reason;
   badge Objstate {
      label = "Status";
      emphasis StateOpen      = [Objstate = "Open"];
      emphasis StateReleased  = [Objstate = "Submitted"];
      emphasis StateCompleted = [Objstate = "Approved"];
      emphasis StateCancelled = [Objstate = "Rejected"];
      emphasis StateClosed    = [Objstate = "Cancelled"];
   }

   command SubmitCommand;
   command ApproveCommand;
   command RejectCommand;
   command CancelCommand;
}
```

- The list's `details` link opens a request on the `Form` page. `Reason` is in both the list and the form, so a request can be created and given a reason from either one.
- **Submit** calls the `SubmitLeaveRequest` action with the selected request's keys. **Approve**, **Reject** and **Cancel** call the state events directly.
- The navigator entry sits under **Employee Administration**, an existing PERSON menu (`PersonNavigator.EmployeeAdministration`).
- `EmployeeName` is a derived attribute on `CompanyPerson`, so the selector and the LOV description can show the employee's name.
- `search` lets the user find an employee in the LOV by employee number, person ID, first name or last name. `hidekey = [true]` shows only the description, the employee's name, once the record is saved, instead of the keys followed by the description.
- Each command's `enabled` expression matches the state machine: you can only submit or cancel an `Open` request, and only approve or reject a `Submitted` one. **Submit** also stays disabled until the request has a reason. These are client guards. The server checks the same rules, so the entity and its API still enforce them when something other than this screen, such as an integration, submits a request. Disabling the button guides the user before they try.

---

## Step 8: Deploy and Try It

1. Make sure the PERSON dependency is registered (Step 1) and the table exists (Step 3). Then deploy the projection, its `.plsvc` and the client.
2. Grant the `LeaveRequestHandling` projection to a permission set your user has. A user can't open a page whose projection they haven't been granted.
3. Open **Employee Administration → Leave Requests** and add a request for an employee, leaving **Reason** empty. Saving it with an end date before the start date gives the "end date can't be before the start date" error. With valid dates, it saves, gets the next request number, and starts in **Open**.
4. Select it. **Submit** is disabled while **Reason** is empty. Add a reason, save, and run **Submit**: it moves to **Submitted**, where **Approve** and **Reject** become available.

---

## What You've Covered

| Concept | Where it appeared |
|---------|------------------|
| `STATIC` component dependency in `deploy.ini` | Step 1 |
| Registering the dependency in a development database | Step 1 |
| Base Server entity: keys, reference, state machine | Step 2 |
| Sequence in `.storage` | Step 3 |
| `.cdb` table script copied from the generated `.cre` | Step 3 |
| Guard condition in PL/SQL | Steps 2 and 4 |
| `@Override` of `Insert___` and `Check_Common___` | Step 4 |
| Reference check and `/NOCHECK` | Steps 2 and 4 |
| `@Override` projection entity with a reference | Step 5 |
| Action declared in the projection, implemented in the `.plsvc` | Steps 5–6 |
| State events called directly from client commands | Steps 5 and 7 |
| Navigator entry under an existing menu | Step 7 |

---

## See Also

- [[Build Your First Screen]] — the projection and client on their own
- [[Entity (Base Server)]] — the full `.entity` syntax, including states
- [[Component Deployment Profile File]] — `deploy.ini` sections
- [[PL-SQL Annotations]] — `@Override`, `@Overtake` and `super`
