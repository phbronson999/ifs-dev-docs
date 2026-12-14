# IFS Cust Developer Docs — Agent Guide

This folder is an Obsidian vault of IFS Cloud developer documentation for the Cust layer: the Marble language (client/projection/fragment), Base Server models, deployment, analytics, and common patterns. It's a download of the published site, so you can read it offline, search it with an AI agent, and keep your own notes alongside it.

## Skills

Agent skills are in `.claude/skills/`. Load the matching one before writing or editing:

- `marble-client`, `marble-projection`, `marble-fragment`: Marble syntax for `.client`, `.projection` and `.fragment` files.
- `marble-entity`, `marble-enumeration`, `marble-utility`: Base Server model files (`.entity`, `.enumeration`, `.utility`), which are XML on disk.
- `marble-plsql`, `marble-views-storage`: Cust-layer `.plsql`/`.plsvc` overrides and methods, and `.views`, `.storage` and `.cdb` database files.
- `vault-structure`: where a new note goes, which tags it needs, and how the section index Bases work.
- `obsidian-markdown`, `obsidian-bases`, `json-canvas`, `obsidian-cli`, `defuddle`: Obsidian formatting, Bases, canvases, the Obsidian CLI, and reading web pages as clean markdown.

The skills are plain markdown. If one is wrong, fix it.

## Writing conventions

- **Keep examples generic.** Use the `Cust` layer and `EXAMPLE` as the component name. Don't use company-specific prefixes or components, and don't use outdated names like `APPS8`.
- **Mark version-specific content.** The content was checked against **IFS Cloud 25R1 (25.1.16)**. Point out anything that might differ between releases, and don't present it as true for every version.
- **American spelling in prose** ("behavior", "color", "modeling"). Leave IFS identifiers, product names, and quoted IFS text unchanged (`StateCancelled`, `DELETE_BEHAVIOUR`).
- **Mark undocumented workarounds with `> [!experiment]`.** When something works but isn't IFS guidance, keep it next to the construct it bends, in a `> [!experiment] Found by Experiment: <title>` callout. Say what was done, what happened, and that it may not be the standard way.
- Use Obsidian-flavored markdown (wikilinks, callouts, frontmatter). Code fences for Marble use the `marble` language tag.
- Put new notes in the correct folder with the right tags so the section index Bases keep working (see `vault-structure`).

## Checking claims against real IFS code

Before writing or correcting a claim about IFS syntax or generated code, check it against real files: first your own customization workspace, then the IFS Core files for your release. Treat both as read-only.

**IFS Core code is the authority.** If a pattern is used in Core, it's valid and can be documented as the way to do it, even when IFS's written docs don't mention it. Mark something as unconfirmed only when you can't find it in Core or a workspace.

Model files (`.entity`, `.enumeration`, …) are stored as XML, so the text syntax shown in the docs rarely appears in them literally. Search for the XML element that stores it:

| Text syntax | XML |
|-------------|-----|
| `parentkey` / `key` | `<IS_PARENT_KEY>1` / `<IS_PRIMARY_KEY>1` on the attribute |
| `ENUMERATION(X)` / `LOOKUP(X)` | `<DATATYPE>ENUMERATION` or `LOOKUP` + `<ENUMERATION_NAME>X` |
| `/DERIVED` | `<IS_DERIVED>1` |
| `parent` / `viewreference` | `<IS_PARENT>1` / `<IS_VIEW_REFERENCE>1` on the association |
| `/CASCADE`, `/CUSTOM=(…)` | `<DELETE_BEHAVIOUR>` (+ `<DELETE_BEHAVIOUR_CUSTOM>`) |
| Association key `Ref(Attr)` | `<ATTRIBUTES>/<ASSOCIATION_ATTRIBUTE>/<NAME>` |
| `Attr in OtherRef` | same, plus `<REFERENCE_ALIAS>OtherRef` |
| `use Col [as Alias];` | `<USE_DEFINITIONS>/<USE_DEFINITION>/<COLUMN_NAME>` (+ `<COLUMN_ALIAS>`) |
| `DbReferenceKeys "A->B"` | `<DB_REFERENCE_KEYS>/<DB_REFERENCE_KEY>` |
| codegen properties (`DbCheckImplementation`, …) | `<CODE_GENERATION_PROPERTIES>/<CODE_GENERATION_PROPERTIES>/<DB_CHECK_IMPLEMENTATION>` etc. (UPPER_SNAKE of the property name) |

Don't copy proprietary IFS code into the notes verbatim. Generalize it into an example.
