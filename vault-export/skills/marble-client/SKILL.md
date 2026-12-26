---
name: marble-client
description: Write and edit IFS Marble client files (.client). Use when creating or modifying the UI layer: pages, lists, groups, dialogs, navigator entries, commands, fields, LOVs, badges, measures, markdowntext, assistants, or any Aurena screen layout construct. Also applies when the user asks about validate commands, editable expressions, variable declarations, messagebox, parent/original/component references, or execute-block statements.
---

# IFS Marble Client Skill

A `.client` file defines the Aurena UI for a single screen. It declares which projection it consumes, which fragments to include, the navigation entry, and all visual components — pages, lists, groups, dialogs, assistants, and commands. One client file consumes exactly one projection.

---

## File Structure

```marble
client <ClientName>;
component <COMPONENT>;
layer <Core|Cust>;
projection <ProjectionName>;

warningsenabled = ActionName1, EntityName1;   -- optional: actions/entities with supportwarnings

include fragment <FragmentName>;
@DynamicComponentDependency <COMPONENT>
include fragment <OptionalFragment>;

----------------------------- NAVIGATOR ENTRIES -----------------------------

navigator {
   entry <EntryName> parent <Navigator>.<ParentEntry> at index <n> {
      label = "<Menu label>";
      page <PageName>;
   }
}

-------------------------------- MAIN PAGES ---------------------------------

page <PageName> using <EntitysetName> {
   label = "<Page title>";
   editmode = <Inline|SingleCellEdit>;
   startupmode = search;

   idletimer <milliseconds> command <CommandName>;

   selector <SelectorName> {
      selectionchanged command <CommandName>;
   }

   markdowntext {
      visible = [<condition>];
      text = "<text with ${Attr} interpolation>";
      emphasis <Warning|Info|Error> = [true];
   }

   group <GroupName>;
   list <ListName>;
   list <ListName>(<ArrayName>) bind <ParentListName> {
      display = Nested;
      visible = [selection.<ParentListName>.<Attr> > 0];
      details = "tree/HandlingUnit/...?$filter=...eq $[Id]";
   }

   global <VarName> Boolean = false;

   command <CommandName>;
   commandgroup <GroupName> {
      command <CommandName>;
      commandgroup <Nested> {
         label = "Nested group label";
         command <CommandName>;
      }
   }
}
```

---

## Header & `warningsenabled`

| Keyword | Required | Description |
|---------|----------|-------------|
| `client` | Yes | Names the client. Must match the filename without `.client`. |
| `component` | Yes | IFS component code (e.g., `SHPORD`, `CONFIG`). |
| `layer` | Yes | `Core` for IFS base; `Cust` for customer code. Cust files end in `-Cust`; new ones get a prefix such as `C` (see [[Customization Naming]]). |
| `projection` | Yes | The projection this client consumes. |
| `warningsenabled` | No | Comma-separated list of actions and entities, usually the ones with `supportwarnings = [true]` in the projection, which return info and warning messages after they run. What it changes in the client hasn't been confirmed. See [[Action#Returning Info and Warning Messages]]. |
| `include fragment` | No | Imports a fragment's CLIENT FRAGMENTS section. Include the same fragment in the client's projection too. |

---

## Variables in Commands

Local variables hold temporary values inside an `execute` block. Declare them before `execute {}`:

```marble
command MyCommand for MyEntity {
   -- Short form (defaults to Text):
   variable VarLotBatchNo;
   variable VarLocationNo Text;

   -- Typed form:
   variable VarCanReserve {
      type = Boolean;
   }
   variable VarCostInfo {
      type = Structure(CostInfoStructure);
   }
   variable VarCount {
      type = Number;
   }

   execute {
      call GetDefaultLotBatch(OrderNo) into VarLotBatchNo;
      if [VarCanReserve] {
         call ReserveOrder(OrderNo, VarLotBatchNo);
      }
   }
}
```

Variables can also be declared inside `init command` in assistants using the same syntax.

---

## Command Features

