---
title: Enumeration
publish: true
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - enumeration definition
  - enum
  - Enumeration() type
related:
  - '[[Enumeration (Base Server)]]'
  - '[[Entity]]'
  - '[[Query]]'
  - '[[Virtual]]'
  - '[[Attribute Modifiers]]'
---

# Enumeration

An attribute or parameter typed `Enumeration(<Name>)` holds one value from a fixed set. The client shows it as a dropdown, and only valid values can be saved.

There are two sources for `<Name>`:

- **A base server enumeration** (an `.enumeration` file, see [[Enumeration (Base Server)]]). This is by far the most common case. In IFS Cloud 25.1.16 core, projections reference `Enumeration(...)` types about 17,000 times but declare only about 1,400 enumerations of their own. A base server enumeration can be used directly, without declaring anything in the projection.
- **An enumeration declared in the projection or fragment**, with the `enumeration` keyword below. Use this for value sets that only matter to the projection, such as a filter or report option, whether or not a matching base server enumeration exists.

> [!abstract] Syntax
> ```marble
> enumeration <EnumName> {
>    [enumerationtype = Custom;]
>    value = "<value>" {
>       [identifier = "<Identifier>";]
>       [label = "<display text>";]
>    }
>    value = "<value>";
>
>    [subset <SubsetName> = "<value>", "<value>", ...;]
> }
> ```
>
> Then use it as a type:
> ```marble
> attribute <AttrName> Enumeration(<EnumName>) { ... }
> parameter <ParamName> Enumeration(<EnumName>);
> attribute <AttrName> Enumeration(<EnumName>.<SubsetName>) { ... }   -- a subset only
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `enumeration` | Yes | Declares the enumeration. Its name is used as the type, `Enumeration(<Name>)`. |
| `value` | Yes | One value in the set. Can be written with a `{ }` block or simply as `value = "<value>";`. |
| `identifier` | No | The name of the value used in client expressions, e.g. `enabled = [Status = "NotBalanced"]`. Set on about 60% of values in core. |
| `label` | No | The text shown in the client. Set on almost every value. |
| `enumerationtype` | No | `Custom` or `EntityState` (the latter for a list of an entity's states, together with `exec`). |
| `exec` | No | The PL/SQL package behind the enumeration, e.g. `exec = "Configuration_Spec_API";`. |
| `subset` | No | A named subset of the values: `subset <Name> = "<value>", "<value>";`. Used as the type `Enumeration(<EnumName>.<SubsetName>)`. |
| `@Override` | No | Changes an enumeration that's already declared, e.g. to relabel values. |

> [!note] Subsets
> A subset limits an attribute to part of an enumeration's values. Use it as the type: `Enumeration(<EnumName>.<SubsetName>)`. This works for subsets of a base server enumeration (`Enumeration(AccYearPerStatus.OpenCloseSet)`) and for subsets declared in a projection enumeration (see the example below).

---

## Example — Enumeration Declared in the Projection

> [!example] Source: `ifs-example/shpord/model/shpord/BatchBalanceHandling.projection`

```marble
------------------------------- ENUMERATIONS --------------------------------

enumeration BalanceStatusEnum {
   value = "Not Balanced" {
      identifier = "NotBalanced";        -- used in client expressions: [Status = "NotBalanced"]
      label = "Not Balanced";            -- shown in the client
   }
   value = "Partially Balanced" {
      identifier = "PartiallyBalanced";
      label = "Partially Balanced";
   }
   value = "Over Balanced" {
      identifier = "OverBalanced";
      label = "Over Balanced";
   }
   value = "Completely Balanced" {
      identifier = "CompletelyBalanced";
      label = "Completely Balanced";
   }
}
```

Used as an attribute type and as a parameter type:

```marble
attribute BalanceStatus Enumeration(BalanceStatusEnum) {
   label = "Balance Status";
   editable = [false];
}

