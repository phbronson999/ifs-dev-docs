---
title: Dialog
publish: true
tags:
  - ifs-marble/client
  - ifs-marble/construct
aliases:
  - dialog declaration
  - dialog input
  - commandgroup
  - dialog Ok Cancel
related:
  - '[[Fragment]]'
  - '[[Structure]]'
  - '[[Group]]'
  - '[[Commands and Expressions]]'
---

# Dialog

A ==dialog== is a modal overlay in Aurena — a pop-up form the user completes before returning to the parent screen. Dialogs are almost always defined in [[Fragment|fragments]] (not directly in `.client` files) so they can be reused across multiple clients.

A dialog has:
- A data context: the [[Structure]] that holds its form data
- An `input(...)` clause: the parameters passed in by the caller when opening the dialog
- One or more `group` components that display the form fields
- A `commandgroup` containing OK, Cancel, and any other buttons

> [!abstract] Syntax
> ```marble
> dialog <DialogName> for <Structure> {
>    label = "<Dialog title>";
>    input(<Param1>, <Param2>, ...) {
>       command <InitCommandName>;    -- runs when dialog opens
>    }
>
>    group <GroupName>;               -- the form content
>    group <AnotherGroup>;            -- additional groups if needed
>
>    commandgroup <ButtonGroupName> {
>       command Ok;
>       command Cancel;
>       command <OtherCommandName>;
>    }
> }
> ```

---

## Keywords