```marble
command <Name> for <Entity> {
   label = "<Button text>";
   icon = "<material-icon-name>";          -- e.g. "refresh", "person", "attention", "barcode"
   showasaction = IfRoom;                  -- show as primary action button if space allows
   emphasis Primary = [<condition>];       -- highlight button when condition is true
   enabled = [<expr>];
   mode = <SingleRecord|SelectedRecords|Global>;

   variable VarName Text;
   variable VarStruct { type = Structure(SomeStructure); }

   execute {
      <statements>
   }
}

-- Clone (inherit another command, override execute):
command SelectorIdentifyCommand clone IdentifyCommand {
   execute {
      set EmployeeId = null;
      super;                               -- calls the parent command's execute block
   }
}
```

### Execute Statements

| Statement | Description |
|-----------|-------------|
| `call <Func>(<args>);` | Calls a server action or function |
| `call <Func>(<args>) into <Var>;` | Calls a function, stores return value |
| `set <Attr> = <value>;` | Sets a field or variable |
| `set <Attr> = "text" { translatable = true; }` | Sets a translatable string (IFS i18n) |
| `set <Attr> = "#{expr}";` | Server-side arithmetic/date expression |
| `if [<expr>] { ... } else { ... }` | Conditional branching |
| `navigate "<url>";` | Navigates to a page |
| `navigate back;` | Returns to previous screen |
| `bulknavigate "<url with $[Attr]>";` | Opens page for each selected row |
| `exit OK;` | Closes dialog/assistant with success |
| `exit CANCEL;` | Closes dialog/assistant without saving |
| `exit;` | Closes without result |
| `refresh;` | Refreshes the page's own record. Doesn't call lists bound with `using <Function>(...)` again; they refresh through `ludependencies` |
| `refresh using <Function>();` | Refreshes everything that depends on the LUs the function returns (core `ClientRefresh` fragment); for polling when no action runs |
| `copy <StructVar> into this;` | Copies structure fields into current record |
| `focus <GroupName>.<AttrName>;` | Sets keyboard focus to a specific field |
| `printdialog <VarResultKeys>;` | Opens a print dialog for the given report result keys |
| `info("<message>");` | Shows an info notification |
| `warning("<message>");` | Shows a warning notification |
| `success("<message>");` | Shows a success notification |
| `error("<message>");` | Shows an error notification |

### `#{...}` Server Expressions

Used in `set` when the value requires server-side calculation (arithmetic, date functions):

```marble
-- Arithmetic on server:
set VarReceivingQty = "#{InventoryReceiptCount + SerialInventoryReceiptCount}";
set QtyToReceive = "#{VarReservedQty - VarReceivedQty}";

-- Date arithmetic:
set ExpirationDate = "#{toDate(addDays(ManufacturedDate, DurabilityDay))}";
```

### `messagebox` Statement

```marble
messagebox("Dialog Title", warning, "Are you sure you want to discard these changes?") {
   when "Discard" {
      exit OK;
   }
   when "Cancel" {
      set ReceivedPartSource = original.ReceivedPartSource;
      exit;
   }
}
```

### Calling Dialogs from Execute

```marble
-- Open dialog, receive output values:
dialog SelectLocationForSerialsDlg(parent.Contract) into(VarLocationNo) {
   when OK {
      call SetLocationForSerials(Selection, VarLocationNo);
      exit;
   }
   when CANCEL {
      exit;
   }
}

-- Open dialog, no output:
dialog ReserveShopOrderDialog(OrderNo, ReleaseNo, SequenceNo) {
   when OK {
      exit OK;
   }
}
```

### Calling Assistants from Execute

