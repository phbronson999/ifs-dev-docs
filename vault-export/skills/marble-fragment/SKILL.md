---
name: marble-fragment
description: Write and edit IFS Marble fragment files (.fragment). Use when creating or modifying reusable UI/data constructs: dialogs with their backing structures, LOV selector fragments, shared groups and commands. Covers the dual CLIENT FRAGMENTS / PROJECTION FRAGMENTS section structure and how includes wire both sides together.
---

# IFS Marble Fragment Skill

A `.fragment` file is the primary code-reuse unit in Marble. It contains two sections that the framework routes automatically when the fragment is included:

- **CLIENT FRAGMENTS** → merged into the `.client` that includes this fragment
- **PROJECTION FRAGMENTS** → merged into the `.projection` paired with that client

One `include fragment <Name>;` in a `.client` file imports both sections automatically.

---

## Common Workflows

### 1. Create a Dialog Fragment (the Standard Pattern)

A dialog fragment bundles the dialog UI, the data structure it operates on, and the server functions/actions it calls.

1. Write the header (fragment, component, layer, description)
2. In CLIENT FRAGMENTS: declare the `dialog`, its `command Ok`, `command Cancel`, `command InitCommand`, and `group`
3. In PROJECTION FRAGMENTS: declare the `structure` with all attributes and references, then the `function`s and `action`
4. Name the fragment after the dialog: `AddSomethingDialog.fragment`

### 2. Create an LOV Selector Fragment

A selector fragment exposes a query or entity as a LOV data source. It has no CLIENT FRAGMENTS section — just PROJECTION FRAGMENTS with the entity/query.

1. Write the header (fragment, component, layer)
2. Skip CLIENT FRAGMENTS entirely (or include the section header with a comment)
3. In PROJECTION FRAGMENTS: declare `query <Name> { from = ...; keys = ...; attribute ... }` 
4. Name the fragment `<Entity>Selector.fragment` by convention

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
| `layer` | Yes | `Core` for IFS base code; `Cust` for customer customizations. Cust fragments use `Ti` prefix and `-Cust` suffix. |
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

A selector fragment is the simplest fragment — it only has a PROJECTION FRAGMENTS section containing a query or entity that other projections reference for LOV lookups:

```marble
fragment UserAllowedSiteLovSelector;
component FNDBAS;
layer Core;

--------------------------- PROJECTION FRAGMENTS ----------------------------

query UserAllowedSiteLov {
   from = "user_allowed_site_pub";
   keys = Contract;
   attribute Contract Text {
      fetch = "contract";
   }
   attribute ContractDesc Text {
      fetch = "contract_desc";
   }
}
```

To use this selector in a client:
1. Add `include fragment UserAllowedSiteLovSelector;` to the client header
2. In the group: `lov ContractRef with ReferenceUserAllowedSiteLovSelector { ... }`
3. In the entity: `reference ContractRef(Contract) to UserAllowedSiteLov(Contract);`

The naming convention for the `with Reference<X>Selector` selector name is: strip the fragment name's "Selector" suffix, prepend "Reference". So `UserAllowedSiteLovSelector` fragment → `ReferenceUserAllowedSiteLovSelector` in the `with` clause.

---

## How Includes Wire Both Sections

```marble
MyDialog.client
  include fragment AddIndirectClockingDialog;
       │
       ├─ CLIENT FRAGMENTS → merged into MyDialog.client
       │     dialog, group, commands
       │
       └─ PROJECTION FRAGMENTS → merged into MyDialogHandling.projection
             structure, functions, action

MyDialog.client
  include fragment UserAllowedSiteLovSelector;
       │
       ├─ CLIENT FRAGMENTS → (empty for selector fragments)
       │
       └─ PROJECTION FRAGMENTS → merged into MyDialogHandling.projection
             query UserAllowedSiteLov
```

**Key rule**: `include fragment` in the `.client` file handles both sides. Do **not** add a separate `include fragment` in the `.projection` file unless the projection is used independently of any client.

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
| Cust fragment | `Ti<Feature>-Cust.fragment` | `TiTracebackConnections-Cust.fragment` |
| Structure name | `<DialogName>Structure` | `AddIndirectClockingStructure` |
| `with` clause selector | `Reference<EntityName>Selector` | `ReferenceUserAllowedSiteLovSelector` |
| Action name | PascalCase verb phrase | `AddIndirectClocking` |
| Function name | PascalCase, descriptive | `CalcMinutesIndirect`, `FrameStartupUserIndirect` |

---

## Pitfalls

- **The section dividers are not cosmetic** — `CLIENT FRAGMENTS` and `PROJECTION FRAGMENTS` are parse markers. The exact text must match; the compiler uses them to route constructs. Don't rename them.
- **`include fragment` in client = both sides** — you never need to add the same `include fragment` in both the client and projection. Doing so causes duplicate symbol errors at build.
- **`input(...)` parameter order matters** — the parameters listed in `input(P1, P2, ...)` must exactly match the arguments passed when opening the dialog with `dialog <Name>(P1, P2, ...)` in a command.
- **Functions called in `validate command` must be in PROJECTION FRAGMENTS** — if the function is missing from the fragment (or from an included fragment), the build fails silently at runtime.
- **`set` on `editable = [false]` attributes requires `insertable = [true]`** in the structure. Without it, `set` in an `InitCommand` is silently ignored.
- **LOV `with Reference<X>Selector` must have a corresponding `include fragment <X>Selector;`** in the client header — even if the selector is used inside a fragment group. The fragment's client code assumes the projection has the selector entity in scope.
