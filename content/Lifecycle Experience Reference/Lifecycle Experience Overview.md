---
title: Lifecycle Experience Overview
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/overview
aliases:
  - Build Place
  - BuildPlace
  - Use Place
  - Lifecycle Experience Center
  - LEC
  - ALE
related:
  - '[[Remote Use Place]]'
  - '[[Managed Cloud Use Place]]'
  - '[[Component Deployment Profile File]]'
---

# Lifecycle Experience Overview

The ==Lifecycle Experience Center== (LEC) is IFS's portal for managing an IFS Cloud solution through its lifecycle: setting up the Build Place, developing and testing customizations, creating deliveries, and applying service and release updates. IFS describes the LEC as the main entry point to the IFS Lifecycle Experience.

> [!info] Source and version
> From the [IFS Lifecycle Experience documentation](https://docs.ifs.com/techdocs/ale/en/), checked in December 2026 (documentation build Nexus-1.24.0). The LEC is a hosted service that changes independently of IFS Cloud releases, so screens and features may differ from what's described here.

---

## Build Place and Use Place

| Term | Meaning |
|------|---------|
| **Build Place** | Where the customer solution is developed and built. IFS describes it as Azure DevOps Services, Azure resources, and the LEC together. Each Build Place starts from the purchased IFS Cloud version and the requested solution set. |
| **Use Place** | Where the solution runs: the production, test, and configuration environments that deliveries are applied to. IFS creates it when the customer chooses the Cloud residency option. Otherwise the customer hosts it (Remote). |
| **Build Home** | The folder of source code and build files for a Build Place environment. |
| **Delivery** | A package of changes created in the Build Place and applied to the Use Place. The first one (the initial delivery) is the baseline for the rest. Deliveries can only be applied in incremental order. |
| **Sanity build** | A build of the solution's `Master` branch. A stable sanity tag is what a delivery is created from. |

Every customer has a Build Place. The residency option decides who runs the Use Place, and so how deliveries get there:

| | Remote | Cloud (managed) |
|---|---|---|
| Who hosts the Use Place | The customer | IFS |
| How a delivery is applied | Download it from the Deliveries section of the Build Place and apply it yourself. The scripts, artifacts, and runtime repository information for setting up the remote Use Place are under **Manage Deployments**. | Through LEC **Environment Studio**, for delivery packages created for 25R2 or later. Packages created in 25R1 or earlier go through the CSM Portal. |
| Notes | [[Remote Use Place]] | [[Managed Cloud Use Place]] |

---

## Repositories and Branches

The Build Place keeps the solution in Azure DevOps Git repositories:

- **Customer Solution repository:** your customizations and configurations. `Master` is the main branch; developers work on topic branches, and changes reach `Master` only through pull requests (see [[Customization Development Flow#Pull Requests]]).
- **Customer Baseline repository:** tracks which IFS core release and service update the Build Place is on. It holds only `fndbas/source/version.txt`, `fndbas/solutionset.yaml`, and `translationusage.json`, not the core code itself (developers get that from the core code zip; see [[Customization Development Flow#IFS Developer Studio]]). It's read-only.

> [!note] 22R2 and later only
> The Lifecycle Experience notes describe Build Places on 22R2 or later, where the Customer Solution repository holds only customer-specific code. Earlier releases worked differently. For those, see the [IFS Lifecycle Experience documentation](https://docs.ifs.com/techdocs/ale/en/).

---

## Build Place Environments

- **Topic environment (TOP):** built from a topic branch, to test a change before it's merged to `Master`. It lasts 7 days by default and can be extended up to 45.
- **Baseline environment (BAS):** built from a service update tag, for support investigations.
- A Build Place has 2 environments by default, up to 6 if more are bought. Environments shut down daily, and database access needs the VPN.

---

## Studios

The LEC is split into studios:

| Studio | Used for |
|--------|----------|
| **Admin Studio** | Granting and revoking user roles. Customer Admins only. |
| **Access Studio** | Security tasks: service authentication, users, and identity providers. |
| **Build Studio** | The Build Place: developing, configuring, and delivering the solution, applying service updates, and Release Update Studio. |
| **Environment Studio** | Use Place environments hosted by IFS: delivery scheduling, cloning, scheduled activities, and the maintenance window. Cloud customers only. |
| **Insight Studio** | Reports: usage, audit, IFS.ai token consumption, authentication response times, database tier, and scalability. The reports come from IFS's monitoring of environments it hosts. IFS doesn't monitor remote installations, so the usage report isn't available for them. |
| **Entitlement Studio** | The entitlements available to the customer organization. FedRAMP and IFS Cloud Kaname customers only. |

---

## Roles

| Role | Can do |
|------|--------|
| **Customer Admin** | Assign and revoke roles in Admin Studio, including Environment Studio Admin. |
| **Technician** | The highest role. The only one that can create and delete deliveries, create a Build Home, run manual sanity builds, and do initial setup and the release update cut-over. Has access to the Azure DevOps repositories and the VPN. |
| **Customer Solution Developer** | Access to the Azure DevOps repositories and the VPN profile. |
| **Build Studio Admin** | Build Studio administration (previously called User Admin). |
| **Environment Studio Admin** | Needed for any Environment Studio feature. |
| **Report Studio Admin** | Insight Studio reports. |

Every role can approve and download deliveries.

---

## The Lifecycle

1. **Set up the Build Place.** IFS onboards and activates the Build Place, and the customer's primary and secondary contacts become Customer Admins. A Technician then sets the mode of implementation: New or Re-implementation runs the initial sanity build and creates the initial delivery, which can take up to 4 hours. (The Upgrade mode, which recreates the Build Home, is listed as currently not available.) Choosing the wrong mode needs a manual repair by IFS. Licenses: only Technicians and Developers need one, and a Build Place comes with 15.
2. **Develop.** Work on a topic branch, test in a topic environment, and merge to `Master` through a pull request.
3. **Build.** A sanity build of `Master` produces a stable sanity tag.
4. **Deliver.** A Technician orders a delivery from that tag: a normal delivery, or a corrective delivery that fixes one already deployed in the Use Place.
5. **Apply.** Apply the delivery to the Use Place, in order. See the table above for Remote and Cloud.
6. **Update.** Apply service updates, and take release updates through Release Update Studio. Both require uplifting the Customer Solution repository.

---

## See Also

- [[Remote Use Place]]: what differs when the customer hosts the Use Place
- [[Managed Cloud Use Place]]: what differs when IFS hosts the Use Place
- [[Component Deployment Profile File]]: how each component declares its installation
- [IFS Lifecycle Experience documentation](https://docs.ifs.com/techdocs/ale/en/)