```marble
-- Qualified name (assistant defined in a fragment):
assistant StartIndirectTimeDialog.StartIndirectTimeAssistant(Contract, TeamId, EmployeeId, Company, VarStartTime) {
   when OK {
      call CheckActiveIndirectClockingExists(Company, EmployeeId, TeamId) into component.global.ActiveIndirectClockingExists;
   }
}

-- Nested assistant with output into variables:
assistant DefineCostStructureAssistant(Contract, PartNo, ConfigId, LotBatchNo, SerialNo, ConditionCode, "SHOP ORDER RECEIPT", VarCostDetailId) into(CostDetailId) {
   when CANCEL {
      exit CANCEL;
   }
}

-- Anonymous assistant (no fragment qualifier):
assistant KanbanReplenishReqAssistant {
   when OK {
      exit OK;
   }
}
```

---

## Context References

### `parent.AttrName` — Access Parent Record in Child List

```marble
list InventoryReceiptList for InventoryReceipt {
   field LotBatchNo {
      editable = [not ExistsInInventory and parent.ReceivedPartSource = "ShopOrder"];
      columnvisible = [parent.IsLotTrackedPart];
   }
   lov LocationRef with ReferenceInventoryLocation6Selector {
      required = [parent.ReceiveType = "STANDARD"];
   }
}
```

### `original.AttrName` — Previous Value Before Edit

```marble
validate command {
   execute {
      if [original.ReceivedPartSource != null and original.ReceivedPartSource != ReceivedPartSource] {
         messagebox("Unsaved Changes", warning, "Discard?") {
            when "Discard" { exit OK; }
            when "Cancel" {
               set ReceivedPartSource = original.ReceivedPartSource;
               exit;
            }
         }
      }
   }
}
```

### `selection.<ListName>.<AttrName>` — Selected Row Values

Read attribute values from the currently selected row in a named list:

```marble
list ShopOrderOperGuideList(ShopOrderOperGuideArray) bind ShopFloorWorkbenchOperationsList {
   visible = [selection.ShopFloorWorkbenchOperationsList.OperationGuidelineCount > 0];
   display = Nested;
}
```

### `component.*` References

```marble
-- Named assistant state:
enabled = [component.ReceiveShopOrderAssistant.ActiveStepByName = component.ReceiveShopOrderAssistant.LastVisibleStepByName
           and component.ReceiveShopOrderAssistant.IsActiveStepValid];

-- List dirty-check:
if [component.InventoryReceiptList.IsDirty] { ... }

-- Global page variable:
set component.global.ActiveDownClockingExists = DownClockingsStruct.ActiveDowntimeExists;
enabled = [component.global.ActiveDownClockingExists];

-- Page idletimer:
set component.Form.Idletimer = VarIdleTime;
```

### `isNew` — New (Unsaved) Record Check

```marble
field LotBatchNo {
   editable = [isNew];
}
```

### `count(*, condition)` — Count Rows Matching Condition

```marble
enabled = [count(*, Selected = false) > 0];
enabled = [count(*, QtyToReceive > 0) > 0];
```

### `Selection` Variable in `bulkexecute`

The `Selection` variable holds the OData selection keys for all selected rows:

```marble
command SelectSerialsForReceiptCmd for SerialToReceive {
   mode = SelectedRecords;
   bulkexecute {
      call SelectSerialsForReceipt(Selection, parent.Objkey);
   }
}
```

### Calling state machine events

An entity's state events are bound actions (see the `marble-projection` skill: the entity needs `crud` with `StateChange` or `Update`). Call one on the current record with `call Release();`, or on every selected row with `bulkcall` in a `bulkexecute`, as Core does (`bulkcall Cancel();`, `bulkcall Release();`):

```marble
command ReleaseCmd for CExampleOrder {
   label = "Release";
   mode = SelectedRecords;
   enabled = [Objstate = "Planned"];
   bulkexecute {
      bulkcall Release();
   }
}
```

---

## Page Features

### `global` Variables

Page-level variables that persist for the page lifetime and are readable in `enabled` expressions:

```marble
page Form using ShopFloorWorkbenchHeadSet {
   global ActiveDownClockingExists Boolean = false;
   global ActiveIndirectClockingExists Boolean = false;

   command StopDowntimeCommand;
}

command StopDowntimeCommand for Site {
   enabled = [component.global.ActiveDownClockingExists];
   execute {
      set component.global.ActiveDownClockingExists = false;
   }
}
```

