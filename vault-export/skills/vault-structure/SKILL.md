---
name: vault-structure
description: Place new documentation files in the correct IFS-Tech-Docs vault folder, apply the right tags, and keep the section index Bases working. Use when adding, moving, or reorganizing notes in this vault, or when unsure where a new topic belongs.
---

# IFS-Tech-Docs Vault Structure Skill

This vault documents the IFS Cloud development stack. All content is organized by **layer** (which part of the stack) and then by **depth** (how specific/nested within that layer), following an **outside-in** learning path: from "what kind of thing is this?" down to "what are the details?".

---

## Workflow: Adding a New Note

1. **Identify the layer** — which section of the vault does this belong to?
2. **Identify the depth** — which subfolder within that section?
3. **Apply the correct tag(s)** — one parent tag + one sub-tag (see Tag System below)
4. **Add wikilinks** — link to related notes using `[[Note Name]]`
5. **Place the file** — use the folder map below to confirm the path

---

## Vault Sections and Their Layers

```
IFS-Tech-Docs/
├── Marble Language Reference/    — Marble/PLVC language (Aurena UI + Projection API)
│   ├── README.md                 — section index (stays at root, never moved)
│   ├── Thinking in Marble.md     — mental model orientation (read first)
│   ├── Glossary.md               — definitions for every term in the vault
│   ├── Learn/                    — sequential tutorials (build something end-to-end)
│   │   └── Build Your First Screen.md
│   ├── Client/                   — .client and .fragment (UI layer)
│   │   ├── Property Index.md     — alphabetical reference of all client properties
│   │   ├── Overview/             — file structure, fragments, declaration rules
│   │   ├── Screens/              — pages, dialogs, assistants, navigator
│   │   ├── Layout/               — list, group, layout controls, card and sheet
│   │   ├── Controls/             — field controls, display, input, charts, data views
│   │   └── Concepts/             — commands, emphasis, search context
│   └── Projection/               — .projection and .fragment (API/data layer)
│       ├── Overview/             — file structure
│       ├── Entities/             — entity, entityset, virtual, query, structure
│       ├── Attributes/           — enumeration, references, attribute modifiers
│       └── Operations/           — action, function
│
├── Base Server Reference/        — PL/SQL, entities, enumerations (foundation layer)
│   ├── README.md                 — section index (stays at root, never moved)
│   ├── Constructs/               — model types (Entity, Enumeration, Utility, Overview Diagram)
│   └── Metadata/                 — annotations, flags, declaration rules
│
└── IFS Cloud Tech Docs/          — IFS product documentation (non-Marble topics)
```

---

## Client Folder Map (`Marble Language Reference/Client/`)

The Client layer is organized **outside-in**: understand the file format first, then the screen types, then how screens are laid out, then the individual controls, then cross-cutting concepts.

| Subfolder | Contains | Guiding question |
|-----------|----------|-----------------|
| `Overview/` | Client File Structure, Fragment, Declaration Order Rules | "What does a .client file look like?" |
| `Screens/` | Pages, Dialog, Assistant, Navigator | "What kind of screen am I building?" |
| `Layout/` | List, Group, Layout Controls, Card and Sheet | "How do I organize a screen's content areas?" |
| `Controls/` | Fields and LOV, Display Controls, Input Controls, Charts, Data Views, Utility Controls | "What individual pieces go inside each area?" |
| `Concepts/` | Commands and Expressions, Emphasis and Colors, Selector and Search Context | "How does behavior and styling work across everything?" |

**Decision guide for new Client notes:**
- Top-level file structure / file-format rules → `Overview/`
- A new screen type (page variant, dialog variant, new assistant pattern) → `Screens/`
- A container that holds other components (new layout pattern, a new list variant, card template) → `Layout/`
- An individual control users interact with or see (field variant, chart type, input widget) → `Controls/`
- A cross-cutting pattern or behavior (a new expression type, color system extension, search pattern) → `Concepts/`
- A consolidated alphabetical reference (like `Property Index.md`) → **Client root** (not a subfolder)
- A step-by-step tutorial or how-to guide → `Learn/`

---

## Projection Folder Map (`Marble Language Reference/Projection/`)

The Projection layer documents the server-side data contract that clients consume.

| Subfolder | Contains | Guiding question |
|-----------|----------|-----------------|
| `Overview/` | Projection File Structure | "What does a .projection file look like?" |
| `Entities/` | Entity, Entityset, Virtual, Query, Structure | "What data shapes exist?" |
| `Attributes/` | Enumeration, References and Arrays, Attribute Modifiers | "How are individual fields typed and related?" |
| `Operations/` | Action, Function | "What can the server do (read/write operations)?" |

**Decision guide for new Projection notes:**
- New file-format or header rule → `Overview/`
- A new entity type or data shape (e.g., a new kind of virtual) → `Entities/`
- Attribute-level detail (a new modifier, a new reference pattern) → `Attributes/`
- A server-callable operation (new action pattern, function variant) → `Operations/`

---

## Base Server Reference Folder Map (`Base Server Reference/`)

The Base Server layer documents PL/SQL entities, enumerations, and utilities that projections build on.

