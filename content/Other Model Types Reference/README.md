---
title: Other Model Types Reference
publish: true
tags:
  - ifs-other-models
  - index
aliases:
  - Other Model Types Reference
related:
  - '[[Marble Language Reference/README|IFS Marble Language Reference]]'
  - '[[Base Server Reference/README|IFS Base Server Reference]]'
  - '[[Analytics Reference/README|Analytics Reference]]'
---

# Other Model Types Reference

Developer Studio's **New Model** menu has far more entries than the Client/Projection/Base-Server/Analytics layers documented elsewhere in this vault. This section catalogs the remaining ones: some have real, documented Marble grammar; several confirmed-real menu items have **no** indexed grammar at all, meaning they're almost certainly XML- or visual-editor-only model types (the same situation as `Entity Model`/`Entity Overview Diagram` in `Base Server Reference`).

> [!info] How "confirmed" vs "unconfirmed" was determined
> Marble's grammar server reads from a fixed local folder of `.llm` files, one per language. Every language abbreviation below was checked directly against that folder (and several plausible name variants, e.g. `Scheduling` vs `Schedulingmodel`) — "no grammar found" means no matching folder exists under any reasonable name, not that the search was shallow.

## Notes With Real Grammar

```base
filters:
  and:
    - file.hasTag("ifs-other-models/confirmed")
views:
  - type: table
    name: Notes With Real Grammar
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

## Notes With No Grammar Found (Confirmed Real in Developer Studio, Undocumented Here)

```base
filters:
  and:
    - file.hasTag("ifs-other-models/unconfirmed")
views:
  - type: table
    name: "Notes With No Grammar Found (Confirmed Real in Developer Studio, Undocumented Here)"
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

## Other Menu Items Noticed But Not Yet Investigated

Seen in the Developer Studio New Model menu but not pursued in this pass — no Marble grammar found under any obvious abbreviation, and not yet researched further: **Report Model**, **Javaclient Model**, **BizAPI Model**, **Client Package Model**, **Cloud Package Model**, **Component Model**. Ask for these specifically if you want them added.

## See Also

- [[Analytics Reference/README|Analytics Reference]] — Lobby and Tabular Model DSLs
- [[Marble Language Reference/README|IFS Marble Language Reference]] — Client/Projection/Fragment
- [[Base Server Reference/README|IFS Base Server Reference]] — Entity/Enumeration/Utility, and why some model types are XML-only with no text grammar
