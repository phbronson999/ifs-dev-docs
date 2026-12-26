---
title: References and Arrays
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - reference declaration
  - array declaration
  - LOV reference
  - child array
  - FK reference
related:
  - '[[Entity]]'
  - '[[Query]]'
  - '[[Virtual]]'
  - '[[Fields and LOV]]'
  - '[[List]]'
---

# References and Arrays

Two constructs link projection entities together:

- A ==reference== declares a foreign-key relationship to another entity. In the UI, references power LOV (List of Values) lookups — the dropdown selectors that let users pick a valid value with a description.
- An ==array== declares a one-to-many child relationship: which keys connect a parent row to its child rows. An array doesn't show anything in the client by itself; a client list or other construct has to use it.

Both are declared inside entity, query, virtual, or structure blocks.

A projection entity exposes its entity's attributes automatically, but not its references. Every reference the projection uses has to be declared in it, including references that already exist on the base server entity. In a Cust layer, that means an `@Override entity` with a `reference` line.

---

## Reference

> [!abstract] Syntax
> ```marble
> reference <RefName>(<LocalKey1>, <LocalKey2>) to <TargetEntity>(<TargetKey1>, <TargetKey2>) {
>    label = "<LOV label>";
>    where = "<SQL filter on the target>";
> }
> ```

The `RefName` is the name the client uses, e.g. to bind a `lov` field (`lov <RefName> with Reference<TargetEntity>Selector`) or to read a value from the target (`field <RefName>.<Attribute>`).

### Reference Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `reference` | Yes | Declares the FK relationship. |
| `<RefName>` | Yes | Logical name. By convention: `<AttrName>Ref`. E.g., `ContractRef`, `InventoryPartRef`. |
| `(<LocalKey...>)` | Yes | The attribute(s) in the **current** entity that form the FK. |
| `to <Entity>(<TargetKey...>)` | Yes | The target entity and its key attributes. |
| `label` | No | Label override for the LOV column header. |
| `where` | No | Additional SQL filter restricting which target rows appear in the LOV. Uses column names (snake_case). |

---

### Example — References in a Query

> [!example] Source: `ifs-example/shpord/model/shpord/ActualCostDetailsHandling.projection`

```marble
query ShopOrderCostUtil {
   ...
   -- Single-key reference: enables LOV on PartNo
   -- Local key: (Contract, PartNo) → Target: InventoryPartLov2(Contract, PartNo)
   reference InventoryPartRef(Contract, PartNo) to InventoryPartLov2(Contract, PartNo);

   -- Reference with a label override:
   reference SequenceNoRef(OrderNo, ReleaseNo, SequenceNo) to ShopOrd(OrderNo, ReleaseNo, SequenceNo) {
      label = "Sequence No";
   }

   -- Multi-key reference with label:
   reference ConfigurationIdRef(Contract, PartNo, ConfigurationId) to InventoryPartConfig(Contract, PartNo, ConfigurationId) {
      label = "Configuration ID";
   }
}
```

In the client, this reference is used as:
```marble
lov InventoryPartRef with ReferenceInventoryPartLov2Selector {
   label = "Part";
   size = Large;
   description = InventoryPartRef.Description;   -- pulls description from the target entity
}
```

---

### Example — Reference with `where` Filter

```marble
@Override
entity InspectionRecord {
   -- Reference filtered to only certain action types
   @DynamicComponentDependency MFGSTD
   reference MaterialHistRef(MaterialHistoryId) to MaterialHistory(MaterialHistoryId) {
      where = "material_history_action IN ('SCRAPPRODWIP','RECMFGPROD')";
   }
}
```

---

### Example — Reference in a Structure (Dialog LOV)

> [!example] Source: `ifs-example/shpord/model/shpord/AddIndirectClockingDialog.fragment`

```marble
structure AddIndirectClockingStructure {
   attribute Contract Text {
      maxlength = 5;
   }
   attribute IndirectJobId Text {
      maxlength = 10;
   }
   attribute EmployeeId Text {
      maxlength = 11;
   }

   -- References in a structure enable LOV fields in the dialog group
   reference ContractRef(Contract) to UserAllowedSiteLov(Contract) {
      label = "Site";
   }
   -- Multi-key reference: IndirectJob is scoped to the selected Contract
   reference IndirectJobIdRef(Contract, IndirectJobId) to ActiveIndirectJob(Contract, IndirectJobId) {
      label = "Indirect Job";
   }
   -- Three-key reference:
   reference EmployeeIdRef(Contract, Company, EmployeeId) to ShopFloorEmployeeLov(Contract, Company, EmployeeId) {
      label = "Employee";
   }
}
```

---

## Array