`visible = [component.global.X]` isn't checked again when only the global changes; an element checks `visible` when its own data loads (25R1):

- `list L(Array) bind S { visible = [...]; }` shows and hides right away.
- `group G bind S` (no array) changes only when the selected record changes. Use `group G(CurrentLineArray) bind S { visible = [...]; }` with `array CurrentLineArray(LineId) to Line(LineId);` (an array to itself on its full key).
- A page-level `markdowntext` changes only when the page record changes; a command's `emphasis` doesn't follow the global.
- `refresh;` in the command works but logs "refresh in command is deprecated, please remove it!"
- `imageviewer` can't be bound at all (`bind S` and `(Array) bind S` both fail at runtime). It shows media for the page record only: `imageviewer V;` or `imageviewer V using MediaLibraryResultSet(luname, keyref);`.

### `idletimer`

Fires a command after the user is idle for the specified number of milliseconds. `0` means disabled (set dynamically):

```marble
page Form using ShopFloorWorkbenchHeadSet {
   idletimer 0 command IdentifyCommand;
}
-- Set the timer duration programmatically:
set component.Form.Idletimer = VarIdleTime;
```

### `selector` with `selectionchanged`

A site/context selector at the top of the page. Fires a command when the selection changes:

```marble
page Form using ShopFloorWorkbenchHeadSet {
   selector ShopFloorWorkbenchSiteSelector {
      selectionchanged command SelectorIdentifyCommand;
   }
}
```

The placement takes only `selectionchanged`; `visible` on it is a parse error. A `tab`'s `visible` is checked when the page loads, not again when a global changes; to switch layouts from a command, use two pages that `navigate` to each other.

### `list ... using Func(params)` — Parameterized List

```marble
list ShopFloorWorkbenchOperationsList using GetOperations(Contract, FilterBy, DispListFilterId, Selection, DispatchRule, DepartmentNo) {
   label = "Dispatch List";
   visible = [EmployeeId != null or TeamId != null];
}
```

---

## Navigator Entry

```marble
navigator {
   entry <EntryName> parent <Navigator>.<ParentEntry> at index <n> {
      label = "Menu label";
      page <PageName>;
      -- OR:
      assistant <AssistantName>;
      -- OR:
      lobby "<LobbyGUID>";
      -- OR (opens in a new browser tab; no core client uses it):
      external "<URL>";
   }
}
```

---

## Plugin (Embedded Web Page)

A `plugin` shows a web page inside the IFS page, in an iframe (core: Power BI, SSRS, Crystal, Esri maps). Vault note: [[Plugin]].

```marble
page ExampleReportPage using ExampleReportSet {
   selector ExampleReportSelector;
   plugin ExampleReportPlugin;                       -- or: plugin ExampleReportPlugin bind ExampleList;
}

plugin ExampleReportPlugin for ExampleReport {
   label = "";                                       -- plain text; ${Attr} here gives a validator warning
   url = "${BaseUrl}/report/${ReportId}";            -- text and attributes can be mixed
   height = large;                                   -- small | medium | large | auto
   fullscreen = [true];
}
```

- Place it on the page or inside `arrange { }`, not inside a `tab` (parse error). With `bind`, it follows the selected record of a list, selector or singleton.
- `height = large` fills the page to the bottom of the window (the page then scrolls by its 24 px bottom margin); `medium` is a fixed 412 px; `auto` is 150 px. The frame never sizes to the embedded page.
- A placement can only override `label`; `visible` on a placement is a parse error. Core never sets `visible` on a plugin. On the definition it parses (before `fullscreen`, which must be last), but it's only checked again when the plugin's data reloads, not when a global changes. See the experiment callout in [[Plugin]] before relying on it.
- A plugin bound to a list reads `${Attr}` from the selected row, and the list loads only the attributes it uses. Keep the URL attribute in the list as `field ReportUrl { columnexclude = [true]; }`, or the URL is empty and the plugin spins forever with no error.
- The embedded site must allow framing (no `X-Frame-Options`/CSP `frame-ancestors` block), and an https IFS page can only embed https pages.

