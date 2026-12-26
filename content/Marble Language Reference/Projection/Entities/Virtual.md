---
title: Virtual
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - virtual entity
  - virtual construct
  - assistant virtual
related:
  - '[[Entity]]'
  - '[[Entityset]]'
  - '[[Structure]]'
  - '[[Action]]'
  - '[[Function]]'
  - '[[Assistant]]'
---

# Virtual

A ==virtual== is a projection construct that behaves like an [[Entity]] but isn't backed by a base server entity (LU). It holds working data for a user interaction, and is the standard way to model the data for [[Assistant|assistants]].

The framework generates a table for each virtual, named `<PROJECTION>_<VIRTUAL>_VRT` (e.g. `EXAMPLE_HANDLING_LINE_VIRTUAL_VRT`), along with the code that saves rows there automatically. Moving the data into your business tables is up to you, e.g. by overriding the generated CRUD methods in the `.plsvc` or calling an action.

In [[PLSVC File|.plsvc]] code, write the table name as `${PROJECTION}_LINE_VIRTUAL_VRT`. `${PROJECTION}` resolves to the projection the code is built into, so the same code works in a fragment that's included in several projections.

Virtuals can be ==nested==: a parent virtual can have an `array` of child virtual rows. This models the parent/detail pattern inside assistants, e.g. a header with a list of lines to distribute quantities across.

> [!abstract] Syntax
> ```marble
> entityset <SetName> for <VirtualName>;
>
> virtual <VirtualName> {
>    crud = Read, Update;
>    ludependencies = LuName1, LuName2;
>
>    attribute <AttrName> <Type> {
>       label = "...";
>       editable = [<expression>];
>       validate [<expression>] message "<error message>";
>    }
>    action <ActionName> { ... }
>    function <FunctionName> <ReturnType> { ... }
>    reference <RefName>(<keys>) to <Entity>(<keys>);
>    array <ChildArrayName>() to <ChildVirtual>();
> }
>
> virtual <ChildVirtualName> {
>    crud = Read, Update;
>    attribute <AttrName> <Type> { ... }
> }
> ```

---

## Keys

Virtual rows don't have business keys. The framework gives every virtual row built-in keys instead:

| Key | Description |
|-----|-------------|
| `Objkey` | Uniquely identifies the row. |
| `ParentObjkey` | On a child row, the `Objkey` of its parent row. |

These keys connect parent and child virtuals. An `array` with empty parentheses, `array LinesArray() to LineVirtual();`, means "use the built-in keys": the child rows are the ones whose `ParentObjkey` is the parent's `Objkey`. In `.plsvc` code they appear as `objkey` and `parent_objkey`.

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `virtual` | Yes | Declares the virtual. |
| `crud` | No | Which operations are allowed. Omit to allow all. `Read, Update` is common for child lines that can be edited but not created or deleted. |
| `ludependencies` | No | LUs whose data should be refreshed after a save through this virtual. Same as on [[Entity]]. |
| `attribute` | No | Data fields. Same sub-keywords as entity attributes, plus `validate`. |
| `validate` | No | `validate [<condition>] message "<msg>"`. Checked when the value is updated. If the condition fails, the message is shown and the row won't be saved until the value is fixed. |
| `action` | No | A server operation scoped to the virtual that can change data, e.g. to process what the user entered. See [[Action]]. |
| `function` | No | A server call scoped to the virtual that returns a value without changing data. See [[Function]]. |
| `reference` | No | A link to another entity, e.g. for an LOV. Same as [[Entity]] references. See [[References and Arrays]]. |
| `array` | No | A parent/child relationship: the parentheses say which keys connect this virtual's rows to the child rows. For virtuals, empty parentheses use the built-in keys (see [[#Keys]]). An array doesn't show anything in the client by itself; a client list has to use it. See [[References and Arrays]]. |

---

## Example — Parent and Child Virtuals for an Assistant

The parent virtual holds the header data, and the child virtual holds one row per line. The child rows are reached through the parent's `array`, so the child doesn't strictly need an entityset; this core example doesn't declare one. Larger assistants often declare one for each child virtual anyway.

