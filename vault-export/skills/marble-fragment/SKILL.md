---
name: marble-fragment
description: Write and edit IFS Marble fragment files (.fragment). Use when creating or modifying reusable UI/data constructs: dialogs with their backing structures, LOV selector fragments, shared groups and commands. Covers the dual CLIENT FRAGMENTS / PROJECTION FRAGMENTS section structure and how includes wire both sides together.
---

# IFS Marble Fragment Skill

A `.fragment` file is the primary code-reuse unit in Marble. It contains two sections that the framework routes automatically when the fragment is included:

- **CLIENT FRAGMENTS** → merged into the `.client` that includes this fragment
- **PROJECTION FRAGMENTS** → merged into the `.projection` that includes this fragment

Add the same `include fragment <Name>;` to both the `.client` and its `.projection`. The client's include doesn't bring the PROJECTION FRAGMENTS section into the projection.

---

## Common Workflows

### 1. Create a Dialog Fragment (the Standard Pattern)

A dialog fragment bundles the dialog UI, the data structure it operates on, and the server functions/actions it calls.

1. Write the header (fragment, component, layer, description)
2. In CLIENT FRAGMENTS: declare the `dialog`, its `command Ok`, `command Cancel`, `command InitCommand`, and `group`
3. In PROJECTION FRAGMENTS: declare the `structure` with all attributes and references, then the `function`s and `action`
4. Name the fragment after the dialog: `AddSomethingDialog.fragment`

### 2. Create an LOV Selector Fragment

A selector fragment exposes a query (occasionally an entity) as a LOV data source, together with the selector and card the LOV uses.

1. Write the header (fragment, component, layer)
2. In CLIENT FRAGMENTS: `@Overtake` the generated `selector Reference<Query>Selector` to set its items, and usually add a `card` for the LOV preview
3. In PROJECTION FRAGMENTS: declare `query <Query> { from = ...; lu = ...; keys = ...; attribute ... }`, with `lovcolumn = [true]` on the attributes the LOV shows
4. Name the fragment `<Query>Selector.fragment` by convention

### 3. Add a Parameter to a Dialog

1. Add the attribute to the `structure` in PROJECTION FRAGMENTS
2. Add the parameter to the `input(...)` list in the `dialog` declaration in CLIENT FRAGMENTS
3. If the parameter is passed to a function or action, add it to the function/action's `parameter` list too
4. If an `init command` should receive it, set it via `set <Attr> = <Param>;` inside `execute`

### 4. Add a Validate Command to a LOV or Field

Inside the relevant `group` in CLIENT FRAGMENTS:

```marble
lov <RefName> with Reference<X>Selector {
   validate command {
      execute {
         if [<Attr> != null] {
            call <FunctionName>(<args>) into <ResultAttr>;
         }
         else {
            set <ResultAttr> = null;
         }
      }
   }
}
```

The function must be declared in PROJECTION FRAGMENTS.

---

## File Structure

```marble
fragment <FragmentName>;
component <COMPONENT>;
layer <Core|Cust>;
description "<Human readable description>";

----------------------------- CLIENT FRAGMENTS ------------------------------

-- UI constructs consumed by any .client that includes this fragment

dialog <DialogName> for <StructureOrVirtual> {
   label = "<Dialog title>";
   input(<Param1>, <Param2>) {
      command InitCommand;
   }
   group <GroupName>;
   commandgroup ButtonCmdGroup {
      command Ok;
      command Cancel;
   }
}

command Ok for <StructureOrVirtual> {
   label = "OK";
   enabled = [<not-null-check>];
   execute {
      call <ActionName>(<params>);
      exit OK;
   }
}

command Cancel for <StructureOrVirtual> {
   execute {
      exit CANCEL;
   }
}

command InitCommand for <StructureOrVirtual> {
   execute {
      if [<ParamIn> = null] {
         call <DefaultFunction>() into <Attr>;
      }
      else {
         set <Attr> = <ParamIn>;
      }
   }
}

group <GroupName> for <StructureOrVirtual> {
   label = "";
   lov <RefName> with Reference<Entity>Selector {
      size = Medium;
      description = <RefName>.<DescAttr>;
      validate command {
         execute {
            call <Func>(<args>) into <Result>;
         }
      }
   }
   field <Attr> {
      size = FullWidth;
      multiline = true;
   }
}

--------------------------- PROJECTION FRAGMENTS ----------------------------

-- Data constructs consumed by the .projection paired with the including client

structure <StructureName> {
   attribute <Attr1> Text {
      maxlength = 20;
      required = [true];
      format = uppercase;
   }
   attribute <Attr2> Boolean;
   attribute <ReadOnlyAttr> Text {
      editable = [false];
      insertable = [true];
   }
   reference <RefName>(<Key>) to <TargetLov>(<Key>) {
      label = "<label>";
   }
}

function <FunctionName> <ReturnType>;

function <FunctionName> <ReturnType> {
   parameter <Param1> Text;
   parameter <Param2> Timestamp;
}

action <ActionName> {
   initialcheck <SecurityCheck>(<Key>);
   ludependencies = Lu1, Lu2;
   parameter <Param1> Text;
   parameter <Param2> Number;
}
```