action ConnectSupplyToBalance {
   parameter OrderType Enumeration(BatchBalanceOrderType);
   ...
}
```

---

## Example — One Enumeration, Several Subsets, in an Assistant

One projection enumeration holds every defect code. Each attribute is limited to a subset of it, and the client lets the user pick a defect from only one subset at a time: while nothing is picked, every group is editable; once one has a value, only that group stays editable.

```marble
-- projection / fragment
enumeration DefectCodeEnum {
   value = "NONE" {
      label = "-----------------";        -- "no defect" entry shared by every subset
   }
   value = "SKIRT_HOLE" {
      label = "Hole in Skirt";
   }
   value = "SKIRT_DIRT" {
      label = "Dirty Skirt";
   }
   value = "PANEL_TEAR" {
      label = "Torn Panel";
   }
   value = "METAL" {
      label = "Metal Found";
   }

   subset SkirtDefects  = "NONE", "SKIRT_HOLE", "SKIRT_DIRT";
   subset PanelDefects  = "NONE", "PANEL_TEAR";
   subset CommonDefects = "NONE", "METAL";
}

virtual ScrapVirtual {
   ...
   attribute DefectSkirt  Enumeration(DefectCodeEnum.SkirtDefects);
   attribute DefectPanel  Enumeration(DefectCodeEnum.PanelDefects);
   attribute DefectCommon Enumeration(DefectCodeEnum.CommonDefects);
}
```

```marble
-- client
-- Reusable conditions: a group is usable only while every other group is still "NONE"
condition UseAll    = [DefectSkirt = "NONE" and DefectPanel = "NONE" and DefectCommon = "NONE"];
condition UseSkirt  = [DefectPanel = "NONE" and DefectCommon = "NONE"];
condition UsePanel  = [DefectSkirt = "NONE" and DefectCommon = "NONE"];
condition UseCommon = [DefectSkirt = "NONE" and DefectPanel = "NONE"];

group ScrapOptionsGroup for ScrapVirtual {
   radiogroup DefectSkirt {
      label = "Skirt Defects";
      editable = [condition.UseSkirt or condition.UseAll];
   }
   radiogroup DefectPanel {
      label = "Panel Defects";
      editable = [condition.UsePanel or condition.UseAll];
   }
   radiogroup DefectCommon {
      label = "Common Defects";
      editable = [condition.UseCommon or condition.UseAll];
   }
}
```

For `condition` declarations, see [[Commands and Expressions#Named Conditions]].

> [!warning] Values Are Limited to Certain Characters
> Developer Studio won't save a projection enumeration whose value contains certain characters, such as `$`. Like base server identifiers, values also can't start with a number. If your real codes don't fit, use a valid value in the enumeration and map it back to the real code where it's saved. For example, `D$` became `DIRTSKIRT`, and the action that saves the result converts it back.

---

## Example — Base Server Enumeration Used Directly

`OperStatusCode` is a base server enumeration. Nothing needs to be declared in the projection:

```marble
virtual AdjustOpInSplitVirtual {
   ...
   attribute OperStatusCode Enumeration(OperStatusCode) {
      label = "Status";
      editable = [false];
   }
}
```

---

## Using Enumeration Values in Client Expressions

Client `enabled`, `visible`, and `editable` expressions compare against the value's identifier:

```marble
command ReleaseCommand for BatchBalance {
   enabled = [BalanceStatus = "CompletelyBalanced"];
   execute { ... }
}

field SomeField {
   visible = [OrderType = "ShopOrder"];
}
```

How enumeration and lookup values are passed between the client and the server, and how that differs for projection-only enumerations, is still being explored.

---

## Patterns & Tips

> [!tip] Prefer Enumerations Over Raw Text for Fixed Values
> If an attribute has a fixed set of valid values (status, type, category), use an enumeration rather than a plain `Text` attribute. You get a dropdown, readable conditions, and a clear list of what's valid. If the values will change over time, consider a [[Lookup (Base Server)|lookup]] instead.

> [!tip] Naming
> About half of the enumerations declared in core projections end in `Enum` (`BalanceStatusEnum`); the rest don't. A suffix helps tell a projection enumeration apart from a base server one with a similar name.

> [!note] Validation Happens in PL/SQL
> For a base server enumeration, valid values are checked by the generated PL/SQL (e.g. `Exist_Db`), not by a database constraint. Data written directly with SQL bypasses that check.

---

## See Also

- [[Enumeration (Base Server)]] — enumerations defined in the base server, the most common source
- [[Lookup (Base Server)]] — value sets that can be edited from the client
- [[Attribute Modifiers]] — how `Enumeration(<Name>)` appears in attribute blocks
- [[Virtual]] — enumeration attributes on virtuals
- [[Action]] — enumerations as parameter types
