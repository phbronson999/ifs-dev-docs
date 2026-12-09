---
title: LEC Troubleshooting
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Build Place troubleshooting
  - Sanity build failed
  - VPN not connecting
related:
  - '[[Customization Development Flow]]'
  - '[[Service and Release Updates]]'
---

# LEC Troubleshooting

Common problems in the Build Place and the Lifecycle Experience Center, and what IFS suggests. For problems installing a delivery on a remote Use Place, see [[Installer Logs and Troubleshooting]].

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Troubleshooting Issues](https://docs.ifs.com/techdocs/ale/en/010_getting_started/130_troubleshooting_issues/) and its sub-pages, checked in December 2026. When raising a support case, IFS asks for the pipeline log (as a text file) and screenshots.

---

## Finding the Logs

- **Jobs table:** every Build Place operation has a job. Its pipeline URL opens the Azure DevOps run, where the "Execute Build Place action" step shows what failed.
- **Logs page:** tabs for Sanity Build, Environment Build, Build Delivery, and Deployment Delivery. Successful runs have `success-logs.zip` and `success-mt-logs.zip` (middle tier). Failed runs show in red and download as a zip; start with `fetch.log`. Search the page for the job ID to find a job's logs. Release update logs are only in the release update view's Logs page.

---

## Sanity Builds and Environments

| Problem | What to do |
|---------|------------|
| Sanity build failed | Check the logs for compilation or database deployment errors, fix them, and order a new sanity build. In the Jobs table, the job is `sanity-pipeline` (or `sanity-image` in the release update view). |
| Environment order failed | Check the logs for compile or deploy errors and order again. Otherwise check the job's pipeline run. |
| Environment failed after its database deployed | The environment's `IFSSYS` and application credentials become available. Use them to fix the problem in the database, then order again to check the fix. If it failed before or during the database deployment, no credentials are given. |
| CDB files weren't deployed | Either the component was installed as a fresh install (CDB files are skipped then), or a script registered the wrong component version. Remove the registration block, or make its version match `deploy.ini`, run a new sanity build, and commit the CDB files again. |
| Sanity build or topic environment fails in code generation during a release update | Usually a pull request merged with conflict markers. Download `sanity-build-error-full-logs.zip` and look in `\ifs\cbs\code_generation\_ifs_ant_generateddb.log` for the file. Recovering needs an IFS support case with the commit to reset to (see [[Service and Release Updates]]). |
| Can't log in to an environment | Stop and start it. If that doesn't help, delete it and order a new one. |
| Environment shows **Starting Failed** or **Stopping Failed** | Start or stop it again. |
| Certificate expiry alert | With the environment running, follow the alert's link and confirm. The environment is unavailable for 10–30 minutes while the certificate is renewed. |

---

## VPN

- Check the credentials, and that the Azure VPN client is allowed to run in the background (Windows background app settings).
- Run `ipconfig /flushdns`.
- Only direct members of the Build Place's configured Azure AD group can connect. Members of a group nested inside it can't.
- Database access needs the VPN, so check it first when you can't reach the database.

If it still fails, raise a support case with a screenshot.

---

## Git

- **A push fails with HTTP 413 or 503** ("RPC failed", "the remote end hung up unexpectedly"): usually a large push over a poor connection. Retry from a more reliable network.
- **A full clone takes too long:** reuse an existing clone, or clone only the branch you need with a shallow, single-branch clone. A shallow clone can't check out or pull other branches.

---

## Access and Release Updates

- **Can't log in to the LEC:** try a private browser window. The account may be missing from IFS's Azure AD.
- **A studio isn't visible:** the user isn't in that studio's group. Roles are granted in Admin Studio.
- **No access to the repositories:** new users may need their group rules re-evaluated.
- **Release Available isn't shown:** either the newest release update is already being applied, or the Build Place has no approved delivery yet (release updates start from the latest approved one).

---

## See Also

- [[Installer Logs and Troubleshooting]]: installing deliveries on a remote Use Place
- [[Customization Development Flow]]: environments, the VPN, and sanity builds
- [[Build Place Test Data]]: Test Data Management problems
