---
title: Navigator
publish: true
tags:
  - ifs-marble/client
  - ifs-marble/construct
aliases:
  - navigator entry
  - navigator declaration
  - navigation tree
  - entry parent
related:
  - '[[Client File Structure]]'
  - '[[Pages]]'
  - '[[Assistant]]'
---

# Navigator

The ==navigator== block declares where a client's pages and assistants appear in the Aurena left-hand navigation tree. Each `entry` creates one node in the tree. Entries can be nested under existing parent nodes, placed at specific positions, and linked to either a `page` or an `assistant`.

The navigator hierarchy is global — all components contribute entries to a shared tree. An entry is placed in the tree either with a `parent` that already exists (defined in this or another client), by being listed inside another entry, or as a `toplevel` node.

There are three kinds of entry:
- **Top-level node**: a root of the navigator tree, declared with `toplevel`.
- **Folder**: an entry with only a label, which groups other entries.
- **Content entry**: an entry that opens something: a `page`, an `assistant`, a `lobby`, or an `external` URL.

> [!abstract] Syntax
> ```marble
> navigator {
>    entry <EntryName> toplevel at index <n> {           -- top-level node
>       label = "<Display text>";
>    }
>    entry <EntryName> parent <ParentPath> at index <n> {
>       label = "<Display text>";
>       page <PageName>;                 -- links to a page in this client
>       -- OR
>       page <PageName> selector <SelectorName>;   -- page with a record selector
>       -- OR
>       assistant <AssistantName>;       -- links to an assistant
>       -- OR
>       lobby "<LobbyGUID>";             -- links to a lobby page
>       -- OR
>       external "<URL>";                -- links to an external URL
>       -- OR, with no page/assistant/lobby/external: a folder of sub-entries
>       entry <ChildEntryName>;
>       entry <ChildEntryName>;
>    }
> }
>
> -- Entry defined outside the navigator block (standalone):
> entry <EntryName> {
>    label = "<Display text>";
>    page <PageName>;
> }
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `navigator` | Yes | Container for all navigator entries in this client file. |
| `entry` | Yes | One navigation node. The name must be unique across the entire component. |
| `toplevel` | No | Makes the entry a top-level node of the navigator. Used with `at index`, without `parent`. |
| `parent` | No | Dot-path to the parent entry: `<Client>.<ParentEntryName>`. The parent can be in this client or another one, which is how an entry is placed under another component's menu. Not used on `toplevel` entries or on entries listed inside another entry. |
| `at index` | With `parent` or `toplevel` | Integer position among siblings. Lower numbers appear higher in the list. Gaps (100, 200, 300) leave room for future insertions. |
| `label` | Yes | Text shown in the Aurena navigation tree. |
| `page <PageName>` | No | Links the entry to a page defined in this client. Clicking the entry opens that page. |
| `page <PageName> selector <SelectorName>` | No | Same, for a page that uses a record selector. |
| `page <PageName> home <Entity>` | No | Same, with a `home` entity. Very common in core (about 1,450 entries, for example `page Form home Account;`). What it changes isn't confirmed yet; see [[#Home Entity on Page Entries]]. |
| `assistant <AssistantName>` | No | Links the entry to an assistant defined in this client. Clicking the entry opens the assistant. |
| `assistant <AssistantName>(<args>)` | No | Opens the assistant with values for its `input(...)` parameters, in order. |
| `lobby "<GUID>"` | No | Links the entry to a lobby page, by its GUID. |
| `external "<URL>"` | No | Links the entry to an external URL. |
| Sub-`entry` | No | Entries listed inside another entry. In a folder entry they become child nodes in the navigator. In a page entry they become internal entries on the page instead; see [[#Page Entries with Internal Entries]]. |

---

## Example — Simple Navigator Entry Pointing to a List Page

> [!example] Source: `ifs-example/shpord/model/shpord/ActualCostDetails.client`

```marble
navigator {
   -- ShopOrderActualCostDetailsNavEntry: unique entry name (per-component convention)
   -- parent: ShpordNavigator.ShopOrderActualCostNavEntry — defined in SHPORD's main navigator
   -- at index 900: position in the parent's child list
   entry ShopOrderActualCostDetailsNavEntry parent ShpordNavigator.ShopOrderActualCostNavEntry at index 900 {
      label = "Shop Orders Actual Cost Details";
      page List;      -- opens the "List" page defined in this same .client file
   }
}
```

---

## Example — Navigator Entry Pointing to an Assistant

> [!example] Source: `ifs-example/shpord/model/shpord/AggregateShopOrderCostsperShopOrder.client`

```marble
navigator {
   entry AggregateShopOrderCostsPerShopOrderNavEntry parent ShpordNavigator.ShopOrderActualCostNavEntry at index 250 {
      label = "Aggregate Shop Order Costs per Shop Order";
      assistant TaskAssistant;   -- clicking this entry opens the multi-step wizard
   }
}
```

---

## Example — Customer Navigator with Sub-Entries and Inline Entries

> [!example] Generalized from a Cust client in the workspace. `C` is the customization prefix (see [[Customization Naming]]).

```marble
navigator {
   -- Root-level customer entry with nested sub-entries
   entry COrderTrackingNavEntry parent CCustomizationNavigatorRoot.CCustomizationRootNavEntry at index 103 {
      label = "Order Tracking";
      -- Sub-entries reference named entries defined below (outside the navigator block)
      entry COrderNavEntry;
      entry COrderLineNavEntry;
      entry CShipmentNavEntry;
      entry CInvoiceNavEntry;
      entry CDeliveryNavEntry;
      entry COrderOverviewNavEntry;
   }
}