---

## Group

```marble
group <GroupName> for <Entity> {
   label = "Section Header";
   collapsed = [not StartedFromNavigator];   -- collapsed by default or conditionally

   field <Attr>;
   field <Attr> {
      size = <Small|Medium|Large|FullWidth>;
      label = "<override>";
      editable = [<expr>];
      visible = [<expr>];
      multiline = true;
      defaulttoprevious = [true];            -- pre-fills from last saved value
      when [<condition>] use subset <EnumSubset>;  -- conditional enum subset
      validate command {
         execute { ... }
      }
   }
   lov <RefName> with Reference<Entity>Selector {
      label = "<label>";
      size = Medium;
      description = <RefName>.<DescAttr>;
      editable = [<expr>];
      initialfocus = [true];
      freeinput = [true];
      preview = <CardName>;                  -- shows a preview card popup
      filterexclude = Attr1, Attr2;          -- exclude these attrs from LOV filter
      using <FilterFunc>(<Param>);           -- filter LOV rows server-side
      contactwidget {
         enabled = [CustomerNo != null];
         source = Customer;
         key = CustomerNo;
      }
      lovswitch {
         when [<condition>] {
            lov <AltRefName> with <AltSelector> {
               editable = [...];
               freeinput = [true];
               validate command { execute { ... } }
            }
         }
      }
      validate command { execute { ... } }
   }
   measure <Attr>(<UoMAttr>) {
      label = "<label>";
      size = Small;
      visible = [<expr>];
      editable = [<expr>];
      required = [<expr>];
   }
   badge <Attr> {
      label = "<label>";
      size = Small;
      style = TextOnly;
      emphasis Progress1 = [Objstate = "Planned"];
      emphasis Progress3 = [Objstate = "Released"];
      emphasis Progress6 = [Objstate = "Reserved"];
      emphasis Progress9 = [Objstate = "Started"];
      emphasis Progress12 = [Objstate = "Closed"];
      emphasis StateCancelled = [Objstate = "Cancelled"];
      emphasis StateBlocked = [Objstate = "Parked"];
      emphasis Alert = [<condition>];
      emphasis Info = [<condition>];
      emphasis Primary = [<condition>];
   }
   command <CommandName>;
}
```

---

## List

```marble
list <ListName> for <Entity> {
   orderby = <Attr>;
   editmode = SingleCellEdit;
   multiselect = [true];
   label = "";
   collapsed = [true];

   crudactions {
      new {
         enabled = [parent.PartNo != null];
      }
      edit {
         enabled = [true];
      }
      delete {
         enabled = [not ExistsInInventory];
      }
   }

   -- Fields:
   field <Attr>;
   field <Attr> {
      size = Small;
      editable = [<expr>];
      columnvisible = [false];            -- hidden by default, user can show
      columnvisible = [parent.LaborSetupTimeEnabled];
      columnexclude = [not parent.InputUnitMeasAllowed];  -- dynamic exclude
      columnexclude = true;               -- always excluded
   }
   measure <Attr>(<UoMAttr>) {
      size = Small;
      editable = [QtyToReceive > 0];
      required = [parent.IsCatchQtyEnabled and QtyToReceive > 0];
      columnexclude = [not parent.IsCatchQtyEnabled];
   }
   badge <Attr> {
      size = Small;
      columnexclude = [not parent.IsMultilevelTrackingEn];
      emphasis Alert = [<Attr> = false];
      emphasis Info = [<Attr> = true];
      style = TextOnly;
   }
   lov <RefName> with Reference<Entity>Selector {
      description = <RefName>.<DescAttr>;
      editable = [<expr>];
      required = [<expr>];
      columnvisible = [parent.ReportingMode = "Employee"];
      columnexclude = [not parent.IsConditionCodeEnabledPart];
      contactwidget {
         enabled = [EmployeeIdRef != null];
         source = Person;
         key = EmployeeIdRef.PersonId;
      }
      validate command { execute { ... } }
   }
   field LotBatchNo {
      lovswitch {
         when [parent.ReceivedPartSource = "ShopOrder"] {
            lov LotBatchNoRef with ReferenceSoLotBatchLovSelector using GetSoLotBatches {
               freeinput = [not parent.IsMultilevelTrackingEn];
               validate command { execute { ... } }
            }
         }
         when [parent.ReceivedPartSource = "Byproduct"] {
            lov AltRef with AltSelector { ... }
         }
      }
   }

   fieldranking Attr1, Attr2, Attr3, Attr4;    -- default column display order

   commandgroup <CmdGrp> {
      command <CommandName>;
   }
   command <CommandName>;
}
```

