---
title: Layout Controls
publish: true
tags:
  - ifs-marble/client
  - ifs-marble/construct
aliases:
  - arrange
  - fieldset
  - tabs
  - tab
  - panel
  - groupingfieldset
  - groupingfield
related:
  - '[[Pages]]'
  - '[[Group]]'
  - '[[List]]'
  - '[[Dialog]]'
  - '[[Card and Sheet]]'
---

# Layout Controls

Layout controls are structural containers in a `.client` file. They organize other controls into columns, tabs, and visual groupings — but they do not display data themselves.

| Control | Comparable to | Purpose |
|---------|--------------|---------|
| `arrange` | CSS Flexbox row, `<div class="flex">` | Side-by-side horizontal layout |
| `fieldset` | Reusable form section | A named set of fields, reused in groups and lists |
| `tabs` / `tab` | Browser tabs, React `<Tabs>` | Tab navigation within a page |
| `groupingfieldset` | Group-by options | The attributes a list's rows can be grouped by |
| `panel` | Side drawer | Tabs shown on the left, next to the page content |

---

## `arrange`

Groups two or more components horizontally side by side. Typically used inside a `page` to create multi-column layouts (a summary group + a detail list, for example).

> [!abstract] Syntax
> ```marble
> arrange {
>    <Component1>;
>    <Component2>;
>    ...
> }
> ```

```marble
page OrderDetailPage using SalesOrderSet {
   -- Side by side: header form on left, line items on right
   arrange {
      group OrderHeaderGroup;
      list OrderLinesList;
   }
}
```

> [!note] Responsive Behavior
> On narrow viewports, Aurena may stack `arrange` columns vertically. The layout is a hint, not a guarantee — the framework is responsive. Compare to: CSS `flex-wrap`, Bootstrap `col-md-6`.

> [!tip] The Classic ERP Layout
> The most common usage is `arrange { group SummaryGroup; list DetailsListWithBind; }` — a summary form on the left with a bound child list on the right. This mirrors the standard master-detail layout seen in SAP Fiori, Salesforce record pages, and most enterprise UIs.

---

## `fieldset`

A named set of fields, defined once at the top level of a `.client` or `.fragment` file and referenced from a `group` or `list` with `fieldset <Name>;`. Core often puts shared fieldsets in their own `*FieldSet.fragment` files.

> [!abstract] Syntax
> ```marble
> fieldset <Name> for <Entity> {
>    [label = "<label>";]
>    <field/lov declarations>
> }
>
> -- In a group or list:
> fieldset <Name>;
> ```

```marble
fieldset AddressFieldSet for Customer {
   field Street {
      size = FullWidth;
   }
   field City {
      size = Medium;
   }
   field PostalCode {
      size = Small;
   }
}

group CustomerGroup for Customer {
   label = "Customer";
   field CustomerName {
      size = Large;
   }
   fieldset AddressFieldSet;
}
```

---

## `tabs` and `tab`

