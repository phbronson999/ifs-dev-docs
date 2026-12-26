---
title: Charts
publish: true
tags:
  - ifs-marble/client
  - ifs-marble/construct
aliases:
  - bar chart
  - line chart
  - pie chart
  - funnel chart
  - chart controls
  - barchart
  - linechart
  - piechart
  - funnelchart
  - radarchart
  - stackedchart
  - chartsettings
  - constantline
related:
  - '[[Emphasis and Colors]]'
  - '[[List]]'
  - '[[Pages]]'
  - '[[Data Views]]'
---

# Charts

IFS Marble has six chart types as client constructs: bar, line, pie, funnel, radar, and stacked. Charts bind to an entity or query and appear alongside lists and groups on pages.

| Chart | Comparable to | Purpose |
|-------|--------------|---------|
| `barchart` | Chart.js Bar, D3 bar | Comparing values across categories |
| `linechart` | Chart.js Line, Recharts Line | Trending over time or ordered categories |
| `piechart` | Chart.js Pie/Doughnut | Proportional distribution |
| `funnelchart` | Funnel.js, Recharts Funnel | Stage-by-stage conversion / volume drop-off |
| `radarchart` | Chart.js Radar | Several values per category on axes from a center point |
| `stackedchart` | Chart.js stacked bar | Values stacked per category |

Bar, line, radar, and stacked charts declare their axes in `x { }` and `y { }` blocks. Pie and funnel charts use top-level `argument` and `value` lines instead.

---

## Common Chart Properties

The chart types share these properties (not every one applies to every type):

| Property | Type | Description |
|----------|------|-------------|
| `label` | String | Chart title; supports [[Interpolation\|`${Attr}` interpolation]] |
| `orderby` | Attribute list | Sort order of the data: `orderby = PeriodEnd asc;` |
| `height` | `small`, `medium`, `large`, `auto` | Chart height: `height = medium;` |
| `filter` | Expression | Record filter: `filter = [Company = GlobalCompany];` |
| `collapsed` | Boolean | Starts collapsed: `collapsed = [true];` |
| `visible` | Boolean/Expression | Visibility condition |
| `emphasis` | Color expression | Series colors — see [[Emphasis and Colors]] |
| `crosshairs` | Boolean | Show crosshair lines on hover (`true` by default). Core turns it off with `crosshairs = false;` on bar and line charts |
| `centerlabel` | Boolean | Show sum total in center (pie) |
| `details` | URL string | Drill-down URL. In core, only on `stackedchart`, mostly on a `y` value |
| `command` / `commandgroup` | Command reference | Commands run from the chart |

---

## `barchart`

> [!abstract] Syntax
> ```marble
> barchart <Name> for <Entity> {
>    label      = "<title>";
>    orderby    = <Attr> asc;
>    height     = <small|medium|large|auto>;
>    filter     = [<condition>];
>    collapsed  = [<boolean>];
>    crosshairs = false;
>    visible    = [<expression>];
>
>    x {
>       label = "<axis title>";
>       value <CategoryAttr>;         -- one bar group per value
>    }
>    y {
>       label = "<axis title>";
>       value <ValueAttr> {           -- one series per value line
>          label = "<series name>";
>          emphasis <ColorConstant> = [true];
>          seriestype = line;         -- optional: draw this series as a line
>       }
>       split {                       -- optional: one series per value of this attribute
>          value <SeriesAttr>;
>       }
>    }
>    command <CommandName>;
> }
> ```

```marble
barchart ExampleSalesPerRegionChart for ExampleSalesSummary {
   label  = "Sales by Region";
   height = medium;
   x {
      label = "Region";
      value RegionName;
   }
   y {
      label = "Sales";
      value TotalSales {
         emphasis Complementary3 = [true];
      }
   }
}

-- Several series: one bar per y value within each period
barchart ExampleBudgetVsActualChart for ExampleBudgetSummary {
   label = "Budget vs. Actual";
   x {
      value Period;
   }
   y {
      value BudgetAmount;
      value ActualAmount;
   }
}
```

---

## `linechart`

