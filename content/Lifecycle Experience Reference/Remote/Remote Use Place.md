---
title: Remote Use Place
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/remote
aliases:
  - Remote residency
  - Remote deployment
  - Customer-hosted Use Place
related:
  - '[[Lifecycle Experience Overview]]'
---

# Remote Use Place

With the **Remote** residency option, the customer hosts the Use Place. The Build Place is still provided through the LEC, but getting a delivery into the Use Place is the customer's job.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation ([Applying the Delivery to the Use Place](https://docs.ifs.com/techdocs/ale/en/020_build_studio/040_build_place_deliveries/040_applying-the-delivery-to-use-place/)), checked in December 2026.

---

## Applying a Delivery

- You need a properly configured remote Use Place before you can apply a delivery.
- Download the delivery from the **Deliveries** section of the Build Place, and apply it yourself.
- Deliveries can only be applied in incremental order. Check that a delivery was created from the latest delivery deployed in that Use Place environment.

## Manage Deployments

The **Manage Deployments** section of the Build Place has what you need to set up a remote Use Place: scripts, other artifacts, and the runtime repository information. Viewing the runtime repository information requires generating a password once.

Artifacts available there include:

- **Remote Bootstrap** zips, which set up the management server folder structure and the Linux middle tier server. A release update needs a new pair (see [[Service and Release Updates#Remote Use Place]]).
- **Oracle Database software:** the supported Oracle releases with the four latest patches each, for Windows and Linux (about 2 GB each, with OPatch and OJVM bundled). IFS recommends the latest release update, since patches are cumulative.
- **PSO** artifacts, for customers who bought PSO, and **Remote Aviation Maintenance Deployment** artifacts, for aviation customers.

The Remote Virtual Appliance artifacts are no longer supported from 23R2 GA.

### Repository Credentials in `ifscloud-values.yaml`

The runtime repository information is what the installer needs to pull IFS's Helm charts and container images. These values are mandatory in `ifscloud-values.yaml` ([Installation parameters](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/010_installing_fresh_system/200_installing_ifs_cloud/035_ifs_cloud_ifsinstaller/030_installation_parameters/)):

| Parameter | Value |
|-----------|-------|
| `helmRepo` | The Helm repository, e.g. `https://ifscloud.jfrog.io/artifactory/helm` |
| `helmUser`, `helmPwd` | The credentials IFS issues for your installation |
| `global.containerRegistry` | The image registry, e.g. `ifscloud.jfrog.io/docker/` (with the trailing slash and no `https://`) |
| `global.imageCredentials.username`, `.password` | Registry credentials |

On the command line, `--set` overrides values files, and the last occurrence of a parameter wins.

## The Management Server Folders

The installer runs on a Windows management server, from a folder structure created by the bootstrap zip ([Setting up an environment](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/010_installing_fresh_system/030_preparing_server/50_management_server/010_Setting_up_An_Environment/)):

| Folder | Holds |
|--------|-------|
| `config` | `ifscloud-values.yaml` (the name matters), `main_config.json`, certificates, the Kubernetes config, and secrets |
| `deliveries` | The Build Home and every delivery, one folder each |
| `logs` | Installer logs |
| `artifact-download`, `bin`, `infrastructure`, `remote-scripts` | Tools and scripts |

`main.exe` in the `ifsroot` folder manages the setup. `.\main.exe -resource UNLOCK -lock <password>` and `.\main.exe -resource LOCK -lock <password>` decrypt and encrypt the `config` folder, so unlock it before installing a delivery and lock it again afterwards. `mtctl` (in `ifsinstaller`) checks and controls the middle tier: `status`, `start`, `stop`, `maintenance --mode on|off`, and `dump` to collect logs for an IFS support case. ([mtctl](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/060_tips_managing_middle_tier/010_mtctl/))

## What Isn't Available

Environment Studio (delivery scheduling, cloning, scheduled activities, and the maintenance window) manages environments hosted by IFS, so it doesn't apply to a remote Use Place.

---

## See Also

- [[Lifecycle Experience Overview]]
- [[Deliveries to a Remote Use Place]]: ordering, approving, and installing deliveries
- IFS Remote Deployment Guide, for installing and patching a remote installation
