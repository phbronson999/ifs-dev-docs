---
title: Fragment
publish: true
tags:
  - ifs-marble/client
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - fragment file
  - .fragment file
  - CLIENT FRAGMENTS
  - PROJECTION FRAGMENTS
  - fragment include
related:
  - '[[Client File Structure]]'
  - '[[Projection File Structure]]'
  - '[[Dialog]]'
  - '[[Structure]]'
  - '[[Action]]'
  - '[[Function]]'
---

# Fragment

A ==.fragment== file is a dual-section file that contains both client-side (UI) and projection-side (data) constructs in one place. It's the primary code-reuse mechanism in Marble — anything that needs to be available to multiple clients or projections lives in a fragment. Fragments are also used for organization: a large feature can be split across several fragments for readability, even when only one client uses them.

A fragment is included with `include fragment <Name>;` in both the `.client` and `.projection` files that use it. The Marble framework automatically routes:
- The **CLIENT FRAGMENTS** section → into the client
- The **PROJECTION FRAGMENTS** section → into the projection

> [!abstract] Syntax
> ```marble
> fragment <FragmentName>;
> component <COMPONENT>;
> layer <Core|Cust>;
> description "<description>";
>
> ----------------------------- CLIENT FRAGMENTS ------------------------------
>
> -- UI constructs: dialogs, groups, commands, selectors
> dialog <DialogName> for <Structure> { ... }
> group <GroupName> for <StructureOrVirtual> { ... }
> command <CommandName> for <Entity> { ... }
>
> --------------------------- PROJECTION FRAGMENTS ----------------------------
>
> -- Data constructs: entitysets, entities, virtuals, structures, actions, functions
> entityset <SetName> for <Entity>;
> entity <EntityName> { ... }
> structure <StructureName> { ... }
> action <ActionName> { ... }
> function <FunctionName> <ReturnType>;
> ```

---

## Fragment Anatomy

A fragment file has two clearly-marked sections. The Marble compiler uses these section comments to know where to put each construct:

```marble
fragment AddIndirectClockingDialog;   -- name matches filename
component SHPORD;
layer Core;
description "Use this dialog box to manually add a new clocking record for indirect labor time.";

----------------------------- CLIENT FRAGMENTS ------------------------------

-- Everything here is available to the client that includes this fragment
dialog AddIndirectClockingDialog for AddIndirectClockingStructure { ... }
command Ok for AddIndirectClockingStructure { ... }
command InitCommand for AddIndirectClockingStructure { ... }
group AddIndirectClockingGroup for AddIndirectClockingStructure { ... }

--------------------------- PROJECTION FRAGMENTS ----------------------------

-- Everything here is available to the projection that includes this fragment
structure AddIndirectClockingStructure { ... }
function FrameStartupUserIndirect Text;
function CalcMinutesIndirect Number { ... }
function ContractDataItemValidate Text { ... }
action AddIndirectClocking { ... }
```

---

## Example — Complete Fragment for a Dialog

> [!example] Source: `ifs-example/shpord/model/shpord/AddIndirectClockingDialog.fragment`

```marble
fragment AddIndirectClockingDialog;
component SHPORD;
layer Core;
description "Use this dialog box to manually add a new clocking record for indirect labor time.";

----------------------------- CLIENT FRAGMENTS ------------------------------

-- The dialog UI definition (consumed by any client that includes this fragment)
dialog AddIndirectClockingDialog for AddIndirectClockingStructure {
   label = "New Indirect Labor Clocking";
   input(Company, EmployeeIdIn, ContractIn, StartTimeIn, CalledFromOtherComponent, CurrentEmployeeId, CurrentTeamId) {
      command InitCommand;
   }
   group AddIndirectClockingGroup;
   commandgroup ButtonCmdGroup {
      command Ok;
      command Cancel;
   }
}

command Ok for AddIndirectClockingStructure {
   label = "OK";
   enabled = [not(Contract = null or IndirectJobId = null or StartTime = null)];
   execute {
      call AddIndirectClocking(Company, EmployeeId, Contract, IndirectJobId,
         StartTime, FinishTime, WorkCenterNo, TeamId, CurrentEmployeeId,
         CurrentTeamId, ClockingNoteText);
      exit OK;
   }
}

command InitCommand for AddIndirectClockingStructure {
   execute {
      if [ContractIn = null] {
         call FrameStartupUserIndirect() into Contract;
      }
      else {
         set Contract = ContractIn;
      }
      -- ... more init logic
   }
}

group AddIndirectClockingGroup for AddIndirectClockingStructure {
   label = "";
   lov ContractRef with ReferenceUserAllowedSiteLovSelector { ... }
   lov IndirectJobIdRef with ReferenceActiveIndirectJobSelector { ... }
   field StartTime {
      validate command { ... }
   }
   field ClockingNoteText {
      size = FullWidth;
      multiline = true;
   }
}

--------------------------- PROJECTION FRAGMENTS ----------------------------

-- The data container for the dialog (consumed by the projection)
structure AddIndirectClockingStructure {
   attribute Contract Text {
      maxlength = 5;
      required = [true];
      format = uppercase;
   }
   attribute Company Text {
      maxlength = 20;
   }
   attribute IndirectJobId Text {
      maxlength = 10;
      required = [true];
   }
   attribute EmployeeId Text {
      editable = [false];
      insertable = [true];
   }
   attribute StartTime Timestamp {
      required = [true];
   }
   attribute CalledFromOtherComponent Boolean;
   -- ... more attributes
   reference ContractRef(Contract) to UserAllowedSiteLov(Contract) {
      label = "Site";
   }
}

-- Functions called by the dialog's validate commands and init command
function FrameStartupUserIndirect Text;
function CalcMinutesIndirect Number {
   parameter Company Text;
   parameter EmployeeId Text;
   parameter StartTime Timestamp;
   parameter FinishTime Timestamp;
}

-- Action called by the OK command
action AddIndirectClocking {
   initialcheck UserAllowedSite(Contract);
   ludependencies = ShopOperClockingUtil, IndirectClocking;
   parameter Company Text;
   parameter EmployeeId Text;
   -- ... more parameters
}
```

