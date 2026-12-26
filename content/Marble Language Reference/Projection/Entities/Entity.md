---
title: Entity
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - entity definition
  - '@Override entity'
  - CRUD entity
related:
  - '[[Entityset]]'
  - '[[Attribute Modifiers]]'
  - '[[References and Arrays]]'
  - '[[Action]]'
  - '[[Query]]'
  - '[[Virtual]]'
---

# Entity

An ==entity== in a projection maps directly to an IFS Logical Unit (LU) — a named business object backed by a database table and a PL/SQL API package. The projection entity declares which attributes are exposed, how they're labeled, what business rules apply, and what references and actions are attached.

A projection never creates a brand-new entity. Every projection entity is a base server entity, including `Cust` entities you created yourself, and you change it in the projection with `@Override entity <Name>`. That's how you add attributes, change labels, attach references, or add actions.

> [!abstract] Syntax
> ```marble
> @Override
> entity <EntityName> {
>    crud = Create, Read, Update, Delete;
>    from = "<db_view_or_table>";
>    keys = Attr1, Attr2;
>    ludependencies = OtherLu1, OtherLu2;
>
>    attribute <AttrName> <Type> { ... }                    -- add or change attributes
>    reference <RefName>(<keys>) to <Entity>(<keys>) { ... }
>    array <ArrayName>(<key>) to <Entity>(<key>);
>    action <ActionName> { ... }
> }
>
> -- A second projection entity on top of an existing one:
> entity <NewName> using <BaseEntity> {
>    keys  = Attr1;
>    from  = "<db_view_or_table>";
>    where = "<condition>";
> }
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `entity` | Yes | Declares the entity. Name must match the base server entity (LU) name. |
| `@Override` | Yes | Required whenever the projection changes an entity, in every layer. |
| `using` | No | `entity <Name> using <BaseEntity>` declares a second projection entity on top of an existing entity, usually with its own `keys`, `from`, or `where`. |
| `crud` | No | Comma-separated list of allowed operations: `Create`, `Read`, `Update`, `Delete`, `StateChange`. Omit to inherit defaults. State events need `StateChange` or `Update` (see [[Action#State Machine Events]]). |
| `from` | No | Database view or table name. Defaults to the LU's standard view. Override when you need a custom view. |
| `keys` | No | Comma-separated list of key attributes. Typically inherited from the LU — only specify to override. |
| `ludependencies` | No | Other LUs whose cache must be refreshed after changes to this entity. Used by the framework to invalidate related client data. See [[LU Dependencies]]. |
| `supportwarnings` | No | `supportwarnings = [true];` marks create, update and delete on the entity as returning info and warning messages, like `supportwarnings` on an action. Core sets it on about 1,700 entities. See [[Action#Returning Info and Warning Messages]]. |
| `attribute` | No | Adds or overrides an attribute. See [[Attribute Modifiers]] for all sub-keywords. |
| `reference` | No | Declares a FK lookup. See [[References and Arrays]]. |
| `array` | No | Declares a one-to-many child relationship. See [[References and Arrays]]. |
| `action` | No | Inline action scoped to this entity. See [[Action]]. |

---

## Data Types for Attributes

Listed from most to least used in IFS Cloud 25.1.16 core projections.

| Type | Notes |
|------|-------|
| `Text` | Most common. Set `maxlength`. |
| `Number` | Integer or decimal. |
| `Boolean` | |
| `Enumeration(<Name>)` | Maps to an [[Enumeration]] definition. |
| `Date` | |
| `Timestamp` | Date and time. |
| `Stream` | Binary or long content, e.g. files and images. |
| `LongText` | Long text. |
| `Lookup(<Name>)` | A value from a [[Lookup (Base Server)\|lookup]]. |
| `Time` | Time of day. |
| `Integer` | Whole number. |
| `Structure(<Name>)` | A nested [[Structure]]. |
| `TimestampUtc` | Timestamp in UTC. |

---

## Example — `@Override` Entity Adding Computed Attributes and Actions

> [!example] Source: `ifs-example/shpord/model/shpord/BatchBalanceHandling.projection`

```marble
@Override                                    -- Extend the Core BatchBalance entity
entity BatchBalance {
   attribute OrderRef1 Text {
      label = "Order Ref 1";
      editable = [true];                     -- Override editable rule from Core
   }
   attribute OrderRef2 Text {
      label = "Order Ref 2";
      editable = [false];
   }
   attribute OrderType Enumeration(BatchBalanceOrderType) {
      label = "Supply Type";                 -- Maps to enumeration defined elsewhere
      editable = [false];
   }
   -- Computed attribute: fetch calls a PL/SQL API function
   attribute StartDate Date {
      fetch = "Batch_Balance_Util_API.Get_Order_Start_Date(balance_id, 1)";
      label = "Start Date";
      editable = [false];
   }
   -- Another computed attribute using Oracle DECODE for conditional concatenation
   attribute Label Text {
      fetch = "DECODE(ORDER_REF1, NULL, ' ', '' || ORDER_REF1) || DECODE(ORDER_REF2, NULL, ' ', ' - ' || ORDER_REF2)";
   }
   -- Attribute pulling a default value from an API
   attribute DefaultContract Text {
      fetch = "User_Allowed_Site_API.Get_Default_Site";
   }

   -- References add LOV lookup capability for these attributes
   reference InventoryPartRef(Contract, PartNo) to InventoryPart(Contract, PartNo);
   reference PartNoRef(Contract, PartNo) to InventoryPartLov20(Contract, PartNo) {
      label = "Part";                        -- LOV label override
   }
   reference ContractRef(Contract) to UserAllowedSiteLov(Contract) {
      label = "Site";
   }

   -- Inline action scoped to this entity
   action ReleaseBalance {
      ludependencies = BatchBalanceNode;     -- Refresh BatchBalanceNode after this action
   }
}
```

---

## Example — Cust-Layer Override Adding an Array Child

```marble
@Override
entity InspectionRecordConn using InspectionRecord {
   -- ludependencies: tell the framework which LUs to invalidate after save
   ludependencies = FinishingRecord, ProductionRecord;

   -- Reference with a custom where clause, to an optional component
   @DynamicComponentDependency MFGSTD
   reference MaterialHistRef(MaterialHistoryId) to MaterialHistory(MaterialHistoryId) {
      where = "material_history_action IN ('SCRAPPRODWIP','RECMFGPROD')";
   }
   -- Standard references
   reference FinishingRef(SourceLotId) to FinishingRecord(LotId);

   -- Arrays define one-to-many child collections
   array ProductionArray(SourceLotId) to ProductionRecord(LotId);
}
```

---

## Patterns & Tips

> [!tip] New Entities Start in the Base Server
> A new business object starts as a base server entity (`.entity`), not in the projection. The projection then exposes it with an `entityset` and changes it with `@Override`.

> [!tip] Computed `fetch` Attributes Are Read-Only by Default
> Any attribute whose `fetch` calls a PL/SQL function rather than mapping a column is implicitly read-only. You don't need `editable = [false]` — but adding it makes intent explicit for the next developer.

> [!experiment] Found by Experiment: Editable `fetch` Attributes
> In a lookup `/LIST` workaround, `editable = [true]` on a `fetch` attribute let the client change the value. The `fetch` turned the stored `^A^B^` list into `A;B` so a `multilov` could display it. The save was attempted but failed until the `.plsvc` (`CRUD_Create___` / `CRUD_Update___`) converted the value back into the stored format. Not seen elsewhere; there may be a more standard way.

> [!tip] Prefer References Over `fetch` With Get Methods
> A `fetch` that calls an API Get method (`fetch = "Site_API.Get_Description(contract)"`) switches between SQL and PL/SQL for every row, which is slow. IFS recommends adding a `reference` to the entity instead and reading the value through it in the client as `<ReferenceName>.<AttributeName>`. The client gets it from the referenced entity with OData `$expand`, so no extra attribute is added to the main entity. The same applies to `prefetch` attributes in the client.
>
> ```marble
> -- projection
> reference PartNoRef(PartNo) to PartCatalog(PartNo);
>
> -- client
> field PartNoRef.Description;
> field PartNoRef.InfoText;
> ```
>
> When a reference can't be defined, a `fetch` is fine. See [[References and Arrays]].

> [!tip] Keep `ludependencies` to What's on the Page
> Each LU in `ludependencies` has its data refreshed on the page after a save, so listing LUs that aren't shown can add unnecessary work. Include only the LUs whose data is displayed on the same page.

---

## See Also

- [[Entityset]] — wraps an entity and exposes it to client pages
- [[Attribute Modifiers]] — all keywords inside an attribute block
- [[References and Arrays]] — reference and array declarations in detail
- [[Query]] — read-only alternative to entity
- [[Virtual]] — entity-like construct not backed by a real LU
- [[Action]] — actions scoped to an entity