> [!abstract] Syntax
> ```marble
> linechart <Name> for <Entity> {
>    label      = "<title>";
>    orderby    = <Attr> asc;
>    height     = <small|medium|large|auto>;
>    filter     = [<condition>];
>    collapsed  = [<boolean>];
>    crosshairs = false;
>    visible    = [<expression>];
>
>    x {
>       label = "<axis title>";
>       value <CategoryAttr>;         -- X-axis
>    }
>    y {
>       label = "<axis title>";
>       value <ValueAttr> {           -- one line per value line
>          label = "<series name>";
>          markers = true;
>          emphasis <ColorConstant> = [true];
>       }
>       split {                       -- optional: one line per value of this attribute
>          value <SeriesAttr>;
>       }
>    }
> }
> ```

```marble
linechart ExampleTrendChart for ExampleSummary {
   label = "Average and Max";
   orderby = PeriodEnd asc;
   x {
      label = "Period End";
      value PeriodEnd;
   }
   y {
      label = "mm/s";
      value AvgValue {
         emphasis Complementary2 = [true];
      }
      value MaxValue {
         emphasis Complementary7 = [true];
      }
   }
}

-- One line per routing alternative:
linechart ExampleUnitCostChart for ExampleCostSimulation {
   label = "Unit Cost per Alternative";
   orderby = AlternativeNo, LotSize;
   x {
      label = "Lot Size";
      value LotSize;
   }
   y {
      label = "Unit Cost";
      value TotalCost;
      split {
         value AlternativeNo;
      }
   }
}
```

---

## `piechart`

> [!abstract] Syntax
> ```marble
> piechart <Name> for <Entity> {
>    label       = "<title>";
>    orderby     = <Attr>;
>    height      = <small|medium|large|auto>;
>    filter      = [<condition>];
>    collapsed   = [<boolean>];
>    centerlabel = [<boolean>];    -- show sum in the donut hole
>    visible     = [<expression>];
>
>    argument <CategoryAttr>;      -- slice labels; can take a { label = "..."; } block
>    value    <ValueAttr>;         -- slice sizes
>    emphasis <ColorConstant> = [<expression>];
> }
> ```

```marble
piechart ExampleOrdersByStatusChart for ExampleOrderSummary {
   label       = "Orders by Status";
   centerlabel = [true];    -- shows total count in the center

   argument Objstate;
   value    RecordCount;
   emphasis StateOpen      = [Objstate = "Open"];
   emphasis StateReleased  = [Objstate = "Released"];
   emphasis StateClosed    = [Objstate = "Closed"];
}
```

---

## `funnelchart`

> [!abstract] Syntax
> ```marble
> funnelchart <Name> for <Entity> {
>    label   = "<title>";
>    orderby = <Attr> asc;
>    height  = <small|medium|large|auto>;
>    visible = [<expression>];
>
>    argument <CategoryAttr>;     -- stage labels
>    value    <ValueAttr>;        -- stage volumes
>    emphasis <ColorConstant> = [<expression>];
> }
> ```

```marble
funnelchart ExampleSalesFunnelChart for ExampleSalesPipelineSummary {
   label    = "Sales Pipeline";
   orderby  = StageOrder asc;
   argument StageName;
   value    OpportunityCount;
   emphasis Complementary3 = [true];
}
```

---

## `radarchart`

A radar (spider) chart connected to a datasource — multiple value axes radiating from a center point.

> [!abstract] Syntax
> ```marble
> radarchart <Name> [for <Entity>] {
>    label = "<title>";
>    [visible = [<expression>];]
>    [orientation = ...;]
>    [collapsed = [<boolean>];]
>    [orderby = <Attr> asc;]
>    [emphasis ...;]
>    [transposed = [<boolean>];]
>    [height = <Value>;]
>    [fetchsize = <N>;]
>    [chartsettings <SettingsRef>;]
>    x { ... }
>    y { ... }
>    ( command <Name>; | commandgroup <Name>; )*
> }
> ```

```marble
radarchart Statistics for PersonInfo {
   x {
      value FirstName;
   }
   y {
      value Salary;
   }
}
```

## `stackedchart`

A bar/column chart where values stack on top of each other per category — supports full-stacked mode and crosshair tooltips.

