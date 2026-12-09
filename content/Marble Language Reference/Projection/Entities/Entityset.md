---
title: Entityset
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - main entry point
  - entityset declaration
  - defaultwhere
  - currentdatafilter
related:
  - '[[Entity]]'
  - '[[Query]]'
  - '[[Virtual]]'
  - '[[Projection File Structure]]'
  - '[[Pages]]'
---

# Entityset

An ==entityset== is a named collection of entities that a projection makes available to clients. It's an entry point: a page, list, assistant, or other client construct gets its data from an entityset.

It helps to keep the two ideas apart:

- An **entity** is one record of an entity type, e.g. `{ Customer: "C100", OrderNo: 1123 }`.
- An **entityset** is a collection of those records, e.g. `CustomerOrderSet = [{ Customer: "C100", OrderNo: 1123 }, { Customer: "C200", OrderNo: 1124 }]`.

The projection bridges the client and the server: it decides which collections exist, what data they hold, and what can be done with them. Start from the data and how it needs to be displayed. Sometimes it makes sense to bind a whole page to an entityset; other times the page isn't bound to one and only a list or other part of it is.

> [!abstract] Syntax
> ```marble
> entityset <SetName> for <EntityOrQueryOrVirtual>;
>
> entityset <SetName> for <EntityOrQueryOrVirtual> {
>    [context <Context>(<Attribute>);]
>    [where = "<SQL condition>";]
>    [defaultwhere = "<SQL condition>";]
>    [offlinefilter = [<expression>];]
> }
> ```
> Without a body, the entityset ends with `;` and exposes every row of its entity, query, or virtual.

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `entityset` | Yes | Names the entry point that client constructs refer to. |
| `for <Name>` | Yes | The entity, query, virtual, or [[Singleton]] this set exposes. |
| `context` | No | Ties the set to a context value, most often the current company: `context Company(Company);`. The most common option in core. |
| `where` | No | A SQL condition that is **always** applied. The user can't remove it. |
| `defaultwhere` | No | A SQL condition applied **by default**. The client page can let the user turn it off (see below). |
| `offlinefilter` | No | A filter for data synced to offline (mobile) apps. Written as a client-style expression in `[ ]`, not SQL. |

`where` and `defaultwhere` are raw SQL, so they use database column names (`date_created`), not attribute names (`DateCreated`).

---

## Example — `where` and `context`

```marble
entityset AccountGroupsMultiCompanySet for AccountGroup {
   context Company(Company);
   where = "company IN (SELECT company FROM user_finance_auth_pub)";
}
```

---

## Example — `defaultwhere` the User Can Turn Off

The projection sets the default filter:

```marble
entityset ShopOrds for ShopOrd {
   defaultwhere = "objstate IN ('Planned', 'Released', 'Reserved', 'Started', 'Parked')
                   OR (objstate = 'Closed' AND close_date BETWEEN (sysdate - 365) AND (sysdate + 1))";
}
```

The client page that uses the set adds a `currentdatafilter` block. This gives the user a toggle, with the label and description below, to switch the default filter on and off:

```marble
page Form using ShopOrds {
   label = "Shop Order";
   currentdatafilter {
      label = "Show only open and recently closed/cancelled orders";
      description = "With this enabled, all open shop orders are shown, plus closed and cancelled orders within the last 365 days";
   }
   ...
}
```

Without `currentdatafilter`, the default filter just applies.

---

## Example — `offlinefilter`

From a mobile app projection (`FLMaintApp`):

```marble
entityset AvInAndOutFlightSet for AvFlight {
   offlinefilter = [(AircraftRef.Condition != "SCRAP" and AircraftRef.Condition != "ARCHIVE")];
}
```

---

## Example — Entityset for an Assistant

An assistant backed by a [[Virtual]] gets its data from an entityset the same way:

```marble
-- projection
entityset AdjustOperationSplitSet for AdjustOperationSplitVirtual;

-- client
assistant AdjustOperationSplitAssistant using AdjustOperationSplitSet {
   ...
}
```

---

## Patterns & Tips

> [!tip] Naming
> Entitysets are usually named after their entity, either with a `Set` suffix (`BatchBalanceSet for BatchBalance`) or as a plural (`ShopOrds for ShopOrd`). Pick one style per projection.

> [!tip] `where` or `defaultwhere`?
> Use `where` for a restriction that must always apply. Use `defaultwhere` for a sensible starting filter, such as recent or open records, that users may want to remove, and pair it with `currentdatafilter` on the page so they can. Don't rely on either for security; use the entity's own security instead.

> [!note] One Projection, Many Entitysets
> A projection can expose many entitysets, and several client constructs can use the same one.

---

## See Also

- [[Entity]] — the most common target of an entityset
- [[Query]] — read-only target
- [[Virtual]] — working data for assistants, not backed by an LU
- [[Pages]] — client pages that can use an entityset