---

## Header Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `fragment` | Yes | Names the fragment. Must match the filename without `.fragment`. |
| `component` | Yes | IFS component code. |
| `layer` | Yes | `Core` for IFS base code; `Cust` for customer customizations. Cust files end in `-Cust`; new ones get a prefix such as `C` (see [[Customization Naming]]). |
| `description` | No | Human-readable description shown in Developer Studio. |

---

## CLIENT FRAGMENTS Constructs

### `dialog`

```marble
dialog <DialogName> for <StructureOrVirtual> {
   label = "<Dialog window title>";

   -- Optional: parameters passed in when dialog opens
   input(<Param1>, <Param2>) {
      command InitCommand;        -- runs on dialog open to set defaults
   }

   group <GroupName>;             -- references group declared elsewhere in fragment

   commandgroup ButtonCmdGroup {
      command Ok;
      command Cancel;
   }
}
```

### `command Ok`

```marble
command Ok for <StructureOrVirtual> {
   label = "OK";
   enabled = [not(<RequiredField> = null or <OtherField> = null)];
   execute {
      call <ActionName>(<Param1>, <Param2>, <Param3>);
      exit OK;
   }
}
```

The `enabled` guard prevents saving before required fields are filled. Mirror the `required` fields from the structure.

### `command InitCommand`

```marble
command InitCommand for <StructureOrVirtual> {
   execute {
      -- Set fields that were passed in as input params:
      if [<ParamIn> = null] {
         call <DefaultLookupFunction>() into <Attr>;
      }
      else {
         set <Attr> = <ParamIn>;
      }
      -- Fields the user must not change directly:
      set <ReadOnlyDerivedAttr> = <ParamIn>;
   }
}
```

### `group`

```marble
group <GroupName> for <StructureOrVirtual> {
   label = "";          -- empty string suppresses the section header inside a dialog

   lov <RefName> with Reference<TargetEntity>Selector {
      size = Medium;
      description = <RefName>.<DescAttr>;
      editable = [<DependentField> != null];
      initialfocus = [true];
      validate command {
         execute {
            if [<Attr> != null] {
               call <FunctionName>(<Attr>, <OtherAttr>) into <ResultAttr>;
            }
            else {
               set <ResultAttr> = null;
            }
         }
      }
   }

   field <Attr>;
   field <Attr> {
      editable = [Objstate = "Open"];
      size = FullWidth;
      multiline = true;
   }
}
```

---

## PROJECTION FRAGMENTS Constructs

### `structure`

```marble
structure <Name> {
   attribute <Attr> Text {
      maxlength = <n>;
      required = [<expr>];
      editable = [<expr>];
      insertable = [true];     -- allows set commands to write to editable=[false] fields
      format = uppercase;
   }
   attribute <Attr> Timestamp {
      required = [true];
   }
   attribute <Attr> Boolean;
   reference <RefName>(<Key>) to <TargetLov>(<Key>);
   reference <RefName>(<Key>) to <TargetLov>(<Key>) {
      label = "Override label";
   }
}
```

### `function`

```marble
-- No parameters:
function <FunctionName> Text;

-- With parameters:
function <FunctionName> Number {
   parameter Company Text;
   parameter EmployeeId Text;
   parameter StartTime Timestamp;
   parameter FinishTime Timestamp;
}
```

The return type is a Marble data type. Functions are called with `call <Func>(<args>) into <ResultAttr>;` in execute blocks.

### `action`

```marble
action <ActionName> {
   initialcheck <SecurityFn>(<Key>);    -- security gate before execution
   ludependencies = Lu1, Lu2;           -- client cache refresh after action
   parameter Company Text;
   parameter EmployeeId Text;
   parameter StartTime Timestamp;
}
```

---

## LOV Selector Fragment Pattern