> [!abstract] Syntax
> ```marble
> stackedchart <Name> [for <Entity>] {
>    label = "<title>";
>    [fullstacked = [<boolean>];]
>    [crosshairs = <boolean>;]
>    [visible = [<expression>];]
>    [orientation = ...;]
>    [collapsed = [<boolean>];]
>    [orderby = <Attr> asc;]
>    [emphasis ...;]
>    [height = <Value>;]
>    [fetchsize = <N>;]
>    [enablesettings = [<boolean>];]
>    [chartsettings <SettingsRef>;]
>    [enablemultiselect = [<boolean>];]
>    [subscribable = [<boolean>];]
>    [card <CardRef>;]
>    x { ... }
>    y {
>       ...
>       topn = Count(<N>);   -- limit to top N series
>    }
>    ( command <Name>; | commandgroup <Name>; )*
> }
> ```

```marble
stackedchart Statistics for PersonInfo {
   x {
      label = "Name";
      value FirstName;
   }
   y {
      label = "Salary";
      value Salary;
      topn = Count(4);
   }
}
```

---

## `chartsettings` — Settings Dialog

"Enables the settings dialog" — a named, reusable configuration block referenced from a chart via `chartsettings <Ref>;` (see `radarchart`/`stackedchart` above), letting end users change which fields drive the X-axis, Y-axis, argument, value, group-by, or color-by at runtime instead of those being fixed at design time.

> [!abstract] Syntax
> ```marble
> chartsettings <SettingsName> {
>    ( xselector ... | yselector ... | argumentselector ... | valueselector ... | groupby ... | colorby ... )*
> }
> ```

### `argumentselector` / `valueselector`

Both are simple dropdown enablers for the settings dialog — "Argument/Value selector dropdown in the settings dialog. This can be used with Pie Charts."

```marble
argumentselector url=... {
   enabled = [<condition>];
}
valueselector url=... {
   enabled = [<condition>];
}
```

> [!info] `xselector`/`yselector`/`groupby`/`colorby` not detailed here
> `XselectorDefinition`, `YselectorDefinition`, `GroupByDefinition`, and `ColorByDefintion` (note: misspelled in the grammar itself) are the other four children of `chartsettings`.

> [!warning] Unconfirmed
> No core client or fragment in 25.1.16 uses `chartsettings`, `enablesettings`, or any of the selectors above. The syntax comes from the grammar only.

---

## `colorsplit`

"Selects the colour of a particular bar depending on the available values in a specified column." Nests inside a `piechart`, or inside a chart's `x { }`/`y { }` block.

```marble
colorsplit {
   value <Attr>;
}
```

## `constantline`

"Enables vertical and horizontal line marks in charts" — a fixed reference line (e.g. a target or threshold) drawn across the chart. Nests inside `x { }` or `y { }`.

> [!abstract] Syntax
> ```marble
> constantline {
>    label = "<Value>";
>    value = "<Value>";
>    [pattern <PatternName> = [<condition>];]
>    [emphasis <Color> = [<condition>];]
>    [labelvisible = [<condition>];]
>    [visible = [<condition>];]
> }
> ```

```marble
constantline {
   label = "point x";
   value = "1";
   pattern linepattern1 = [true];
   emphasis Complementary6 = [true];
}
```

---

## Placing Charts on Pages

Charts are declared at the file level (alongside lists and groups) and then placed on a page with their chart keyword, the same way as a list: on the page's own entity, through an array (optionally bound to a list or selector), or from a function:

```marble
-- Chart declaration:
barchart ExampleSalesChart for ExampleSalesSummary {
   label = "Sales by Month";
   x {
      value SalesMonth;
   }
   y {
      value TotalAmount;
   }
}

-- Page placement:
page ExampleDashboardPage using ExampleSalesSummarySet {
   label = "Sales Dashboard";
   list ExampleSalesList;
   arrange {
      barchart ExampleSalesChart;                                            -- the page's own records
      linechart ExampleTrendChart(ExampleTrendArray) bind ExampleSalesList;  -- follows the selected row
   }
   piechart ExampleRegionChart using GetExampleRegionTotals(Company);       -- data from a function
}
```

---

## Patterns & Tips

> [!tip] Pair a Chart with a `filter = [...]` to Scope Its Data
> Without a filter, a chart queries all records in its entity. This can be very slow and produce meaningless aggregations. Always scope to the relevant company, year, or context using `filter = [Company = GlobalCompany]` or similar.

---

## See Also

- [[Emphasis and Colors]] — emphasis color constants for chart series
- [[Pages]] — charts are placed on pages like any other component
- [[List]] — lists often accompany charts for drill-down detail
- [[Data Views]] — Timeline, Calendar, and Gantt for time-based data visualization
