---
title: Query
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - query definition
  - read-only entity
  - view-based query
related:
  - '[[Entity]]'
  - '[[Entityset]]'
  - '[[Attribute Modifiers]]'
  - '[[References and Arrays]]'
---

# Query

A ==query== is a read-only projection construct that maps to a database view. Unlike an [[Entity]], a query does not generate Create, Update, or Delete endpoints — it is strictly for displaying data. Use a query when you're surfacing an aggregated view, an audit log, a report dataset, or any other data that users should never edit through the UI.

Internally, a query generates an OData `GET` endpoint backed by the specified database view.

> [!abstract] Syntax
> ```marble
> query <QueryName> {
>    from = "<db_view_name>";
>    keys = Attr1, Attr2;
>
>    attribute <AttrName> <Type> {
>       fetch = "<column_or_expression>";
>       label = "<UI label>";
>       ...
>    }
>    reference <RefName>(<keys>) to <Entity>(<keys>);
>    array <ArrayName>(<keys>) to <Entity>(<keys>);
>    action <ActionName> { ... }
> }
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `query` | Yes | Declares the query. Name is arbitrary but typically mirrors the view name in PascalCase. |
| `from` | Usually | The database view or table (snake_case), or a SQL expression. The framework generates `SELECT ... FROM <from>`. Set in about 96% of core queries. |
| `keys` | Usually | Comma-separated attribute names that uniquely identify a row. Needed for client navigation and selecting a row. Set in about 90% of core queries. |
| `attribute` | No | Each column or computed expression exposed by the query. See [[Attribute Modifiers]]. |
| `reference` | No | Link to another entity, for an LOV or for reading its values. See [[References and Arrays]]. |
| `array` | No | Child rows of each query row. Common in core (1,000+ uses). See [[References and Arrays]]. |
| `action` | No | A server operation scoped to the query, e.g. to process a selected row. See [[Action]]. |
| `crud` | No | Rare. Only `crud = Read;` is seen in core. |

> [!note] Read-Only Data, Not Read-Only Behavior
> A query's data can't be created, updated, or deleted through it. It can still have arrays of child rows and actions that do work on the server.

---

## Example — Full Query with Computed and API-Fetched Attributes

> [!example] Source: `ifs-example/shpord/model/shpord/ActualCostDetailsHandling.projection`

```marble
query ShopOrderCostUtil {
   from = "so_actual_cost_details_uiv2";   -- database view name (snake_case)

   -- keys uniquely identify each row; used by OData filtering and client navigation
   keys = OrderNo, ReleaseNo, SequenceNo, GuId;

   attribute OrderNo Text {
      fetch = "order_no";                  -- maps directly to a view column
      label = "Order No";
      maxlength = 12;
      required = [true];
      editable = [ETag = null];            -- editable only when row is new (no ETag yet)
      format = uppercase;
   }
   -- GuId is a synthetic key generated server-side, never user-entered
   attribute GuId Text {
      fetch = "sys_guid()";               -- Oracle function call as the fetch expression
      editable = [false];
   }
   attribute ReleaseNo Text {
      fetch = "release_no";
      label = "Release No";
      maxlength = 4;
      required = [true];
      editable = [ETag = null];
      format = uppercase;
   }
   attribute DateCreated Timestamp {
      fetch = "date_created";
      label = "Date Created";
      required = [true];
      editable = [false];
   }
   -- TransactionDesc: fetch calls a PL/SQL API function rather than reading a column
   attribute TransactionDesc Text {
      fetch = "Mpccom_Transaction_Code_API.Get_Transaction(transaction_code)";
      label = "Transaction Desc";
      maxlength = 2000;
      required = [true];
   }
   attribute LineItemNo Number {
      fetch = "line_item_no";
      label = "Structure Line No";
   }
   attribute PartNo Text {
      fetch = "part_no";
      label = "Part No";
      maxlength = 100;
   }
   -- Another API-fetched computed attribute
   attribute PartDescription Text {
      fetch = "Inventory_Part_API.Get_Description(contract,part_no)";
      label = "Part Description";
      maxlength = 2000;
      editable = [false];
   }
   attribute LevelCost Number {
      fetch = "level_cost";
      label = "Total Level Cost";
      format = ifscurrency;               -- renders with IFS currency formatting
   }
   attribute Contract Text {
      fetch = "contract";
      label = "Site";
      maxlength = 20;
   }

   -- References add LOV lookup capability to query attributes
   reference InventoryPartRef(Contract, PartNo) to InventoryPartLov2(Contract, PartNo);
   reference CostBucketRef(Contract, CostBucketId) to CostBucket(Contract, CostBucketId);
   -- Reference with custom label override
   reference SequenceNoRef(OrderNo, ReleaseNo, SequenceNo) to ShopOrd(OrderNo, ReleaseNo, SequenceNo) {
      label = "Sequence No";
   }
}
```

---

## Patterns & Tips

> [!tip] Prefer References Over `fetch` With Get Methods
> A `fetch` that calls `Pkg_API.Get_Something(...)` runs PL/SQL for every row returned. Where you can, add a `reference` and read the value in the client as `<RefName>.<Attribute>` instead, or add the value to the view itself. See [[Entity#Patterns & Tips]].

> [!warning] Keys in a Query Must Be Truly Unique
> The `keys` declaration tells the framework how to uniquely address a row for OData operations. If your key combination can produce duplicates in the view, filtering and navigation will behave unpredictably. Adding `GuId Text { fetch = "sys_guid()"; }` as a supplemental key is a common workaround for views without a natural unique key.

> [!note] A Reference Alone Doesn't Make an LOV
> For an LOV, the client also needs a selector (usually from an included `<Target>Selector` fragment) and a `lov <RefName> with Reference<Target>Selector` field. A reference without those still lets the client read the target's values with `<RefName>.<Attribute>`.

---

## Query vs. Entity Decision Guide

| Need | Use |
|------|-----|
| Read-only display of view data | `query` |
| Create / Update / Delete | `entity` |
| Screen backed by a real LU table | `entity` |
| Report or audit log | `query` |
| Assistant data (transient) | [[Virtual]] |
| Override an existing Core entity | `@Override entity` |

---

## See Also

- [[Entity]] — full CRUD entity for editable data
- [[Entityset]] — wraps a query to expose it to client pages
- [[Attribute Modifiers]] — `fetch`, `format`, `editable`, `required`, `label`, `maxlength`
- [[References and Arrays]] — adding LOV lookups to query attributes
- [[Virtual]] — working data for assistants, not backed by an LU
- [[Action]] — server operations, also available on queries
