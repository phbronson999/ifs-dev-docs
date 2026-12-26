---
title: Action
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - action definition
  - server action
  - initialcheck
  - ludependencies
  - supportwarnings
related:
  - '[[Function]]'
  - '[[Entity]]'
  - '[[Virtual]]'
  - '[[Commands and Expressions]]'
  - '[[Structure]]'
---

# Action

An ==action== is a projection construct for server-side work that can change data: creating records, posting a transaction, processing what the user entered. It can return nothing, a single value, or a `Structure` (about 30% of actions in IFS Cloud 25.1.16 core return something). Actions are the "write" side of the projection layer: client commands that do more than a normal save call an action.

By default you implement an action in the projection's [[PLSVC File|.plsvc]], as a method named after it with the triple-underscore convention: `PROCEDURE <Action_Name>___`, or a `FUNCTION` if it returns a value. The framework handles the OData `POST` wiring automatically. An action can also be implemented elsewhere with `implementation = "..."`, e.g. in a utility (see [[Utility (Base Server)]]).

> [!abstract] Syntax
> ```marble
> action <ActionName> {
>    initialcheck <none | implementation | CheckName(<param>)>;
>    ludependencies = Lu1, Lu2;
>    supportwarnings = [true];
>
>    parameter <ParamName> <Type>;
>    parameter <ParamName> <Type>;
> }
>
> -- Action that returns a value (Number, Text, Structure(<Name>), ...):
> action <ActionName> <ReturnType> {
>    ...
>    parameter <ParamName> <Type>;
> }
>
> -- Inline action on an entity (scoped to that entity):
> entity <EntityName> {
>    action <ActionName> {
>       ludependencies = OtherLu;
>    }
> }
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `action` | Yes | Declares the action. Name is PascalCase. |
| `initialcheck` | No | The access check run before the action. Declared on most actions in core: `none` (no check), `implementation` (a check you write yourself in the `.plsvc`), or a named check with parameters, e.g. `UserAllowedSite(Contract)`, `UserAllowedCompany(Company)`, `BatchBalanceNodeInitialCheck(BalanceId, NodeId)`. Functions can declare it too. |
| `ludependencies` | No | Comma-separated list of LUs whose client cache should be invalidated after this action completes. The client will re-fetch data for these LUs. See [[LU Dependencies]]. |
| `supportwarnings` | No | `[true]` adds an `info$_ OUT VARCHAR2` parameter to the action's `.plsvc` method, which the action uses to return info and warning messages to the client. See [[#Returning Info and Warning Messages]]. |
| `parameter` | No | A named input parameter. Type can be `Text`, `Number`, `Boolean`, `Date`, `Timestamp`, `Enumeration(<Name>)`, `Structure(<Name>)`, or `List<...>`. |
| `<ReturnType>` | No | If the action returns a value, put the type between the name and the `{`, e.g. `action InsertBalance Number { ... }` or `action GetDetails Structure(DetailsStructure) { ... }`. |
| `implementation` | No | Where the action is implemented if not in the `.plsvc`: `"Java"` (about 200 core actions; see [[Java Implementation]]), or `"Utility"` in a fragment that belongs to a utility (see [[Utility (Base Server)]]). |

---

## Example — Standalone Actions in a Projection

> [!example] Source: `ifs-example/shpord/model/shpord/BatchBalanceHandling.projection`

```marble
---------------------------------- ACTIONS ----------------------------------

action ConnectSupplyToBalance {
   -- Security: user must have access to this site before the action runs
   initialcheck UserAllowedSite(Contract);
   parameter BalanceId Number;
   parameter Contract Text;
   parameter OrderRef1 Text;
   parameter OrderRef2 Text;
   parameter OrderRef3 Text;
   -- Enumeration as a parameter type
   parameter OrderType Enumeration(BatchBalanceOrderType);
   -- Invalidate these LUs in the client after the action completes
   ludependencies = BatchBalance, BatchBalanceNode, BatchBalanceDemandAvailable, ConnectToSupplyStructure;
   -- Adds an info$_ parameter for returning info and warning messages
   supportwarnings = [true];
}

-- Action that returns a value (the new BalanceId as a Number)
action InsertBalance Number {
   initialcheck UserAllowedSite(Contract);
   parameter PartNo Text;
   parameter Contract Text;
   ludependencies = BatchBalance;
   supportwarnings = [true];
}

action DisconnectFromBalance {
   -- Custom initialcheck using a fragment-defined security function
   initialcheck BatchBalanceNodeInitialCheck(BalanceId, NodeId);
   parameter BalanceId Number;
   parameter NodeId Number;
   supportwarnings = [true];
   ludependencies = BatchBalance, BatchBalanceNode, BatchBalanceDemandAvailable;
}
```

---

## Example — Fragment Action Called from a Dialog

> [!example] Source: `ifs-example/shpord/model/shpord/AddIndirectClockingDialog.fragment`

```marble
---------------------------------- ACTIONS ----------------------------------

action AddIndirectClocking {
   -- UserAllowedSite: standard IFS security check ensuring user has rights to 'Contract' site
   initialcheck UserAllowedSite(Contract);
   -- After this action, refresh these two LUs in the client
   ludependencies = ShopOperClockingUtil, IndirectClocking;
   parameter Company Text;
   parameter EmployeeId Text;
   parameter Contract Text;
   parameter IndirectJobId Text;
   parameter StartTime Timestamp;
   parameter FinishTime Timestamp;
   parameter WorkCenterNo Text;
   parameter TeamId Text;
   parameter CurrentEmployeeId Text;
   parameter CurrentTeamId Text;
   parameter ClockingNoteText Text;
}
```

In the `.plsvc`, this becomes:

```plsql
-- Triple underscore = private procedure generated by the framework
PROCEDURE Add_Indirect_Clocking___(
   company_             IN VARCHAR2,
   employee_id_         IN VARCHAR2,
   contract_            IN VARCHAR2,
   indirect_job_id_     IN VARCHAR2,
   start_time_          IN DATE,
   finish_time_         IN DATE,
   work_center_no_      IN VARCHAR2,
   team_id_             IN VARCHAR2,
   current_employee_id_ IN VARCHAR2,
   current_team_id_     IN VARCHAR2,
   clocking_note_text_  IN VARCHAR2 )
IS
BEGIN
   Shop_Oper_Clocking_Util_API.Add_Indirect_Clocking(
      company_, employee_id_, contract_, indirect_job_id_,
      start_time_, finish_time_, work_center_no_, team_id_,
      current_employee_id_, current_team_id_, clocking_note_text_);
END Add_Indirect_Clocking___;
```

---

## Example — Inline Action on a Virtual

```marble
virtual AdjustOperationSplitVirtual {
   ...
   -- Inline action: scoped to this virtual, called when the user confirms
   action AdjustSplitQuantities {
      supportwarnings = [true];
      ludependencies = ShopOrd, ShopOrderOperation;
   }
}
```

Called from the client command:
```marble
command Ok for AdjustOperationSplitVirtual {
   execute {
      call AdjustSplitQuantities();
      exit OK;
   }
}
```

---

## State Machine Events

The events in an entity's state machine (`Release`, `Approve`, `Cancel`, ...) are exposed as bound actions on the projection entity automatically. They aren't declared in the projection and have nothing to implement in the `.plsvc`. A client command calls one on the current record with `call Release();`, or on each selected record with `bulkcall Release();` in a `bulkexecute`. IFS core does this throughout: the `ConfigurationCombinationTable` client runs `call Approve();` with no `Approve` action in its projection, its fragments, or its `.plsvc`.

If the projection entity limits `crud`, include `StateChange` (or `Update`). With `crud = Read;` client generation fails with `State transition action 'X' is not available due to the entity 'Y' not being defined with the CRUD option 'Update' or 'StateChange'.` A read-only entity whose state users change uses `crud = Read, StateChange;`.

```marble
-- Projection:
@Override
entity ExampleOrder {
   crud = Read, StateChange;
}

-- Client:
command ReleaseCommand for ExampleOrder {
   label = "Release";
   mode = SelectedRecords;
   enabled = [Objstate = "Planned"];
   bulkexecute {
      bulkcall Release();
   }
}
```

Checked against IFS Cloud 25R1 (25.1.16).

---

## Returning Info and Warning Messages

With `supportwarnings = [true]`, the generated code passes one more parameter to the action's `.plsvc` method: `info$_ OUT VARCHAR2`, after the action's own parameters. The method has to declare it, even if it doesn't use it. Whatever the method puts in `info$_` goes back to the client with the result. Checked against IFS Cloud 25.1.16.

Core fills `info$_` in one of two ways:

- **Pass it to an entity method that returns messages**, such as `Example_Order_API.Modify__(info$_, objid_, objversion_, attr_, 'DO')`. `New__` and `Modify__` return their messages in that first parameter.
- **Add messages and collect them**: call `Client_SYS.Add_Info` or `Client_SYS.Add_Warning`, then `info$_ := Client_SYS.Get_All_Info();` (about 640 core uses).

```plsql
PROCEDURE Close_Order___ (
   key_   IN Example_Order_Key,
   info$_ OUT VARCHAR2 )
IS
   open_lines_ NUMBER;
BEGIN
   Example_Order_API.Close(open_lines_, key_.order_no);
   IF (open_lines_ > 0) THEN
      Client_SYS.Add_Warning(lu_name_, 'LINESOPEN: :P1 lines could not be closed. The other lines were closed.', open_lines_);
      info$_ := Client_SYS.Get_All_Info();
   END IF;
END Close_Order___;
```

- **The messages come back after the action has run.** A warning doesn't let the user cancel the action; core warnings describe what happened ("... The remaining Work Tasks were set to Finished.").
- **Without it, the action has no way to return messages.** Core history comments add `supportwarnings` "to get an info message".
- **Functions don't support it.** No core function sets it, and one core comment explains that an action was used instead of a function for this reason.
- **Entities use it too.** About 1,700 core entities set `supportwarnings = [true]` (about 1,640 actions do).
- **Core clients usually list the same actions and entities in `warningsenabled`** at the top of the `.client`. What that changes in the client hasn't been confirmed.

---

## Action vs. Function

| Aspect | Action | Function |
|--------|--------|----------|
| Purpose | Writes / does something | Reads / computes something |
| Return value | Optional (a value or a Structure) | Required (Text, Number, Structure, List...) |
| OData method | `POST` | `GET` (function import) |
| `initialcheck` | Declared on most actions | Supported, less common |
| `ludependencies` | Common | Also used (about 1,000 core functions) |
| PL/SQL | `PROCEDURE ___`, or `FUNCTION ___` with a return value | `FUNCTION ___` |

---

## Patterns & Tips

> [!tip] Always Declare `ludependencies` for Multi-Entity Actions
> If your action writes to more than one LU and both are displayed on screen, list all affected LUs. The client uses this list to know which data panels to refresh. Missing one causes stale data to linger on screen after the action completes.

> [!warning] Choose the `initialcheck` Deliberately
> An action can be called directly through OData by anyone with access to the projection, not just from your client command. Declare a check that matches what the action touches: a named check such as `UserAllowedSite(Contract)` for site data, `implementation` to write your own in the `.plsvc`, or `none` only when no check is needed.

---

## See Also

- [[Function]] — for read-only server-side operations that return data
- [[Commands and Expressions]] — the client `call ActionName(...)` syntax
- [[Virtual]] — inline actions on virtuals, e.g. in assistants
- [[Structure]] — structures as parameter and return types
- [[Entity]] — inline actions scoped to a specific entity
