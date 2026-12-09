---
title: Build Place Self-Service
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Solution Set Update
  - Change Language Set
  - Self Service Options
related:
  - '[[Deliveries to a Remote Use Place]]'
  - '[[Customization Development Flow]]'
---

# Build Place Self-Service

The Build Place has self-service options for changing what the solution contains. The two that matter before building anything are the **solution set** (which IFS components are active) and the **language set** (which translations are included). Both run as a job, end in a pull request to `master`, and then need a sanity build and a delivery to reach the Use Place.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Self Service Options](https://docs.ifs.com/techdocs/ale/en/020_build_studio/070_self_service_options/), checked in December 2026. Job progress for every option shows in the Build Place's **Jobs** table, with a link to the Azure DevOps pipeline run.

---

## Solution Set

The solution set lists the IFS components your organization has licensed and uses. It's stored as `solutionset.yaml` in both repositories, and decides which components are active when a delivery is installed (see [[Deliveries to a Remote Use Place#Solution Set]]).

A change starts with IFS sales: the solution set is updated in IFS's own systems first. Then, in the Build Place:

1. A Build Studio Admin chooses **Solution Set Update**, reviews the changed components, and chooses **Apply Update**.
2. The job commits the new solution set to the Customer Baseline repository and opens a pull request named "Merge Updated Solution Set" in the Customer Solution repository.
3. Someone with repository access (a Technician or Customer Solution Developer) checks and approves it, and it's merged to `master`.
4. Run a sanity build, test in an environment, and include the change in the next delivery to the Use Place.

During a release update, the solution set can also change from the release update view (**Solution Set Update**, after the update has been applied and until cut-over). The pull request ("Merge Updated Solution Set in RU") then targets `release-update` instead of `master`.

---

## Language Set

English is always included. To add or remove languages, a Technician:

1. Chooses **Change Language Set**, picks languages from the available list, and saves. Each change runs a job.
2. When the job finishes, opens a pull request to `master` and gets it approved and merged.
3. Runs a sanity build. This is required after a language change.
4. Includes the translation component in the next delivery.

Build Place environments are English only, so translations can only be checked after the delivery is installed in the Use Place. The languages are then installed there with Solution Manager (**Installing Languages**).

---

## Other Options

| Option | Who | Notes |
|--------|-----|-------|
| **Recreate Build Home** | Technician | Builds a complete Build Home and a "lite" delivery from a sanity tag. See [[Deliveries to a Remote Use Place#Recreate Build Home]]. Translations aren't included, so run the **Copy Translations** job afterwards if you need them. |
| **Extend Environment Lifespan** | Technician | Up to 45 days from when the environment was created. See [[Customization Development Flow#Topic Environments]]. IFS warns against applying service or release updates while DEV, topic, or QA environments are being kept alive, because of merge conflicts. |
| **User Management** | (view only) | Lists who has access to the Build Place, with their roles. Roles are granted in Admin Studio. |

---

## See Also

- [[Deliveries to a Remote Use Place]]: what `solutionset.yaml` does at install time
- [[Customization Development Flow]]: sanity builds and environments
- [[Service and Release Updates]]: changing the solution set during a release update
