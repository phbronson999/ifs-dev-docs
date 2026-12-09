---
title: Utility (Base Server)
publish: true
tags:
  - ifs-base-server
  - ifs-base-server/model
aliases:
  - utility definition
  - utility logical unit
  - utilityname
related:
  - '[[Entity (Base Server)]]'
  - '[[Overview Diagram]]'
  - '[[Fragment]]'
  - '[[Structure]]'
---

# Utility (Base Server)

A ==utility== (Utility Logical Unit) defines a stateless PL/SQL utility package. Unlike an entity, a utility has **no database table, no view, and no CRUD operations** — it is purely a container for PL/SQL procedures and functions that perform calculations, orchestrations, or cross-entity operations.

The `.utility` file itself is almost empty: just the name, component, and layer. All the logic goes in the utility's `.plsql` file.

> [!abstract] Syntax Skeleton
> ```marble
> utilityname <UtilName>;
> component   <COMPONENT>;
> [layer      Cust;]
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `utilityname` | Yes | Name of the utility. Must match the filename without `.utility`. By convention it ends in `Util`. |
| `component` | Yes | The IFS component that owns this utility. |
| `layer` | Cust only | `Cust` for customizations. Omit for Core. |

---

## Example

```marble
utilityname ExampleUtil;
component   EXAMPLE;
layer       Cust;
```

---

## What Gets Generated

A utility generates a PL/SQL package named the same way as an entity's: the utility name with underscores between words, plus `_API`. `ExampleUtil` becomes `Example_Util_API`.

The model generates no methods of its own. You write every procedure and function in the utility's `.plsql` file (e.g. `source/<component>/database/ExampleUtil-Cust.plsql`), and the build turns it into the package.

> [!tip] Don't Rename the Package
> IFS sometimes uses code generation properties to give a utility's package a different name. Avoid this. When the package name no longer matches the utility name, the code is hard to find.

---

## Implementing Projection Structures and Actions in a Utility

A fragment with the same name as the utility can mark its structures and actions with `implementation = "Utility";`. The name is the only link: `ExampleUtil.fragment` implements into `ExampleUtil.utility`. Instead of being handled by a projection's `.plsvc`, they're generated into, and implemented in, the utility's package. Every projection that includes the fragment can use them, and any PL/SQL can call the utility directly.

```marble
fragment ExampleUtil;
component EXAMPLE;
layer Cust;
description "Shared structures and logic for order tracing";

@Override
entity OrderHistory {
   array RelatedArray(OrderHistoryId) to RelatedOrderHistory(RelatedHistoryId);
}
@Override
entity RelatedOrderHistory using OrderHistory {
   keys  = RelatedHistoryId;
   from  = "order_history";
   where = "related_history_id IS NOT NULL";
}

structure OrderHistStruct using OrderHistory {
   nestedwithcrud = Read;
   implementation = "Utility";
}

action GetOrderHistByTransId Structure(OrderHistStruct) {
   initialcheck none;
   implementation = "Utility";
   parameter TransactionId Number;
}
```

For each structure, `Example_Util_API` gets:

| Generated | Description |
|-----------|-------------|
| `Order_Hist_Struct_Rec`, `Order_Hist_Struct_Arr` | Record and table types for the structure. Always generated. |
| `Order_Hist_Struct_Related_Order_History_Rec` / `_Arr` | Types for a nested array, named after the array's target entity. Only generated when the entity the structure is `using` has an `array` (here `RelatedArray`). The structure's record gets a `related_array` field that holds the nested rows. |
| `Get_Order_Hist_Struct_Rec___`, `Get_Order_Hist_Struct_Arr___` | Fill the record (or table), including its nested arrays, from the entity. |
| `Order_Hist_Struct_Rec_To_Xml___`, `Order_Hist_Struct_Arr_To_Xml___`, `…_To_Dom___` | Convert the record or table to XML. |
| `Create_Order_Hist_Struct_Rec___`, `Order_Hist_Struct_New___` | Build a new record. Only with `nestedwithcrud = Create, Read;` (not `Read` alone). |

You implement each action in the utility's `.plsql`, with the action's name in PL/SQL form:

```plsql
FUNCTION Get_Order_Hist_By_Trans_Id (
   transaction_id_ IN NUMBER ) RETURN Order_Hist_Struct_Rec
IS
BEGIN
   RETURN Get_Order_Hist_Struct_Rec___(Order_History_API.Get_Order_History_Id(transaction_id_));
END Get_Order_Hist_By_Trans_Id;
```

> [!tip] Build Structures on Entity Overrides
> The entity a structure is `using` can be an `@Override` with its own `keys`, `from`, `where`, and arrays, like `RelatedOrderHistory` above. When there are many overrides, move them into a separate fragment and `include` it, so the utility fragment holds only the structures and actions.

---

## When to Use a Utility vs. an Entity

| Use | Reason |
|-----|--------|
| **Entity** | The concept has data that is persisted in the database (rows, columns, state). |
| **Utility** | The concept is purely behavioral — calculations, orchestrations, API wrappers, or logic that operates on entity data but has no data of its own. |

> [!tip] Utility Packages Show in Overview Diagrams
> Utilities appear as nodes in the [[Overview Diagram]] alongside entities. You can draw **Dependency** links from entities to utilities to document which entities a utility operates on.

---

## See Also

- [[Entity (Base Server)]] — the stateful counterpart
- [[Fragment]] — the fragment that declares utility-implemented structures and actions
- [[Structure]] — projection structures
- [[Overview Diagram]] — utilities appear as nodes in the entity relationship diagram