---

## LOV Selector Fragments

A common fragment pattern is a "Selector": a fragment whose query (occasionally an entity) is a LOV data source. Include it in the client and projection that need to look up values from it. In 25.1.16 core, almost every selector fragment has both sections: the query in PROJECTION FRAGMENTS, and in CLIENT FRAGMENTS an `@Overtake` of the generated `Reference<Query>Selector`, usually with a card for the LOV preview:

```marble
-- Convention: the fragment is named <Query>Selector
fragment UserAllowedSiteLovSelector;
component MPCCOM;
layer Core;

----------------------------- CLIENT FRAGMENTS ------------------------------

-- Replaces the selector the client generates for the reference target
@Overtake Core
selector ReferenceUserAllowedSiteLovSelector for UserAllowedSiteLov {
   static Contract;
   static ContractDesc;
}

card UserAllowedSiteLovCard for UserAllowedSiteLov {
   label = "";
   fieldranking Contract;
   field Contract;
   field ContractDesc;
}

--------------------------- PROJECTION FRAGMENTS ----------------------------

-- Other projections include this to reference UserAllowedSiteLov in their references
query UserAllowedSiteLov {
   from = "user_allowed_site_lov";
   lu = CompanySite;
   keys = Contract;
   attribute Contract Text {
      label = "Site";
      format = uppercase;
      lovcolumn = [true];
   }
   attribute ContractDesc Text {
      label = "Site Description";
      lovcolumn = [true];
   }
}
```

---

## Fragments That Include Other Fragments

A fragment can include other fragments in a `FRAGMENTS` section above `CLIENT FRAGMENTS`. A client or projection that includes the outer fragment gets the included fragment's constructs too, so it only needs the one `include fragment` line.

This is useful for organization. For example, a utility fragment with a feature's commands, dialogs and actions can keep a large assistant in its own fragment and include it. The two could be written as one fragment, but separating them keeps each file readable:

```marble
fragment ExampleQaUtil;
component EXAMPLE;
layer Cust;
description "QA process items";

--------------------------------- FRAGMENTS ---------------------------------
include fragment ExampleQaAssistant;

----------------------------- CLIENT FRAGMENTS ------------------------------
-- commands and dialogs for the QA process

--------------------------- PROJECTION FRAGMENTS ----------------------------
-- structures, functions and actions for the QA process
```

The client and projection include only `ExampleQaUtil`; the assistant in `ExampleQaAssistant` comes with it. Nested includes are common in IFS core: about a quarter of the 25R1 core fragments include another fragment.

---

## How `include fragment` Wires Everything Together

```marble
MyDialog.client:
  include fragment AddIndirectClockingDialog;    → CLIENT FRAGMENTS section
  include fragment UserAllowedSiteLovSelector;   → CLIENT FRAGMENTS section

MyDialogHandling.projection:
  include fragment AddIndirectClockingDialog;    → PROJECTION FRAGMENTS section
  include fragment UserAllowedSiteLovSelector;   → PROJECTION FRAGMENTS section
```

A fragment is only a development construct and isn't deployed on its own. Its code is merged into each projection and client that includes it (see [[Generated Files]]), and those are what get deployed. Deploying a fragment from Developer Studio deploys every projection and client that includes it. So a deploy list names the projections and clients, not the fragment. This was checked on IFS Cloud 25R1.

---

## Patterns & Tips

> [!tip] One Dialog = One Fragment
> The standard convention is one `.fragment` file per dialog. Name the fragment after the dialog: `AddIndirectClockingDialog.fragment`. This co-locates the dialog UI, the data structure, and the server actions/functions in one file.

> [!tip] LOV Selectors Are Shared Library Fragments
> IFS ships about 2,300 `*Selector.fragment` files (e.g., `UserAllowedSiteLovSelector.fragment`). These are the LOV libraries — include them by name to get access to common lookup entities like sites, employees, parts, etc.

> [!tip] Customer Fragments Follow the Same Naming as Client/Projection
> Customer fragments: `<Prefix><Feature>-Cust.fragment` with `layer Cust;` (see [[Customization Naming]]). The `-Cust` suffix is important — it distinguishes them from base code and prevents naming collisions.

---

## See Also

- [[Client File Structure]] — `include fragment` in client headers
- [[Projection File Structure]] — `include fragment` in projection headers
- [[Dialog]] — the most common CLIENT FRAGMENTS construct
- [[Structure]] — the most common PROJECTION FRAGMENTS construct
- [[Action]] — actions in PROJECTION FRAGMENTS back dialog OK buttons
- [[Function]] — functions in PROJECTION FRAGMENTS power validate commands