| Subfolder | Contains | Guiding question |
|-----------|----------|-----------------|
| `Constructs/` | Entity (Base Server), Enumeration (Base Server), Utility (Base Server), Overview Diagram | "What are the core model constructs?" |
| `Metadata/` | Attribute Control Flags, PL-SQL Annotations, Declaration Order Rules | "How do I annotate and read these constructs?" |

**README.md always stays at the section root** — it is the entry point index and must not be moved into a subfolder.

---

## Tag System

Every content note must have:
1. **A parent layer tag** (identifies which section it belongs to)
2. **A sub-type tag** (identifies what kind of note it is within that section)

| Section | Parent tag | Sub-type tags |
|---------|-----------|---------------|
| Client / Aurena UI | `ifs-marble/client` | `ifs-marble/construct` (a specific language construct), `ifs-marble/concept` (a cross-cutting idea) |
| Projection / API | `ifs-marble/projection` | `ifs-marble/construct` |
| Base Server model files | `ifs-base-server` | `ifs-base-server/model` (XML-backed model files) |
| Base Server source files | `ifs-base-server` | `ifs-base-server/source` (PL/SQL annotations, flags) |
| Section index (README) | parent section tag + `index` | — |

### Frontmatter template for a new Client note

```yaml
---
title: My New Control
publish: false
tags:
  - ifs-marble/client
  - ifs-marble/construct
aliases:
  - my control
  - alternate name
related:
  - "[[Related Note]]"
---
```

### Frontmatter template for a new Projection note

```yaml
---
title: My New Construct
publish: false
tags:
  - ifs-marble/projection
  - ifs-marble/construct
aliases:
  - alternate name
related:
  - "[[Related Note]]"
---
```

New notes default to `publish: false` — flip to `true` once you've deliberately decided the note is ready to be public.

---

## Section Index Tables (Bases)

Section README files list their notes with inline **Obsidian Bases** (a ` ```base ` code block), not Dataview. Bases is a core Obsidian feature, and the published Quartz site renders the same blocks as tables (the `bases-page` plugin), so the index works in both places. Don't add ` ```dataview ` blocks: they only work in Obsidian and show up as raw code on the site.

Filter by **tag**, not folder. Folder filters (`file.inFolder("…")`) break when files are reorganized into subfolders. `file.hasTag("a/b")` also matches nested tags (`a/b/c`).

Use this block, one per README subsection. Change the tag, and name the view after the heading above it:

````markdown
### Client Layer

```base
filters:
  and:
    - file.hasTag("ifs-marble/client")
views:
  - type: table
    name: Client Layer
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```
````

- If the README itself carries the section's tag, add `- file.name != "README"` under `and:` so it doesn't list itself.
- Changes made in Obsidian's Bases toolbar (sorting, column widths) are saved back into the block. That's fine to keep (e.g. a `columnSize:` entry).

When adding a new section index (README), always filter its Base by the tag it assigns to its content files.

---

## Naming Conventions

| Rule | Example |
|------|---------|
| Title Case for file names | `Display Controls.md`, `Emphasis and Colors.md` |
| Descriptive over generic | `Input Controls.md` not `inputs.md` |
| No numbered prefixes | Use subfolders for ordering, not `01-Pages.md` |
| README.md always lowercase | `README.md` for section index files |
| Plural for category files | `Display Controls` (covers badge + boolean + ...) |
| Singular for single-construct files | `Entity.md`, `Action.md` |

---

## Adding a New Top-Level Section

If a new major IFS layer needs its own section (e.g., a `.plsvc` Service Layer reference):

1. Create the folder under `IFS-Tech-Docs/`
2. Create `README.md` at the root with a tag-based Base (see Section Index Tables above)
3. Design the subfolder hierarchy using the same outside-in principle
4. Choose new tags: `ifs-<layer>` parent + `ifs-<layer>/<type>` sub-tags
5. Update the `Marble Language Reference/README.md` See Also section to link the new section

---

## Publishing to the Public Site

A subset of this vault is published to a public GitHub Pages site (`ifs-dev-docs`, a sibling repo under `TI_BI\Git\`), built with Quartz. Publishing is opt-in per note: a note only goes public if its frontmatter has `publish: true` — new notes default to `publish: false` (see the frontmatter templates above). To push vault updates live, run `npm run sync` from `ifs-dev-docs`, review the diff, then commit and push — see `ifs-dev-docs/README.md`.

**Never published:** `IFS Cloud Tech Docs/` (faithful copies of IFS pages) and `Projects/` (internal project work). Keep every note there at `publish: false`, and don't add either folder to the site's `sync.config.json`.

## Checklist for Any New Note

- [ ] File placed in the correct subfolder (not dumped at a section root)
- [ ] Frontmatter has `title`, `publish` (`true`/`false`), `tags` (parent + sub), and `aliases`
- [ ] At least one `related` wikilink to a neighboring note
- [ ] If it's a construct: has a Syntax callout block, Keywords table, at least one Example, and a See Also section
- [ ] If it references another language/framework: has a "Compare to" callout
- [ ] The section README Base filters with `file.hasTag("…")`, not by folder