-- Entries defined outside the navigator block are referenced by name above
entry COrderNavEntry {
   label = "Orders";
   page COrderPage;   -- opens the page defined in the same or included fragment
}
entry COrderLineNavEntry {
   label = "Order Lines";
   page COrderLinePage;
}
entry CShipmentNavEntry {
   label = "Shipments";
   page CShipmentPage;
}
entry CInvoiceNavEntry {
   label = "Invoices";
   page CInvoicePage;
}
entry CDeliveryNavEntry {
   label = "Deliveries";
   page CDeliveryPage;
}
entry COrderOverviewNavEntry {
   label = "Order Overview";
   page COrderOverviewPage;
}
```

---

## Top-Level Nodes and Folders

A `toplevel` entry is a root of the navigator tree. Folders under it are entries with only a label, and other entries attach to them with `parent`:

```marble
navigator {
   entry ExampleTopNode toplevel at index 900 {
      label = "Example";
   }
   entry ExampleSetupMenu parent ExampleNavigator.ExampleTopNode at index 100 {
      label = "Setup";
   }
   entry ExampleRequestsNavEntry parent ExampleNavigator.ExampleSetupMenu at index 100 {
      label = "Requests";
      page List;
   }
}
```

IFS core usually declares a component's top-level node and folders in a separate `<Component>Navigator.client` that has no pages (for example `AccrulNavigator.client`). Other clients then attach their entries with `parent <Component>Navigator.<Folder>`. In 25R1 core, 57 entries use `toplevel`.

---

## Page Entries with Internal Entries

When an entry has a `page` **and** lists other entries, the listed entries don't become child nodes in the navigator. They become **internal entries** of the page: links shown on the page itself, under its record selector. IFS's documentation says this is available only for page entries.

IFS core's `Customer.client` does this. The `Customer` entry opens the `Form` page and lists the customer's other pages:

```marble
navigator {
   entry CustomerNavEntry parent EnterpNavigator.CustomerMenu at index 100 {
      label = "Customer";
      page Form selector CustomerInfoSelector;
      entry AddressInfoNavEntry;
      entry ContactNavEntry;
      -- more entries
   }
}

entry AddressInfoNavEntry {
   label = "Address";
   page AddressInfo selector CustomerInfoSelector;
}