Groups components into tabs within a page (or a [[#`panel`|panel]]). The user clicks tab headers to switch between panels. Each tab is an independent section with its own content.

> [!abstract] Syntax
> ```marble
> tabs {
>    tab {
>       label = "<Tab header>";
>       <contents>
>    }
>    tab {
>       label = "<Tab header>";
>       <contents>
>    }
> }
> ```

```marble
page OrderDetailPage using SalesOrderSet {
   group OrderHeaderGroup;

   tabs {
      tab {
         label = "Order Lines";
         list OrderLinesList;
      }
      tab {
         label = "Delivery";
         group DeliveryGroup;
      }
      tab {
         label = "Notes & Attachments";
         group NotesGroup;
      }
   }
}
```

A `tab` can take `visible = [<condition>];`. Core uses it with record values. In IFS Cloud 25R1 (25.1.16) it's checked when the page loads, but not again when a page global changes: neither an action with `ludependencies` that reloads the page's data nor `refresh;` changed it, only opening the page again. To switch a screen between two layouts from a command, use two pages with a command on each that navigates to the other (`navigate "page/<Client>/<Page>";`).

---

## `panel`

A container that shows a `tabs` control on the left of the page, after the navigator, next to the page content. The user can collapse and expand it. It's used for side lists next to a large control, such as a map or Gantt chart in a dispatch console.

> [!abstract] Syntax
> ```marble
> panel {
>    tabs {
>       tab {
>          label = "<Tab header>";
>          icon = "<icon>";
>          <contents>
>       }
>    }
> }
> ```

```marble
page DispatchConsolePage using WorkTaskSet {
   panel {
      tabs {
         tab {
            label = "Unassigned Tasks";
            icon = "clipboard";
            list UnassignedTaskList(UnassignedTaskArray);
         }
         tab {
            label = "Exceptions";
            icon = "warning";
            list ExceptionList(ExceptionArray);
         }
      }
   }
   map DispatchMap;
}
```

Limits, from IFS's documentation:
- A page can have only one panel.
- A panel can contain only a `tabs` control. Any component can go inside its tabs, but tabs can't be nested.
- A panel can't be combined with a record selector or a tree.

It's rare: 5 uses in IFS Cloud 25.1.16 core, all directly inside a `page`.

---

## `groupingfieldset` and `groupingfield`

Used with a `list`: names the attributes the list's rows can be grouped by. Each `groupingfield` names one attribute. It's defined at the top level and referenced from the list with `groupingfieldset <Name>;`, or written inline inside the list.

> [!abstract] Syntax
> ```marble
> groupingfieldset <Name> for <Entity> {
>    [label = "<label>";]
>    [initialgrouping = <Attr>, ...;]
>    groupingfield <Attr>;
>    groupingfield <Attr2>;
> }
> ```

```marble
groupingfieldset OrderLineGrouping for OrderLine {
   label = "Items will be grouped based on";
   groupingfield PartNo;
   groupingfield Contract;
}

list OrderLinesList for OrderLine {
   groupingfieldset OrderLineGrouping;
   field PartNo;
   field Contract;
   field Quantity;
}
```

---

## `repeatingsection`

A container bound to an array attribute that repeats its content (a `list`, `markdowntext`, or `htmltext`) once per row — distinct from `list` itself, this is for repeating *mixed display content*, not a grid.

> [!abstract] Syntax
> ```marble
> repeatingsection <Name> for <VirtualEntity> {
>    [orderby = <Attr> asc;]
>    ( list <Name> ...; | markdowntext { ... } | htmltext { ... } )*
> }
>
> -- Where it's shown (in core, an assistant singlestep):
> repeatingsection <Name>(<ArrayName>);
> ```

See [[../Controls/Display Controls#`htmltext`|Display Controls → htmltext]] for the `htmltext` construct most commonly nested here.

---

## `resizablearrange`

> [!warning] Unconfirmed
> `resizablearrange` isn't used in IFS Cloud 25.1.16 core or in the workspace, and `arrangeid` doesn't appear anywhere. This section hasn't been checked in Developer Studio.

A container variant of `arrange` whose panels can be resized by the user at runtime — "A container for an arranged set of individual visual items."

> [!abstract] Syntax
> ```marble
> resizablearrange {
>    [orientation = <Horizontal | Vertical>;]
>    [height = <Value>;]
>    [collapsed = [<condition>];]
>    [arrangeid = <Value>;]
>    -- content: map, gantt, list, etc.
> }
> ```

```marble
page ... {
   resizablearrange {
      map ...
      gantt ...
      list ...
   }
}
```

> [!tip] `resizablearrange` vs. plain `arrange`
> Plain `arrange` (documented above) is a fixed side-by-side layout declaration. `resizablearrange` is for the same idea but lets the end user drag to resize each panel at runtime — useful when combining a `map`/`ganttchart` with a `list` where neither panel has an obviously "correct" fixed width.

---

## Patterns & Tips

> [!tip] Page Structure Pattern: Header → Tabs → Detail
> A common IFS page pattern is: `group HeaderGroup` (always-visible key fields) → `tabs` (categorized sub-sections). This gives users immediate access to the core record data while organizing additional details into named tabs.

> [!warning] `arrange` Components Must Be Defined Elsewhere
> The identifiers inside `arrange { }` (like `list SomeList`) must be fully declared as standalone constructs in the same `.client` file (or included fragment). `arrange` is purely a placement declaration — not a definition.

---

## See Also

- [[Pages]] — where arrange and tabs are declared
- [[Group]] — the form container placed inside layout controls
- [[List]] — grids placed inside layout controls
- [[Card and Sheet]] — card templates and sheet overlays
- [[Dialog]] — dialog screens
