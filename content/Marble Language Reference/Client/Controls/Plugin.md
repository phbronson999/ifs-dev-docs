---
title: Plugin
publish: true
tags:
  - ifs-marble/client
  - ifs-marble/construct
aliases:
  - plugin
  - embedded web page
  - iframe
related:
  - "[[Pages]]"
  - "[[Data Views]]"
  - "[[Navigator]]"
---

# Plugin

A ==plugin== shows a web page inside an IFS page, in an iframe. Core uses it for Power BI and SSRS reports, Crystal reports, Esri maps and the workflow designer. The page can be outside IFS, as long as it allows being framed.

> [!info] Compare to
> An `<iframe>` in HTML, with the URL built from the current record.

Checked against IFS Cloud 25R1 (25.1.16). Core has about 20 plugin definitions in 13 files.

## Definition

> [!abstract] Syntax
> ```marble
> plugin <PluginName> [for <Entity>] {
>    label = "<Header text>";
>    url = "<URL, may contain ${Attr} or $[Attr]>";
>    height = <small|medium|large|auto>;
>    collapsed = [<expr>];
>    fullscreen = [<expr>];
> }
> ```

| Keyword | Description |
|---|---|
| `for <Entity>` | The entity whose attributes the URL reads. Core leaves it out when the URL doesn't use the record. |
| `label` | The header above the frame. Plain text: `${Attr}` in a plugin label gives a validator warning ("Attribute or aggregate being referenced is not defined in the connected datasource"). `label = "";` is common. |
| `url` | The page to show. It can mix text and attributes: `url = "${BaseUrl}/part/${PartNo}";`. Core also uses `$[Attr]` in a URL. A relative URL opens on the IFS server. |
| `height` | The frame's height. See [[#Height]]. |
| `collapsed` | Shows the plugin collapsed. |
| `fullscreen` | `[true]` adds an icon that shows the plugin over the whole page. |

One core plugin also sets `attributes = <Attr>;`. What it does isn't confirmed.

## Placement

> [!abstract] Syntax
> ```marble
> plugin <PluginName>;
> plugin <PluginName> bind <ListOrSelectorOrSingleton>;
> ```

- Directly on a page, or inside `arrange { }`, so a plugin can sit next to a group: `arrange { group ExampleGroup bind ExampleSelector; plugin ExamplePlugin bind ExampleSelector; }`. Core only places plugins on the page; the `arrange` placement is confirmed by the parser.
- Not inside `tabs { tab { } }`: the parser rejects it there.
- A placement can only override `label` (`plugin ExamplePlugin { label = "..."; }`). Anything else, such as `visible`, is a parse error there; core never gives a placement a body.
- With `bind`, the plugin follows the selected record of a list, a selector or a singleton. A page selector works even when it reads a different entity set from the page (`selector ExampleSelector using OtherSet;`).
- A page can have several plugins.
- A plugin bound to a list reads its `url` attributes from the selected row, but the list loads only the attributes it uses itself (its fields and the attributes in its commands' expressions). If nothing in the list uses the URL attribute, the URL stays empty and the plugin shows a loading spinner with no error. Keep the attribute in the list as a field that isn't shown, as core does:

  ```marble
  list ExampleReportList for ExampleReport {
     field ReportId;
     field ReportUrl {
        columnexclude = [true];
     }
  }
  ```

> [!experiment] Found by Experiment: Show and Hide a Plugin
> Core never sets `visible` on a plugin. It can be set on the definition (before `fullscreen`, which has to come last), for example `visible = [component.global.ShowExample];`. But the plugin checks `visible` only when its data loads: setting the global in a command changes nothing on screen, and neither does `refresh;` (the client logs "refresh in command is deprecated, please remove it!").
>
> What worked in 25R1: bind the plugin through an array, and after setting the global, call an action that does nothing but has `ludependencies` on the array's entity. The client reloads the array and the plugin checks `visible` again.
>
> ```marble
> command ExampleToggleCmd for ExampleThing {
>    label = "Example";
>    execute {
>       if [component.global.ShowExample] {
>          set component.global.ShowExample = false;
>       }
>       else {
>          set component.global.ShowExample = true;
>       }
>       call ReloadExample();
>    }
> }
>
> -- projection (or a fragment's PROJECTION FRAGMENTS); the .plsvc has an empty Reload_Example___
> action ReloadExample {
>    initialcheck none;
>    ludependencies = ExampleThing;
> }
> ```
>
> This isn't IFS guidance and may not be the standard way.

## Height

Measured in the 25R1 web client, on a page with only a singleton and one plugin, window 1916 × 1100:

| `height` | Frame height | Core uses |
|---|---|---|
| `large` | Fills the page to the bottom of the window (901 px here). The page then scrolls by 24 px, because the page content keeps its 24 px bottom margin under the frame. | 7 |
| `medium` | 412 px, fixed | 1 |
| `small` | Fixed (not measured) | 1 |
| `auto` | 150 px, the browser's default iframe height. The frame doesn't grow to fit the embedded page. | None on a plugin |

The embedded page has no say in the frame's size. A page with a `large` plugin always has a small page scrollbar; `fullscreen = [true]` gives the user a way to see the plugin without it.

## The Embedded Site

These are settings on the embedded site, not in IFS:

- It must allow framing: no `X-Frame-Options: SAMEORIGIN` or `DENY`, and no CSP `frame-ancestors` that leaves out the IFS host.
- An IFS page served over https can only embed https pages.
- If the site uses cookies, they need `SameSite=None; Secure` to be sent inside the frame.

## Example

A report page: the selector picks the report, and the plugin shows it.

```marble
page ExampleReportPage using ExampleReportSet {
   label = "Reports";
   selector ExampleReportSelector;
   plugin ExampleReportPlugin;
}

plugin ExampleReportPlugin for ExampleReport {
   label = "";
   url = "${ReportUrl}";
   height = large;
   fullscreen = [true];
}
```

## Plugin or Navigator `external`

To open a page in a new browser tab instead of inside IFS, use a [[Navigator]] entry with `external "<URL>";`. It has no option to show the page in a frame.

## See Also

- [[Pages]]: what a page can contain
- [[Data Views]]: an `objectconnection` can also hold a plugin
- [[Navigator]]: `external` entries
