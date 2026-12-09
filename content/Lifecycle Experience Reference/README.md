---
title: IFS Lifecycle Experience Reference
publish: true
tags:
  - ifs-lifecycle
  - index
aliases:
  - Lifecycle Experience
  - Build Place Reference
  - LEC Reference
related:
  - '[[Deployment and Installation Reference/README|Deployment and Installation Reference]]'
---

# IFS Lifecycle Experience Reference

The IFS Lifecycle Experience is how an IFS Cloud solution moves from development to production. You build and test customizations in the **Build Place**, package them as **deliveries**, and apply those deliveries to the **Use Place**, where the production and test environments run. The Lifecycle Experience Center (LEC) is the web portal for all of it.

This section covers the Build Place side of that process. The [[Deployment and Installation Reference/README|Deployment and Installation Reference]] covers the files that decide how each component is packaged and installed. The two are closely tied, but they're separate steps.

Where the Use Place runs changes part of the process, so notes that only apply to one hosting option are split into folders:

- `Remote/`: the customer hosts the Use Place (IFS calls this the "Remote" residency option).
- `Managed/`: IFS hosts the Use Place (the "Cloud" residency option).

---

## Notes in This Vault

### Overview

```base
filters:
  and:
    - file.hasTag("ifs-lifecycle/overview")
views:
  - type: table
    name: Overview
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

### Build Place

```base
filters:
  and:
    - file.hasTag("ifs-lifecycle/build-place")
views:
  - type: table
    name: Build Place
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
    columnSize:
      note.aliases: 659
      note.tags: 292
```

### Remote Use Place

```base
filters:
  and:
    - file.hasTag("ifs-lifecycle/remote")
views:
  - type: table
    name: Remote Use Place
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

### Managed (Cloud) Use Place

```base
filters:
  and:
    - file.hasTag("ifs-lifecycle/managed")
views:
  - type: table
    name: Managed (Cloud) Use Place
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

---

## See Also

- [[Lifecycle Experience Overview]]: the Build Place, Use Place, studios, roles, and lifecycle
- [IFS Lifecycle Experience documentation](https://docs.ifs.com/techdocs/ale/en/)
- [[Deployment and Installation Reference/README|Deployment and Installation Reference]]