> [!abstract] Syntax
> ```marble
> array <ArrayName>(<ParentKey>) to <ChildEntity>(<ChildFK>);
>
> -- With a scoping where clause (less common):
> array <ArrayName>(<ParentKey>) to <ChildEntity>(<ChildFK>) {
>    where = "<SQL filter>";
> }
> ```

Arrays declare a one-to-many relationship. The parent entity owns the array, and the keys in the parentheses say how a child row maps back to its parent. The client uses an array through a `list` (or other construct) that names it, e.g. `list ChildList(ArrayName)`.

### Array Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `array` | Yes | Declares the relationship. |
| `<ArrayName>` | Yes | Logical name. Used in the client as the second argument to a `list`: `list ChildList(ArrayName)`. |
| `(<ParentKey>)` | Yes | The parent attribute(s) that scope the child. |
| `to <ChildEntity>(<ChildFK>)` | Yes | The child entity and its FK attribute(s) pointing back to the parent. |

---

### Example — Arrays for a Complex Traceback Structure

```marble
@Override
entity InspectionRecord {
   -- For each inspection record, the production records it came from
   -- Parent key: SourceLotId -> child key: LotId in ProductionRecord
   array ProductionArray(SourceLotId) to ProductionRecord(LotId);
}

@Override
entity ProductionRecord {
   -- Nested arrays: a production record has its own inputs
   reference MachineRef(MachineId) to Machine(MachineId);
   array MaterialInputArray(LotId) to MaterialInput(LotId);
}
```

A client list that names the array shows the child rows, here nested under the selected parent row:
```marble
page InspectionOverview using InspectionRecordSet {
   list InspectionList;
   list ProductionList(ProductionArray) bind InspectionList {
      display = Nested;
   }
}
```

---

### Example — Array on a Virtual (Child Rows in an Assistant)

> [!example] Source: `ifs-example/shpord/model/shpord/AdjustSoOperationSplitDialogHandling.projection`

```marble
virtual AdjustOperationSplitVirtual {
   ...
   -- Parent virtual has an array of child virtual rows.
   -- Empty parentheses () mean the built-in virtual keys are used:
   -- the child's ParentObjkey matches the parent's Objkey.
   array AdjustSplitOpArray() to AdjustOpInSplitVirtual();
}
```

In the client, the assistant renders the child array as an editable list:
```marble
singlestep {
   group ParentHeaderGroup;
   list SplitLinesList(AdjustSplitOpArray);  -- renders the child virtual rows
}
```

---

## Accessing Reference Fields in the Client

Once a reference is declared in the projection, the client can read the target entity's attributes with `<RefName>.<Attribute>`. The client gets them through OData `$expand`, without extra attributes on the main entity. IFS recommends this over `fetch` attributes that call Get methods, for performance (see [[Entity#Patterns & Tips]]):

```marble
-- Dot notation: AttributeName from the referenced entity
field InventoryPartRef.UnitMeas {
   size = Small;
   label = "Unit of Measure";
}

-- Description pulled from a reference target:
lov CostBucketRef with ReferenceCostBucketSelector {
   label = "Cost Bucket";
   description = CostBucketRef.Description;  -- Description attribute from CostBucket entity
}

field CostBucketRef.CostBucketType {
   label = "Bucket Type";
}
```

---

## Patterns & Tips

> [!tip] Convention: Reference Name = Attribute Name + "Ref"
> `ContractRef`, `InventoryPartRef`, `WorkCenterNoRef`. This makes it immediately clear which attribute the reference backs. (The selector is named after the target, not the reference: `Reference<TargetEntity>Selector`.)

> [!tip] Multi-Key References Are Common in IFS
> IFS entities almost always use compound keys (e.g., Contract + PartNo). Your references must include **all** FK components. The two key lists pair up by position, so list them in the same order on both sides of `to`; they don't have to follow the order of the target's `keys`. Missing a key causes LOV filtering to fail silently.

> [!warning] The Selector Fragment Must Be Included
> A `reference` declaration alone doesn't give you a working LOV. You also need:
> 1. The selector. Usually from `include fragment <TargetEntity>Selector;`, a fragment that declares `selector Reference<TargetEntity>Selector`. You can also declare the selector yourself in the client.
> 2. A `lov <RefName> with Reference<TargetEntity>Selector { ... }` in the client group or list.

> [!warning] Array Key Parameters Must Match
> The parent key in `array ArrayName(<ParentKey>)` must match an attribute declared in the parent entity, and the child FK `to <Child>(<ChildFK>)` must match an attribute in the child entity. Typos here cause runtime errors that can be hard to trace.

---

## See Also

- [[Fields and LOV]] — client-side `lov` and `field` using references
- [[Entity]] — where references and arrays are most commonly declared
- [[Virtual]] — arrays for child rows in assistants, and the built-in virtual keys
- [[List]] — client lists that render array children with `bind`
- [[Projection File Structure]] — `include fragment` for selector fragments