A selector fragment holds a query (occasionally an entity) that other projections reference for LOV lookups. Core writes almost all of them (about 2,300 in 25.1.16) with both sections: the query in PROJECTION FRAGMENTS, and in CLIENT FRAGMENTS an `@Overtake` of the generated `Reference<Query>Selector`, usually with a card:

```marble
fragment UserAllowedSiteLovSelector;
component MPCCOM;
layer Core;

----------------------------- CLIENT FRAGMENTS ------------------------------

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

To use this selector in a client:
1. Add `include fragment UserAllowedSiteLovSelector;` to the client header and the projection header
2. In the group: `lov ContractRef with ReferenceUserAllowedSiteLovSelector { ... }`
3. In the projection entity: `reference ContractRef(Contract) to UserAllowedSiteLov(Contract);`

The selector name in the `with` clause is `Reference<Query>Selector`, after the reference target: query `UserAllowedSiteLov` → `ReferenceUserAllowedSiteLovSelector`.

---

## How Includes Wire Both Sections

```marble
AddIndirectClockingDialog.fragment
       │
       ├─ CLIENT FRAGMENTS → merged into MyDialog.client
       │     dialog, group, commands         (include fragment AddIndirectClockingDialog;)
       │
       └─ PROJECTION FRAGMENTS → merged into MyDialogHandling.projection
             structure, functions, action    (include fragment AddIndirectClockingDialog;)

UserAllowedSiteLovSelector.fragment
       │
       ├─ CLIENT FRAGMENTS → merged into MyDialog.client
       │     selector, card                  (include fragment UserAllowedSiteLovSelector;)
       │
       └─ PROJECTION FRAGMENTS → merged into MyDialogHandling.projection
             query UserAllowedSiteLov        (include fragment UserAllowedSiteLovSelector;)
```

**Key rule**: put the `include fragment` line in both the `.client` and the `.projection`. Each file takes only its own section.

---

## Section Dividers

```marble
----------------------------- CLIENT FRAGMENTS ------------------------------
--------------------------- PROJECTION FRAGMENTS ----------------------------
```

These two dividers are mandatory — the Marble compiler uses them to identify which section each construct belongs to.

---

## Naming Conventions

| Artifact | Convention | Example |
|----------|-----------|---------|
| Dialog fragment | `<DialogName>Dialog.fragment` | `AddIndirectClockingDialog.fragment` |
| LOV selector fragment | `<EntityName>Selector.fragment` | `UserAllowedSiteLovSelector.fragment` |
| Cust fragment | `<Prefix><Feature>-Cust.fragment` | `CExampleConnections-Cust.fragment` |
| Structure name | `<DialogName>Structure` | `AddIndirectClockingStructure` |
| `with` clause selector | `Reference<EntityName>Selector` | `ReferenceUserAllowedSiteLovSelector` |
| Action name | PascalCase verb phrase | `AddIndirectClocking` |
| Function name | PascalCase, descriptive | `CalcMinutesIndirect`, `FrameStartupUserIndirect` |

---

## Pitfalls

- **The section dividers are not cosmetic** — `CLIENT FRAGMENTS` and `PROJECTION FRAGMENTS` are parse markers. The exact text must match; the compiler uses them to route constructs. Don't rename them.
- **A fragment isn't deployed on its own** — its code is deployed with each projection and client that includes it. Deploying a fragment from Developer Studio deploys all of them. In a deploy list, name the projections and clients, not the fragment (checked on 25R1).
- **`input(...)` parameter order matters** — the parameters listed in `input(P1, P2, ...)` must exactly match the arguments passed when opening the dialog with `dialog <Name>(P1, P2, ...)` in a command.
- **Functions called in `validate command` must be in PROJECTION FRAGMENTS** — if the function is missing from the fragment (or from an included fragment), the build fails silently at runtime.
- **`set` on `editable = [false]` attributes requires `insertable = [true]`** in the structure. Without it, `set` in an `InitCommand` is silently ignored.
- **LOV `with Reference<X>Selector` needs `include fragment <X>Selector;` only when `<X>` (the reference target query or entity) is defined in that selector fragment** — then include it in the client and projection headers, even if the LOV is inside a fragment group. Otherwise the generated `Reference<X>Selector` already exists: the including client's `-Base.client` defines one for every reference target in the projection.
- **Don't declare a new `<Entity>Selector` or `Reference<Entity>Selector`** — the including client's generated `-Base.client` already defines both (the first for each entity and query in the projection, the second for each reference target), so a new one with either name fails to build. `@Override` the generated selector to add or change items, or `@Overtake` it to replace it, as core does. A second, different selector on the same entity needs another name, such as `<Entity><Purpose>Selector`.
