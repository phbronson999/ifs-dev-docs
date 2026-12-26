---
title: LU Dependencies
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - ludependencies
  - LU dependency
  - client refresh after action
related:
  - '[[Action]]'
  - '[[Function]]'
  - '[[Entity]]'
  - '[[Query]]'
  - '[[Commands and Expressions]]'
---

# LU Dependencies

==`ludependencies`== lists logical units (LUs) by name. The client uses these lists to keep a page current. When an action or a save that lists an LU finishes, the client fetches again everything on the page that depends on that LU: entity data, queries, and lists bound to functions. No `refresh` statement is needed.

> [!abstract] Syntax
> ```marble
> action <ActionName> {
>    initialcheck <Check>;
>    ludependencies = <Lu1>, <Lu2>;
>    parameter ...;
> }
>
> function <FunctionName> <ReturnType> {
>    ludependencies = <Lu1>;
>    parameter ...;
> }
> ```

## Two Sides

The same keyword means "I change these" on one side and "I depend on these" on the other. The client connects them by LU name.

| Declared on | Meaning | Core uses (25.1.16) |
|---|---|---|
| `action` | LUs the action changes. When it finishes, the client refreshes whatever depends on them. | about 7,700 |
| `entity` (incl. `@Override`) | Other LUs to refresh after a save on this entity | about 2,500 |
| `function` | LUs the result depends on. The function is called again when one of them is refreshed. | about 1,060 |
| `query` | LUs the query reads, for example each table behind a query that joins several | about 3,000 |

It also appears on virtuals (about 920) and summaries (10); those aren't covered here. It isn't used in `.client` files.

The names are LU names, not names of entities in the projection. An action can list an LU that the projection only touches through a `where` clause.

## Example — An Action Refreshes a Function-Bound List

Based on core `PermissionSetHandling`: a list shows the items not yet granted, and a command grants the selected ones.

```marble
-- Projection
function NotGrantedExamples List<Entity(CExampleItem)> {
   ludependencies = CExampleGrant;
   parameter Role Text;
   where = "item_id NOT IN (SELECT item_id FROM c_example_grant WHERE role = :Role)";
}

action GrantExamples {
   initialcheck none;
   ludependencies = CExampleGrant;
   parameter Selection Text;
   parameter Role Text;
}
```

```marble
-- Client
list AddExampleList using NotGrantedExamples(Role);

command GrantExamplesCmd for CExampleRole {
   execute {
      call GrantExamples(component.AddExampleList.Selection, Role);
   }
}
```

`GrantExamples` changes `CExampleGrant`, and `NotGrantedExamples` depends on it, so the list fetches again after the call. Without `ludependencies` on the action, the granted items would stay on screen until the page is reloaded.

## When Nothing Triggers It

`refresh;` reloads the page's own record but doesn't call function-bound lists again. When the data changes outside IFS and no action runs (for example, a page that polls with an `idletimer`), use `refresh using` with core's `ClientRefresh` fragment. It refreshes everything that depends on an LU, the same as an action that lists it. See [[Commands and Expressions#`refresh using` — Refresh Function-Bound Lists|refresh using]].

## Placement

- **Actions and functions:** usually the first body line, or right after `initialcheck`. When the block has `implementation = "Java"`, write `ludependencies` after it: in core, all 104 blocks that have both use that order, and the other order is a parser error.
- **Entities and queries:** in the body with `from`, `keys` and `where`, before the attributes.

## Patterns & Tips

> [!tip] List Every LU the Action Changes
> If an action writes to more than one LU and their data is on screen, list all of them. A missing one leaves stale data on the page after the action finishes.

> [!tip] Keep the List to What's on the Page
> Every listed LU refreshes its data on the page. Listing LUs that aren't shown adds work for nothing. See [[Entity#Patterns & Tips|Entity]].

> [!warning] The Refresh Happens When the Action Finishes
> If an action runs while a dialog is still open, the page behind it refreshes at that moment, which can be too early. Core `MediaLibraryAttachmentHandling` leaves `ludependencies` off such an action for this reason and refreshes when the dialog closes instead.

About 60 core declarations use another form, `ludependencies modifies <Entity>[<filter>]/<Array>;`, mostly in scheduling and Gantt screens. It targets one array of specific records. It isn't covered here.

## See Also

- [[Action]]
- [[Function]]
- [[Entity]]
- [[Query]]
- [[Commands and Expressions]]
