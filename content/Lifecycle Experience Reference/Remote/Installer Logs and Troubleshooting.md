---
title: Installer Logs and Troubleshooting
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/remote
aliases:
  - Installer logs
  - _ERROR_install.log
  - Finalize_Installation
  - mtctl dump
related:
  - '[[Deliveries to a Remote Use Place]]'
  - '[[Remote Use Place]]'
---

# Installer Logs and Troubleshooting

How to read what the IFS Cloud installer wrote after installing a delivery on a remote Use Place, and what to do when something went wrong.

> [!warning] Database errors don't stop the installer
> By default, an error while deploying database code is only a warning: the installer carries on with the data import and the middle tier. Check the `_ERROR_` logs after every installation. (`breakOnDBError=true` makes it stop instead, but IFS intends that for pipelines where you can roll back.)

> [!info] Source and version
> From the IFS Cloud 25R1 Remote Deployment Guide, mainly [Follow-up](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/010_installing_fresh_system/200_installing_ifs_cloud/050_deploy_db/040_follow_up/), [Installer directives](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/010_installing_fresh_system/200_installing_ifs_cloud/035_ifs_cloud_ifsinstaller/040_installer_directives/), and [Tips for managing the middle tier](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/060_tips_managing_middle_tier/), checked in December 2026.

---

## Where the Logs Are

In the standard remote folder layout, the installer writes to `logs/ifscloudinstaller` under `ifsroot` (`logFileLocation` defaults there when that folder exists). Each phase gets its own timestamped folder:

| Folder | Phase |
|--------|-------|
| `prepare_<timestamp>` | Preparing the database (`prepare.sql`) |
| `database_<timestamp>` | Deploying database code |
| `importData_<timestamp>` | Importing data, including configuration packages |

Which logs appear depends on what the delivery contains.

---

## Database Logs

Read them in this order:

1. **`_ERROR_*.log`** (`_ERROR_prepare.log`, and the error logs in `database_<timestamp>`): every deployment error. The code usually needs fixing and redeploying, typically with a corrective delivery.
2. **`_installtem.log`**: the main steps of the deployment. New invalid objects in the IFSINFO schema are listed here ("List of new IAL invalids after deployment") and aren't raised as errors.
3. **`_pres_object_changes.log`**: new and changed presentation objects. Update permission sets to match.

Other logs in `database_<timestamp>`:

| Log | Contains |
|-----|----------|
| `_deploy.log` | Everything from the main thread |
| `_LicenseImpact.log` | Changed presentation objects that belong to licensed permission sets |
| `_triggers.log` | Triggers switched off during deployment and back on at the end |
| `_PostData.log`, `_PostObject.log` | Post Installation data and object files that ran |
| `_grant_*.log` | Grants to roles or systems |
| `_biservices.log`, `_convert_lob.log`, `_enable_rowkey.log` | BI services, LOB conversion, rowkeys enabled |
| `<Component>*.log` | Detail per component (e.g. `Fndbas.log`) |

In `importData_<timestamp>`, there's an `import_*.log` per import, and `post_installation_import_data.log` lists which components' post-installation imports ran. If a `Manual_FilesToHandle.txt` file appears in the delivery's `database` folder, some files need handling by hand, which usually means something is wrong in a component's `deploy.ini` or a file is in the wrong place.

For more detail, `--set dbInstaller.extLogging=Y` turns on verbose database logging, and `--set logLevel=FINEST` (from `SEVERE` up to `FINEST`) the installer's own logging.

---

## After an Interrupted Deployment

During a database deployment, background jobs are stopped and triggers are disabled. If the deployment is interrupted, the installer restores them the next time it deploys. To restore them straight away, log on as the application owner and run:

```sql
BEGIN
   Install_Tem_Sys.Finalize_Installation('FALSE');
END;
/
```

The installer waits up to `dbInstaller.waitingTime` seconds (default 3600) for running processes such as background jobs before deploying. With `dbInstaller.exitOnWaitingTime=Y`, it stops with exit code 10 when that time runs out.

When you rerun the middle tier installation, pass the full set of parameters again. Anything left out is removed from the configuration (see [[Deliveries to a Remote Use Place#Installing on the Remote Use Place]]).

---

## Invalid Objects

After a delivery or upgrade, first try recompiling invalid objects. What's left usually falls into one of these:

- **Configuration items** (names ending `_CFV`, `_CFP`, `_ICV`, `_ICP`, `_CLV`, `_CLP`): custom fields, information cards, and custom logical units whose underlying objects changed. Fix them on the Configuration Items page and publish again. `--set raiseNewCustomObjectInvalids=false` keeps these out of `_ERROR_install.log` (they're still listed in `_installtem.log`), for when you plan to fix them afterwards.
- **Access views:** run `biaxsv_Recreate_Db_Invalids_From_Src.sql` from `manualdeploy\database\biaxsv`, then use **Validate** on the Access View page for any that remain.
- **Materialized views:** refresh them by hand from the Data Mart Sources page.

([Invalid objects](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/040_upgrading_system/015_upgrade_considerations/040_invalid_objects/))

---

## Running One SQL File

The File Executor runs a single file with the installer's connection settings, for example a repair script or `prepare.sql`:

```powershell
.\installer.cmd --set action=fileexec --set dbInstaller.fileName=<path to file> --set dbInstaller.password=<password>
```

It connects as `IFSAPP` by default. For `prepare.sql`, add `--set dbInstaller.userName=SYS --set dbInstaller.connectRole=SYSDBA`. ([File executor](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/010_installing_fresh_system/200_installing_ifs_cloud/070_file_executor/))

---

## The Middle Tier

`mtctl` (in `ifsinstaller`, needs Java and `kubectl`) checks the middle tier:

- `mtctl status` shows each deployment as READY, NOT READY (some pods not started), or DISABLED.
- `mtctl dump` writes deployment and pod descriptions and logs to a `_dump` folder. IFS asks for it with every middle tier support case.

For a closer look with `kubectl`, get the cluster config with `.\main.exe -resource GETKUBECONFIG` (unlock the config folder first if it's locked), then:

| Command | Shows |
|---------|-------|
| `kubectl get pods -n <namespace>` | Pod status. Healthy pods are `Running` with all containers ready (for example `2/2`). |
| `kubectl describe pod <pod> -n <namespace>` | Why a pod isn't starting |
| `kubectl logs <pod> <container> -n <namespace>` | A container's log |

`CrashLoopBackOff` or `ImagePullBackOff` usually means a configuration or image problem (for example the registry credentials in `ifscloud-values.yaml`). `Evicted` means the node ran short of memory or disk.

---

## See Also

- [[Deliveries to a Remote Use Place]]: installing deliveries and installer actions
- [[Remote Use Place]]: the management server folders and `main.exe`
- [[Configuration Management]]: the configuration import log