---

## `badge` Emphasis Colors

| Token | Typical Use |
|-------|------------|
| `Progress1` | Planned / initial state |
| `Progress3` | Released |
| `Progress6` | Reserved |
| `Progress9` | Started / In Progress |
| `Progress12` | Closed / Complete |
| `StateCancelled` | Cancelled |
| `StateBlocked` | Blocked / Parked |
| `Alert` | Error / requires attention (red) |
| `Info` | Informational (blue) |
| `Primary` | Primary action / highlight |

---

## `measure` Construct

A numeric field that displays its unit of measure attribute alongside the value:

```marble
-- In a group:
measure QtyToReceive(UoM) {
   label = "Qty to Receive";
   size = Small;
   required = [ReceiveType = "STANDARD"];
}

-- In a list:
measure CatchQtyToReceive(CatchUoM) {
   size = Small;
   columnexclude = [not parent.IsCatchQtyEnabled];
   editable = [QtyToReceive > 0];
   required = [parent.IsCatchQtyEnabled and QtyToReceive > 0];
}
```

The first argument is the attribute holding the quantity; the argument in parentheses is the attribute holding the unit string (e.g., `UoM`, `CatchUoM`, `InputUom`).

---

## `markdowntext` Construct

An inline message block that renders markdown and can show contextual emphasis:

```marble
markdowntext {
   visible = [ReceiveLotMessage != null];
   text = "${ReceiveLotMessage}";
   emphasis Warning = [true];
}

markdowntext {
   visible = [ReportingMode = "Employee" and EmployeeId = null];
   text = "Identification as a team or employee is required to use Shop Floor Workbench on site ${Contract}";
   emphasis Info = [true];
}
```

---

## `lovswitch` — Conditional LOV

Switches between different LOV selectors based on a runtime condition. Used on a `field` declaration inside a list or group:

```marble
field LotBatchNo {
   editable = [not ExistsInInventory];
   lovswitch {
      when [parent.ReceivedPartSource = "ShopOrder"] {
         lov LotBatchNoRef with ReferenceSoLotBatchLovSelector using GetSoLotBatches {
            freeinput = [not parent.IsMultilevelTrackingEn];
            validate command {
               execute {
                  call GetWaivDevRej(PartNo, SerialNo, LotBatchNo) into WaivDevRejNo;
               }
            }
         }
      }
      when [parent.ReceivedPartSource = "Byproduct"] {
         lov LotBatchNoRef with ReferenceSoLotBatchLovSelector using GetSoLotBatches {
            freeinput = [true];
         }
      }
   }
}
```

---

## `crudactions` in Lists

Control when the New / Edit / Delete row actions are available:

```marble
crudactions {
   new {
      enabled = [parent.ReceivedPartSource = "ShopOrder" or parent.ByproductPart != null];
   }
   edit {
      enabled = [true];
   }
   delete {
      enabled = [not ExistsInInventory];
   }
}
```

---

## `commandgroup` — Grouped Toolbar Buttons

Groups related commands into a single dropdown button. Can be nested:

```marble
-- On a page:
commandgroup DowntimeGroup {
   command StartDowntimeCommand;
   command RegisterDowntimeCauseCommand;
   command StopDowntimeCommand;
}

-- Nested commandgroups:
commandgroup ManageTime {
   commandgroup ManageIndirectTime {
      label = "Manage Indirect Time";
      command IndirectClockingsCommand;
      command IndirectReportsCommand;
   }
   commandgroup ManageDowntime {
      label = "Manage Downtime";
      command MachineDowntimeClockingsCommand;
      command MachineDowntimeReportsCommand;
   }
}

-- Dialog button bar:
commandgroup ButtonCmdGroup {
   command Ok;
   command Cancel;
}
```

---

## Section Dividers

```marble
----------------------------- NAVIGATOR ENTRIES -----------------------------
-------------------------------- MAIN PAGES ---------------------------------
-------------------------------- ASSISTANTS ---------------------------------
--------------------------------- COMMANDS ----------------------------------
--------------------------------- SELECTORS ---------------------------------
---------------------------------- GROUPS -----------------------------------
----------------------------------- LISTS -----------------------------------
----------------------------------- CARDS -----------------------------------
---------------------------------- DIALOGS ----------------------------------
---------------------------------- CHARTS -----------------------------------
```

---

## Naming Conventions

| Artifact | Convention | Example |
|----------|-----------|---------|
| Core client | `<ScreenName>.client` | `ReceiveShopOrder.client` |
| Cust client | `<Prefix><Feature>-Cust.client` | `CExample-Cust.client` |
| Variable | `Var<PascalCase>` | `VarLotBatchNo`, `VarCostInfo` |
| Global | `<camelCase>Exists` | `ActiveDownClockingExists` |
| Badge attribute | `Objstate`, `TrackedStructureComplete` | state indicators |
| Measure attribute | `<Name>(<UoMAttr>)` | `QtyToReceive(UoM)` |

---

## Pitfalls

- **`with Reference<X>Selector` needs `include fragment <X>Selector;` only when `<X>` is defined in that selector fragment.** Then include it in the client and projection headers. Otherwise the generated `Reference<X>Selector` already exists: the client's `-Base.client` defines one for every reference target in the projection (REFERENCE SUPPORT).
- **`<Entity>Selector` and `Reference<Entity>Selector` are generated** — the client's generated `-Base.client` defines `selector <Entity>Selector` for each entity and query in the projection, and `selector Reference<Entity>Selector` for each reference target. A new selector with one of these names fails to build. To change a generated selector, do what core does: `@Override` it (keeps the generated items and adds or changes yours) or `@Overtake` it (replaces it). For a second, different selector on the same entity, give it another name, such as `<Entity><Purpose>Selector`.
- **`set` on `editable = [false]` fields is silently ignored** unless the projection's attribute has `insertable = [true]`.
- **`lovswitch` replaces the field's implicit LOV** — only one `when` branch fires at a time. If no `when` matches, the field has no LOV.
- **`parent.Attr` only works inside a child list** (bound to an array). Using it in a group on the parent entity causes a build error.
- **`original.Attr` is only valid inside a `validate command`** — it holds the value before the current edit. It's null in regular `execute {}` blocks.
- **`component.global.VarName` reads/writes page-level global variables** — they persist for the page lifetime. Don't confuse with `variable VarName` which is local to a single command execution.
- **`#{...}` expressions run server-side** — use them only for arithmetic and date functions. Client-side boolean logic belongs in `[...]` expressions.
- **`translatable = true` on `set`** marks the string for extraction into the IFS translation system. Use for any user-visible message that should be translated.
- **`command clone` with `super;`** — `super;` must appear inside the overriding `execute {}`. Without it, the parent command logic is completely replaced.
- **A bound singleton needs an array:** `singleton X(SomeArray) bind Y;`. `singleton X bind Y;` generates, but the page fails when it loads ("Expected either [bindname] or [property] in binding."), because a singleton loads its own row. To show `Y`'s own record, use an array from the entity to itself on its full key. Core never binds a singleton without an array.
