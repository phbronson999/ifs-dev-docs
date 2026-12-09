---
title: Deliveries to a Remote Use Place
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/remote
aliases:
  - Delivery
  - Corrective delivery
  - Merge delivery
  - Install a delivery
related:
  - '[[Remote Use Place]]'
  - '[[Customization Development Flow]]'
  - '[[Component Deployment Profile File]]'
---

# Deliveries to a Remote Use Place

A ==delivery== packages the changes in the Build Place, from one sanity tag to the next, so they can be installed on the Use Place. This note covers ordering, approving, and installing deliveries when the customer hosts the Use Place. See [[Remote Use Place]] for the setup and [[Customization Development Flow]] for how a sanity tag is produced.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Build Place Deliveries](https://docs.ifs.com/techdocs/ale/en/020_build_studio/040_build_place_deliveries/), and the IFS Cloud 25R1 Remote Deployment Guide, [Deploy a Delivery](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/030_patching_system/020_deploy_delivery/), checked in December 2026. The installer steps are from the 25R1 guide and may differ in other releases.

---

## Before the First Delivery

Remote customers must set the **Remote Deployment Service Provider** in the Build Place settings before ordering their first delivery after the initial one. It's only used as a reference inside the Build Place.

---

## Delivery Types

| Type | What it is | Who orders it |
|------|------------|---------------|
| **Normal** | The changes from a baseline delivery up to a newer sanity tag. | Technician |
| **Corrective** | Cherry-picked fixes on top of a delivery that's already deployed in the Use Place, without anything else that has reached `master` since. | Technician |
| **Merge (bundled)** | Several approved deliveries combined into one, so the Use Place has less downtime. 25R2 and later only. | Technician |

### Versions

Deliveries are numbered `A.B.C`:

- **A** (major) resets when the IFS Cloud version changes.
- **B** (minor) goes up with each normal delivery.
- **C** (revision) goes up only for a corrective delivery.

For example: `1.0.0` initial, `1.1.0` the next normal delivery, `1.1.1` a corrective delivery on `1.1.0`. The delivery ID has the form `del-ifs-cloud-<version tag>-<build place ID>-<delivery version>-<UTC datetime>-OK`.

### Ordering a Normal Delivery

1. In **Build Studio**, open the Build Place and choose **Order Delivery**.
2. Pick the **Delivery Baseline**: the delivery this one is applied on top of (the initial delivery or a later one).
3. Pick the **Target**: a sanity tag newer than the baseline. The latest is selected by default.

A sanity tag can only be used once, for one delivery or one Build Home recreation. To deliver again, run a new sanity build.

### Ordering a Corrective Delivery

The fix goes to `master` first. Then:

1. Find the deployed delivery's tag under **Repos > Tags** in Azure DevOps.
2. Create a topic branch from that tag, and cherry-pick the fix onto it (or make the fix by hand).
3. Create a delivery branch from the same tag, named exactly like the tag, and push it.

Then merge the topic branch into the delivery branch with a pull request. Next, open **Corrective Deliveries > Impact Analysis** in Build Studio, choose the baseline and target service update, fix anything the report raises, and then order the corrective delivery. If there's no branch named after the tag, ordering fails with "No matching branch found for the selected delivery baseline Tag." The tag must be the deployed delivery's exact `-OK` tag.

**A service update as a corrective delivery.** When `master` has changes that aren't ready to deliver, a service update can go out as a corrective delivery instead: apply it to the Baseline, run Impact Analysis, and apply it to the Solution as usual (see [[Service and Release Updates]]). Then, on the delivery branch, replace `fndbas/source/version.txt` with the version from `master` and push, even if there are no other changes.

**A data repair for one environment.** To run a repair script (for example `DataRepairScript.sql`) on one Use Place environment only, commit it to a delivery branch made from that environment's current delivery, never to `master`. Order the corrective delivery and install it only on that environment. Later deliveries won't contain the script.

### Merging Deliveries

**In the Build Place (25R2 and later):** select at least two deliveries under **Build Studio > Deliveries**, choose **Merge**, then **Confirm**. All of them must be approved, on the same release track, and the same type (online or offline), and each one's baseline must be the previous one's version. Initial, corrective, and Recreate Build Home deliveries can't be merged. The result is a "Bundled" delivery that still has to be approved.

**With the installer (25R1):** `ifsinstaller/utils/create-multi-delivery.cmd` (or `.sh`) merges downloaded deliveries into one, so the Use Place is down once. The deliveries must be from the same release, in an unbroken sequence, and copied into one folder under unique names. They're merged in alphabetical order unless a `deliveries.txt` file lists them one per line. Use the newest installer of the release (normally the one in the last delivery) to merge and to install. A merged delivery can't be merged again. The result is logged in `Merged_Deliveries.log`. ([Multiple deliveries](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/500_building_manually/040_multiple_delivery/))

### Recreate Build Home

**Recreate Build Home** (a self-service option in Build Studio) builds a complete Build Home from a sanity tag, for a fresh installation of a remote Use Place or for generating upgrade scripts from IFS Applications. It produces an upgrade Build Home zip and a separate "lite" delivery, which remote customers download and install themselves. It has no baseline delivery, it can't be merged, and IFS doesn't recommend it as the baseline for a release update. Don't delete Build Home tags.

---

## After a Delivery Is Created

- A delivery environment is created for testing, and the Customer Solution repository gets a `<delivery-id>-PENDING` tag.
- The package and logs can be downloaded from the **Deliveries** section of the Build Place.
- After testing, choose **Approve Delivery**. The tag becomes `<delivery-id>-OK`. Approve before deleting the delivery environment. If it's already gone, approve from the Deliveries section.
- The **Delivery Report** (PDF) lists the versions, the target commit, the baseline, and every pull request merged since the baseline, with its title and description. Write pull request descriptions with that in mind.

---

## Installing on the Remote Use Place

The delivery is installed with the IFS Cloud installer that comes inside it. By default the installer does everything: prepares the database, deploys the database objects, and deploys the middle tier. Installer actions can split these steps.

> [!warning] Use the same installer parameters as the original installation
> Pass every parameter used for the original installation, usually from `ifscloud-values.yaml`. A parameter that's left out isn't kept, so the system ends up reconfigured without it.

1. Download the delivery zip from the Build Place. It's named after the delivery.
2. Under your installation's `deliveries` folder, create a folder with the delivery's name.
3. Copy the contents of the zip's `InstallationFolder` into it (not the `InstallationFolder` itself). Keep the folder depth the same, because the installer finds the configuration by relative path (`..\..\..\config\ifscloud-values.yaml` from `ifsinstaller`).
4. Run the installer:

```powershell
# Windows: finds ifscloud-values.yaml and solutionset.yaml by relative path
cd <ifsroot>\deliveries\<delivery>\ifsinstaller
.\installer.cmd
```

```bash
# Linux, with explicit paths
./installer.sh --values /<ifsroot>/config/ifscloud-values.yaml --values <delivery>/ifsinstaller/solutionset.yaml
```

If the delivery has a `_util` folder (for example a new `prepare.sql`), also pass `dbInstaller.sysPassword`.

### Installer Actions

`--set action=<name>` runs part of the installation ([Installer actions](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/010_installing_fresh_system/200_installing_ifs_cloud/035_ifs_cloud_ifsinstaller/020_installer_actions/)):

| Action | Does |
|--------|------|
| `install` | The default. Stops the middle tier, runs `prepare.sql` as SYS when present, deploys the database and middle tier, then imports data. |
| `mtinstaller` | Updates the middle tier only. |
| `dbinstaller` | Deploys database code and data only. The middle tier isn't touched. |
| `dbinstallall` | Database updates for all schemas. |
| `fileexec` | Runs one SQL file, named in `dbInstaller.fileName`. |
| `delete` | Removes the whole middle tier namespace. |

A few other options are useful for deliveries: `--dry-run` shows what would be deployed without deploying it, and `breakOnDBError=true` stops before the data import and middle tier if the database deployment fails (otherwise database errors are only warnings). Logs go to `logs/ifscloudinstaller` in the standard remote folder layout.

### Solution Set

`solutionset.yaml` (in `ifsinstaller`) lists the components that are active, plus any components your customizations add. Every component is installed, but inactive ones are switched off: their code is disabled, their projections and navigator entries are left out, and their middle tier containers don't start. A change to the solution set is made in the Build Place and installed as a delivery, even if the delivery contains nothing else (see [[Build Place Self-Service]]). Such a delivery still redeploys every client and projection. ([Solution set](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/030_patching_system/100_solution_set/))

### Middle Tier Updates and Security Patches

Every delivery includes the latest middle tier and its security patches for that release, so installing deliveries regularly keeps the middle tier current. If you haven't installed one for a while, order an "empty" delivery (one with no database changes) and install it. The installer never moves the middle tier backwards: if a delivery's installer is older than what's running, it keeps the running version and warns. IFS also documents a manual route with `ifsinstallerupdater` that downloads a newer installer into an existing delivery. ([Security patch](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/030_patching_system/040_create_security_patch/), [Installer updater](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/010_installing_fresh_system/200_installing_ifs_cloud/035_ifs_cloud_ifsinstaller/060_installer_updater/))

> [!note] Air-gapped installations
> The delivery uses the latest middle tier version from the Build Place, so its container images and Helm charts have to be fetched first. On a Linux machine with internet access, read `serviceUpdate` in `ifsinstaller/version.yaml`, run `download.sh` for that version, and move the delivery, images, and charts into your internal repository. Then follow the steps above. The same applies to a security patch delivery built locally.

---

## Order of Deliveries

- Deliveries can only be applied in incremental order. Each one's baseline delivery must already be in the target environment. The installer checks this: it compares the delivery's `deliveryid.txt` with the last delivery installed and stops if they don't follow on (`deliveryValidationEnabled`, on by default). For example, `1.11.0` goes on `1.10.0`, and the corrective `1.11.1` goes on `1.11.0`.
- If several deliveries are waiting, apply all of them in sequence.
- Don't apply a delivery to production without applying it to UAT first.
- For a new environment, start from the first delivery of the base version (the only full one). Choose the base version from the lowest-versioned non-production environment, since environments can't be downgraded.

The documentation doesn't describe recovering from a failed delivery. A problem in a deployed delivery is fixed with a corrective delivery on top of it. See [[Installer Logs and Troubleshooting]] for reading the installer's logs.

---

## See Also

- [[Remote Use Place]]: the Manage Deployments artifacts for setting up the Use Place
- [[Customization Development Flow]]: branches, pull requests, and sanity builds
- [[Service and Release Updates]]: release update deliveries
- [[Component Deployment Profile File]]: how each component declares its installation
