---
title: Service and Release Updates
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Service Update
  - Release Update
  - Release Update Studio
  - Impact Analysis
  - Upliftment
related:
  - '[[Lifecycle Experience Overview]]'
  - '[[Customization Development Flow]]'
  - '[[Deliveries to a Remote Use Place]]'
---

# Service and Release Updates

IFS updates reach a customer solution in two ways:

- A ==service update== (SU) is an incremental update within a release. It's applied in the Build Place, merged into the customer solution, and then delivered like any other change.
- A ==release update== (RU) moves the solution to a new release. It runs in a separate **Release Update** view, on its own branches, alongside normal Build Place work, until a final cut-over.

Both have to be merged with your customizations in the Customer Solution repository. This note covers a Build Place **with customizations**.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Applying Service Updates](https://docs.ifs.com/techdocs/ale/en/020_build_studio/060_applying_service_updates/) and [Release Update Process](https://docs.ifs.com/techdocs/ale/en/020_build_studio/080_release_update_studio/), checked in December 2026.

---

## Service Updates

The Build Place shows a banner when the solution is three or more service updates behind. IFS recommends keeping up, to avoid compatibility issues with the middle tier.

### Applying a Service Update

Commit or merge any pending customizations first, to avoid merge conflicts. Then, in **Build Studio**, choose the Build Place and **Service Update**. The dialog has three steps:

1. **Apply to Baseline.** Pick the target service update and choose **Apply**. The Customer Baseline repository gets the update. Follow the job under **Jobs**.
2. **Impact Analysis.** Shows which of your customizations the update affects.
3. **Apply to Solution.** Creates a topic branch (for example `topic/automation/SU-<service update version>`) with the new `fndbas/source/version.txt`.

Then, on that branch:

1. Pull the branch and make the changes the impact analysis found.
2. Test in a [[Customization Development Flow#Topic Environments|topic environment]].
3. Open a pull request to `master` with a meaningful description (it appears in the delivery report), merge it, and delete the branch.
4. Check the solution's version under **Repository Information**, run a sanity build, and create a [[Deliveries to a Remote Use Place|delivery]].

> [!tip] Keeping a customized non-layered file
> To keep your version of a customized non-layered file, make a trivial edit to it on the service update branch (for example, add a newline). Otherwise the service update overwrites it.

If the update now includes a core fix you'd committed as a temporary fix, remove those core files from the Customer Solution repository.

A service update applied to the Solution can be reverted, but only before a sanity build is ordered. It goes back to the last applied update. An update applied to the Baseline can't be reverted.

A Build Place with no customizations (`master` holds only `version.txt`, `solutionset.yaml`, and `translationusage.json`) applies the Baseline, Solution, and sanity build in one step that takes several hours.

### Non-Layered Files

Files that can't be layered, such as `deploy.ini`, `.rdf` reports, and solution set files, need special handling when they're customized, or when they're core files committed as a temporary fix. Use the **IFS Update Analyzer** (from the IFS Developer Portal):

- Filter with **Impacted Only** and the **Core** layer, then **Copy files to workspace folder** to bring in the new versions, or
- Set up an external merge tool and use **Open External Merge Tool** to merge your changes into the new version.

---

## Release Updates

Before starting, the Build Place and Use Place must be on 21R1 SU5 or later. The Release Update view shares the Build Place's environment quota, and IFS strongly recommends pausing other Build Place work during a release update.

| Step | What happens |
|------|--------------|
| 1. Impact Analysis | Run before the update to see how customizations are affected. Takes more than 30 minutes. See below. |
| 2. Request Release Update | Choose the target release and request it. This creates a sales quotation, and the customer works through it with their IFS Customer Success Manager. The quotation has to be won before you can apply the update to the Baseline. |
| 3. Apply to Baseline | Pick the baseline delivery (the last approved one by default) and a target service update. IFS creates parallel release update branches in both repositories and runs a baseline build. |
| 4. Upliftment preparation | A topic branch is created at the new version. Name it following the `topic-ru/` naming standard and note the name. |
| 5. Apply to Solution and uplift | On that branch, copy `translationusage.json` and `solutionset.yaml` from the baseline and add back your custom components. Then uplift the customizations (Developer Studio, plus the Update Analyzer for non-layered files) and test. Check that `fndbas/source/version.txt` shows the target version. One developer opens a pull request to `release-update`, not `master`, and merges it with **Merge (no fast forward)**. Never rebase onto `release-update`; pull it into the topic branch instead. |
| 6. Environments | Baseline environments (core only, to compare core and customization defects) and topic environments from `topic-ru/` branches. Both use the Build Place quota. A baseline environment can only be ordered from the initial service update tag. |
| 7. Sanity builds | Build the release update branch. Tags are `san-ru-<Unix timestamp>-OK` or `-FAILED`. A sanity build won't start if `solutionset.yaml` differs between the two repositories' release update branches. Don't revert release update commits. |
| 8. Release update deliveries | Ordered in the Release Update view from a `san-ru-...-OK` tag. The first one raises the major version (`A`). Corrective deliveries aren't supported. Never delete delivery tags. |
| 9. Deploy | Approve the delivery and apply it to the Use Place. Bring the configuration, UAT, and production environments to the same delivery. |
| 10. Test data update | Only with Test Data Management (23R2 and later). |
| 11. Complete Release Update | The cut-over, below. |

> [!warning] A pull request merged with conflicts breaks the release update
> If a pull request into `release-update` is merged with unresolved conflicts, code generation fails in the sanity build and in topic environments. Recovering needs an IFS support case with the logs and the commit to reset to. `solutionset.yaml` can conflict even when there are no customizations.

### Impact Analysis

- **Customization impact** finds customizations that overlap with, or are affected by, the changes in the target version. The report is JSON, PDF, and Excel, plus a source zip. The JSON can be opened in Developer Studio to compare.
- **Workflow impact** flags workflows and projection actions that call an API with a known breaking change, and PL/SQL that controls transactions (`COMMIT`, `ROLLBACK`, `SAVEPOINT`, `EXECUTE IMMEDIATE`). An entry is a possible impact, not a confirmed break. The breaking-change data only covers changes from 23R2 GA onward.

### Completing the Release Update (Cut-Over)

Only a Technician can complete it, and IFS recommends doing it outside production hours. Before starting:

- At least one release update delivery has been approved and deployed to the Use Place.
- There are no customization projects in the Build Place.
- No service update is running.
- Every environment in both the Build Place and Release Update views has been deleted.

The cut-over takes 30 to 60 minutes, and both views are unavailable during it. The old `master` is renamed (for example `master-<old version>`), the release update branches become `master`, and the tags are renamed (`san-ru-` sanity tags become `san-`). After that there's no access to the previous release. If Build Place deliveries were approved during the release update, you're asked to confirm that those changes were also made on the release update branch.

### Customizing During a Release Update

IFS doesn't recommend changing `master` while a release update is in progress. If you have to, move those changes to the release update branch before its delivery, by cherry-picking or by merging the diff. Use a topic branch for every change, and merge it to `master` only after it's verified.

> [!important] Framework compliance (25R2 and later)
> A release update to 25R2 or later requires all customization code to comply with the new base server framework architecture. The upliftment has to be done during the release update. See "Developing Code for IFS Delivery Continuity" in the IFS Development Guide.

---

## Remote Use Place

A remote customer follows the same steps in the Build Place, up to and including the release update delivery, and then installs it on the Use Place like any other delivery (see [[Deliveries to a Remote Use Place#Installing on the Remote Use Place]]). A new release can also need changes to the remote infrastructure first ([IFS-Remote upgrade process](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/040_upgrading_system/010_preparing_server/50_windows_managementserver/), checked for 25R1):

- Download the new **Remote Bootstrap** and **Remote Bootstrap Binaries** zips from Manage Deployments, extract them into a new folder to get a new `ifsroot`, and rebuild `main_config.json` from its template.
- Recreate the Kubernetes cluster on the middle tier server. The 25R1 upgrade page calls for Ubuntu 24.04 (a new VM or an in-place upgrade), but Supported Platforms ties Ubuntu support to the service update: 24.04 is listed for the 25R1 middle tier from SU17. Check the Supported Platforms page for your service update.
- Then install the release update delivery.

The installer needs `dbInstaller.sysPassword` for an upgrade. `global.serverTimeZone` is mandatory from 24R1, must match the database server's time zone, and can't be changed once set. Check the release notes for new mandatory parameters, and keep passing the same parameters as before.

After the upgrade, IFS's clean-up (`cl.sql`) and drop scripts remove obsolete objects. They're run by hand from the delivery's `manualdeploy/database` folder, with background jobs stopped ([Clean and drop scripts](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/040_upgrading_system/045_deploying_upgrade_ifscloud/040_clean_drop_scripts/)).

---

## See Also

- [[Customization Development Flow]]: topic branches, pull requests, and sanity builds
- [[Deliveries to a Remote Use Place]]: delivery versions and installing them
- [[Lifecycle Experience Overview]]: Customer Baseline and Customer Solution repositories