| Keyword | Required | Description |
|---------|----------|-------------|
| `dialog` | Yes | Declares the dialog. Name referenced by [[Commands and Expressions|dlg commands]] and [[Navigator]] entries. |
| `for <Structure>` | Yes | The data container, a [[Structure]]. |
| `label` | No | Title bar text. |
| `input(<params>)` | No | Parameters passed in by the calling command. These become attributes in the structure. The block can contain a `command InitCommandName` that fires when the dialog opens. |
| `input this;` / `output this;` | No | Takes or returns the whole structure instead of a parameter list. See [[#Passing the Whole Structure with `this`]]. |
| `group <Name>` | No | A [[Group]] component shown in the dialog body. |
| `commandgroup <Name>` | No | A logical button bar. Contains one or more `command` declarations. |

---

## Example — Full Dialog with Input Parameters and Init Command

> [!example] Source: `ifs-example/shpord/model/shpord/AddIndirectClockingDialog.fragment`

```marble
dialog AddIndirectClockingDialog for AddIndirectClockingStructure {
   label = "New Indirect Labor Clocking";

   -- input: parameters the calling command passes when opening this dialog
   -- These become attributes in AddIndirectClockingStructure
   input(Company, EmployeeIdIn, ContractIn, StartTimeIn, CalledFromOtherComponent, CurrentEmployeeId, CurrentTeamId) {
      -- InitCommand runs immediately when the dialog opens (before user interaction)
      command InitCommand;
   }

   -- The form content comes from this group
   group AddIndirectClockingGroup;

   -- Standard button bar at the bottom of the dialog
   commandgroup ButtonCmdGroup {
      command Ok;
      command Cancel;
   }
}
```

---

## The `InitCommand` Pattern

An `InitCommand` (also written as `init command` in assistants) runs immediately when the dialog opens. It's used to:
- Pre-populate fields from the input parameters
- Fetch default values from the server via [[Function|functions]]
- Apply conditional initialization logic

```marble
command InitCommand for AddIndirectClockingStructure {
   execute {
      -- If no site was passed in, get the user's default site from the server
      if [ContractIn = null] {
         call FrameStartupUserIndirect() into Contract;
      }
      else {
         set Contract = ContractIn;       -- use the passed-in value
      }
      -- Initialize employee or team based on context
      if [CalledFromOtherComponent] {
         set EmployeeId = EmployeeIdIn;
         set StartTime = StartTimeIn;
         set FinishTime = StartTimeIn;
      }
      else {
         if [CurrentEmployeeId != null] {
            set EmployeeId = CurrentEmployeeId;
         }
         else {
            if [CurrentTeamId != null] {
               set TeamId = CurrentTeamId;
            }
         }
      }
   }
}
```

---

## The OK Command Pattern

The OK button command validates the required fields (via `enabled`) and calls the action that persists the dialog data:

```marble
command Ok for AddIndirectClockingStructure {
   label = "OK";
   -- enabled expression: OK is grayed out until all required fields have values
   enabled = [not(Contract = null or IndirectJobId = null or StartTime = null)];
   execute {
      -- Call the projection action with all required parameters
      call AddIndirectClocking(Company, EmployeeId, Contract, IndirectJobId,
         StartTime, FinishTime, WorkCenterNo, TeamId, CurrentEmployeeId,
         CurrentTeamId, ClockingNoteText);
      exit OK;    -- close the dialog with OK result (refreshes calling page)
   }
}
```

> [!note] `exit OK` vs `exit Cancel`
> `exit OK` closes the dialog and signals success — the caller's `ludependencies` are refreshed. `exit Cancel` (used in the Cancel command) closes without triggering a refresh.

---

## Opening a Dialog from a Command

A dialog is opened by a command on a list or page using the `dialog` keyword in the execute block:

```marble
command AddIndirectClockingCommand for SomeEntity {
   label = "Add Indirect Clocking";
   mode = SelectedRecords;
   execute {
      -- Open dialog, passing attributes from the selected row as input parameters
      dialog AddIndirectClockingDialog(Company, null, Contract, null, true, EmployeeId, null) {
         when OK {
            -- Optionally do something after dialog closes with OK
         }
         when CANCEL {
            -- Optionally handle cancel
         }
      }
   }
}
```

---

## Passing the Whole Structure with `this`

Instead of listing parameters, a dialog can take and return its whole structure. Inside the dialog, `this` is the structure the dialog is `for`:

- `input this;` fills the dialog from a structure variable passed by the caller.
- `output this;` hands the whole structure back to the caller's `into(...)` variable.

The caller declares a variable of the structure's type, passes it in, and receives it back:

```marble
command NewRequestCommand for ExampleRequest {
   label = "New Request";
   mode = Global;
   variable RequestVar Structure(NewRequestStructure);
   execute {
      set RequestVar.Company = context.Company;
      dialog NewRequestDialog(RequestVar) into(RequestVar) {
         when OK {
            call CreateRequest(RequestVar);
         }
      }
   }
}

dialog NewRequestDialog for NewRequestStructure {
   label = "New Request";
   input this;
   output this;
   group NewRequestGroup;
   commandgroup ButtonCmdGroup {
      command Ok;
      command Cancel;
   }
}
```

The action takes the structure as a single parameter in the projection:

```marble
action CreateRequest {
   initialcheck none;
   parameter Request Structure(NewRequestStructure);
}
```

- `this` is only used in the dialog's declarations. The caller always passes a named variable; `dialog X(this)` and `call SomeAction(this)` don't appear in IFS core.
- `input this;` can also take a block with an init command: `input this { command InitCommand; }`.
- To fill a structure variable from the current record or structure, use `copy this into <Var>;`. `copy <Var> into this;` copies the other way. See [[Commands and Expressions]].
- In 25R1 core, about 130 dialogs use `input this`, and a few also use `output this`. Most dialogs list their parameters instead.

---

## Patterns & Tips

> [!tip] Always Verify the `enabled` Condition on OK
> The OK command's `enabled` expression is the client-side gate before calling the action. Include checks for all fields marked `required = [true]` in the structure. If a required field is null and the user clicks OK anyway (bypassing the enabled check), the server will reject the call with an error.

> [!tip] Dialogs Belong in Fragments, Not Client Files
> Defining a dialog directly in a `.client` file means it can only be opened from that one client. If the same dialog might be useful from multiple screens, define it in a `.fragment` file and include the fragment wherever needed.

> [!warning] Input Parameters Must Match the Structure Attributes
> Every parameter in `input(Param1, Param2, ...)` must correspond to an attribute declared in the structure. A mismatch between the input parameter list and the structure attributes causes a build error.

> [!warning] Don't Confuse `command InitCommand` (in dialog) with `init command` (in assistant)
> Dialogs reference a named command in the `input { command InitCommandName; }` block. Assistants use a different syntax: `init command { execute { ... } }` inline. Don't mix the patterns.

---

## See Also

- [[Fragment]] — where dialogs are usually defined
- [[Structure]] — the data container for dialogs
- [[Group]] — the form content inside a dialog
- [[Commands and Expressions]] — `exit OK/Cancel`, `call`, `set`, `if/else`
- [[Fields and LOV]] — field and LOV declarations inside dialog groups