```marble
-- The entityset exposes the parent virtual to the client
entityset AdjustOperationSplitSet for AdjustOperationSplitVirtual;

-- Parent virtual: header-level data
virtual AdjustOperationSplitVirtual {
   ludependencies = AdjustOpInSplitVirtual;

   attribute OrderNo Text {
      editable = [false];
   }
   attribute ReleaseNo Text {
      editable = [false];
   }
   attribute SequenceNo Text {
      editable = [false];
   }
   attribute TotalQty Number {
      label = "Total Qty to Adjust";
      editable = [false];
   }
   attribute RemainingQty Number {
      label = "Remaining Qty to Adjust";
      editable = [false];
   }
   attribute UnitMeas Text;

   -- Server operation that processes the distributed quantities
   action AdjustSplitQuantities {
      -- Adds an info$_ parameter for returning messages (see Action)
      supportwarnings = [true];
      ludependencies = ShopOrd, ShopOrderOperation;
   }

   -- Child rows: empty parentheses use the built-in Objkey / ParentObjkey
   array AdjustSplitOpArray() to AdjustOpInSplitVirtual();
}

-- Child virtual: one row per operation line
virtual AdjustOpInSplitVirtual {
   crud = Read, Update;                   -- lines can be edited, not created or deleted

   attribute Contract Text {
      label = "Site";
      editable = [false];
   }
   attribute OperationNo Number {
      label = "Operation No";
      editable = [false];
   }
   attribute QtyToDistribute Number {
      label = "New Qty to Report";
      editable = [true];
      validate [QtyToDistribute >= 0] message "Negative values are not allowed";
   }
   attribute QtyScrapped Number {
      label = "Scrapped Qty";
      editable = [false];
   }
   attribute OperStatusCode Enumeration(OperStatusCode) {
      label = "Status";
      editable = [false];
   }
   attribute WorkCenterNo Text {
      label = "Work Center";
      editable = [false];
   }

   reference WorkCenterNoRef(Contract, WorkCenterNo) to WorkCenter(Contract, WorkCenterNo) {
      label = "Work Center";
   }
}
```

---

## Example — Virtual for a Scheduled Task Assistant

```marble
entityset TaskVirtuals for TaskVirtual;

virtual TaskVirtual {
   -- Holds scheduling parameters and execution state
   attribute ScheduleMethodId Number;
   attribute ScheduleName Text {
      label = "Task Name";
   }
   attribute TaskOption Text;
   attribute Site Text;
   attribute Result Text {
      editable = [false];
   }
   -- Params is a structure returned by GetParameters() function
   attribute Params Structure(ScheduleTaskParameters);
}
```

---

## Patterns & Tips

> [!tip] Child Virtual or Structure?
> Use a child `virtual` when an assistant needs a list of editable rows, like quantity distribution lines. Use a [[Structure]] to pass a fixed set of values to or from an action or function.

> [!tip] Set `crud` on Child Virtuals
> Without `crud`, a child virtual allows every operation, including Delete. Child lines usually shouldn't be created or deleted by the user, so set `crud = Read, Update` explicitly.

> [!warning] Saved to the Virtual's Table, Not Your Business Tables
> Rows entered in a virtual are saved automatically, but only to its generated `_VRT` table. To create or change real business records, write that logic yourself: override `CRUD_Create___` / `CRUD_Update___` / `CRUD_Delete___` (or `CRUD_Default___` for defaults) in the `.plsvc`, or call an `action`, e.g. when the user finishes the assistant.

> [!note] `validate` Blocks the Save
> `validate [condition] message "..."` is checked when the value is updated. Unlike `editable`, it doesn't stop the user from entering a value, but if the condition fails, the message is shown and the row can't be saved until it's fixed.

---

## See Also

- [[Entity]] — for database-backed, persistent data constructs
- [[Structure]] — for fixed sets of values passed to actions and functions
- [[Entityset]] — exposes the parent virtual to the client
- [[Action]] — server operations that change data
- [[Function]] — server calls that return values
- [[Assistant]] — the client construct that usually uses a virtual
- [[References and Arrays]] — `reference` and `array` in detail
