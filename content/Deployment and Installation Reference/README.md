---
title: IFS Deployment and Installation Reference
publish: true
tags:
  - ifs-deployment
  - index
aliases:
  - Deployment and Installation
  - Deployment Reference
  - Installation Reference
related:
  - '[[Base Server Reference/README|IFS Base Server Reference]]'
---

# IFS Deployment and Installation Reference

Every IFS Cloud **component** — Base, Cust, Framework, ExtendedApplication, Product, Trans, or External — ships with a **profile file** that tells the build and installation tooling how to package, version, connect, and upgrade it. This section documents those profile files: their sections, their syntax, and the rules that govern how components move from one release to the next.

This is distinct from the [[Base Server Reference/README|Base Server Reference]] layer: Base Server documents *what a component contains* (entities, enumerations, PL/SQL). This section documents *how a component is declared, built, and deployed* — a concern that sits above and across every component type, not just Base Server ones.

---

## Notes in This Vault

### Profile Files

```base
filters:
  and:
    - file.hasTag("ifs-deployment/profile")
views:
  - type: table
    name: Profile Files
    order:
      - file.name
      - aliases
      - tags
    sort:
      - property: file.name
        direction: ASC
```

### Folder and File Structure

```base
filters:
  and:
    - file.hasTag("ifs-deployment/structure")
views:
  - type: table
    name: Folder and File Structure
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

- [[Component Deployment Profile File]] — the `deploy.ini` reference: sections, syntax, version/upgrade chains
- [[Component Folder and File Structure]] — the physical folder/file layout of a component checkout, including delivery-only folders like `server/reports/images/` and `server/lobby/`
- [[Base Server Reference/README|IFS Base Server Reference]] — the entities, enumerations, and PL/SQL that a deployed component owns
- [[Lifecycle Experience Reference/README|Lifecycle Experience Reference]] — the Build Place, deliveries, and the Use Place they're applied to