entry ContactNavEntry {
   label = "Contact";
   page Contact selector CustomerInfoSelector;
}
```

In the navigator, **Customer** is a single item. When it's opened, Address, Contact and the other internal entries are listed on the page below the selected customer. Their pages use the same selector as the `Form` page.

Compare a folder entry, which has no `page`. Its listed entries do appear as child nodes in the navigator.

---

## Assistant Entries with Arguments

An assistant entry can pass values to the assistant's `input(...)` parameters:

```marble
entry ExampleTransferNavEntry parent ExampleNavigator.ExampleTopNode at index 200 {
   label = "Example Transfer Assistant";
   assistant ExampleTransferAssistant(NULL, NULL, TRUE);
}

assistant ExampleTransferAssistant using ExampleTransferVirtualSet {
   input(SourceType, PeriodFrom, OpenedFromNav, PeriodTo);
   ...
}
```

The arguments map to the `input` parameters in order. IFS core's one example (`BalanceTransfer.client`) passes 11 values to an assistant with 13 inputs, so trailing inputs can be left out. It passes `TRUE` for an `OpenedFromNav` input, so the assistant can tell it was opened from the navigator.

---

## Home Entity on Page Entries

Core often adds `home <Entity>` to a page entry:

```marble
entry SupplierInfoSupplierNavEntry parent EnterpNavigator.SupplierMenu at index 100 {
   label = "Supplier";
   page Form home SupplierInfo;
}
```

The name after `home` is an entity (logical unit), not an entityset: `SupplierInfoProspect` in `page Form home SupplierInfoProspect;` is an entity with no entityset of that name in the projection. IFS's generated reference documents `home` only on `tree`, as "Entityset name". It doesn't say what `home` does on a navigator entry, and there's no visible difference in the client.

> [!question] Unconfirmed
> What `home` changes for a page entry hasn't been researched yet.

---

## Lobby and External Entries

```marble
navigator {
   entry ExampleLobbyNavEntry parent ExampleNavigator.ExampleTopNode at index 50 {
      label = "Example Overview";
      lobby "<LobbyGUID>";
   }
   entry ExampleHelpNavEntry parent ExampleNavigator.ExampleTopNode at index 999 {
      label = "Example Help";
      external "https://example.com/help";
   }
}
```

- `lobby` opens a lobby page, identified by its GUID. 25R1 core has 144 of these.
- `external` opens an external URL. It's in IFS's documentation, but no 25R1 core client uses it.

---

## Patterns & Tips

> [!tip] Index Gaps Give You Room to Insert Later
> Use index values 100, 200, 300 (or 10, 20, 30 for fine-grained control) rather than 1, 2, 3. This lets you insert new entries between existing ones without renumbering. IFS Core entries typically use multiples of 50 or 100.

> [!tip] Define Sub-Entries Outside the Navigator Block
> When a parent entry has many children, define the child entries as standalone `entry` blocks below the `navigator { }` block and just reference their names inside the parent. This keeps the navigator block readable and allows entries to be reused in multiple navigator contexts.

> [!tip] Entry Names Must Be Globally Unique Within a Component
> Navigator entry names are scoped to the component. If two `.client` files in the same component declare an entry with the same name, you'll get a build error. Prefix customer entries with your customization prefix (e.g., `C`; see [[Customization Naming]]) to avoid collisions.

> [!warning] `parent` Path Must Resolve at Runtime
> The `parent` path (`SomethingNavigator.SomeEntry`) must exist when the Aurena UI loads. If the referenced parent component is not deployed, your entry won't appear — with no error shown. Verify the parent path exists in the target environment.

> [!note] Entries Can Point to Pages in Included Fragments
> A client's navigator entry can point to a `page` defined in an included fragment. The page just needs to exist within the scope of the client at runtime — whether it's defined inline or imported via `include fragment`.

---

## See Also

- [[Client File Structure]] — where navigator blocks are declared
- [[Pages]] — the pages that navigator entries point to
- [[Assistant]] — assistants that navigator entries can open
