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
| `ludependencies` | No | Comma-separated list of LUs whose client cache should be invalidated after this action completes. The client will re-fetch data for these LUs. |
| `supportwarnings` | No | `[true]` enables the framework's "soft error" / warning dialog pattern. The action can issue warnings (non-fatal messages) that the user can acknowledge and continue through. |
| `parameter` | No | A named input parameter. Type can be `Text`, `Number`, `Boolean`, `Date`, `Timestamp`, `Enumeration(<Name>)`, `Structure(<Name>)`, or `List<...>`. |
| `<ReturnType>` | No | If the action returns a value, put the type between the name and the `{`, e.g. `action InsertBalance Number { ... }` or `action GetDetails Structure(DetailsStructure) { ... }`. |
| `implementation` | No | Where the action is implemented if not in the `.plsvc`: `"Java"` (about 200 core actions), or `"Utility"` in a fragment that belongs to a utility (see [[Utility (Base Server)]]). |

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
   -- Allow the action to return warnings the user can accept or cancel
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

> [!tip] Use `supportwarnings = [true]` for "Soft Stop" Scenarios
> When an action might encounter a questionable but non-fatal condition (e.g., "Qty exceeds stock — are you sure?"), use `supportwarnings = [true]`. The PL/SQL can then call `Client_SYS.Add_Warning` and the framework shows a dialog the user can proceed through.

> [!warning] Choose the `initialcheck` Deliberately
> An action can be called directly through OData by anyone with access to the projection, not just from your client command. Declare a check that matches what the action touches: a named check such as `UserAllowedSite(Contract)` for site data, `implementation` to write your own in the `.plsvc`, or `none` only when no check is needed.

---

## See Also

- [[Function]] — for read-only server-side operations that return data
- [[Commands and Expressions]] — the client `call ActionName(...)` syntax
- [[Virtual]] — inline actions on virtuals, e.g. in assistants
- [[Structure]] — structures as parameter and return types
- [[Entity]] — inline actions scoped to a specific entity
