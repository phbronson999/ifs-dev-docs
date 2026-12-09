---
title: Customization Development Flow
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Build Place Git workflow
  - Topic branch
  - Topic environment
  - Sanity build
related:
  - '[[Lifecycle Experience Overview]]'
  - '[[Customization Naming]]'
---

# Customization Development Flow

How a customization goes from a developer's machine into the Build Place's `Master` branch: Git branches and pull requests in the Customer Solution repository, IFS Developer Studio, topic environments for testing, and sanity builds that produce what a delivery is made from. See [[Lifecycle Experience Overview]] for the terms.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Build Studio > Customer Solution Development](https://docs.ifs.com/techdocs/ale/en/020_build_studio/030_customer_solution_development/) and [Working with Build Place Environments](https://docs.ifs.com/techdocs/ale/en/020_build_studio/050_working_with_environments/), checked in December 2026. The pages don't say which IFS Cloud release they were last checked against.

---

## The Flow at a Glance

1. Create a topic branch in Azure DevOps.
2. Clone or update the Customer Solution repository locally, and check out the branch.
3. Develop and test in IFS Developer Studio, deploying to a Build Place environment.
4. Commit, pull `master` into your branch, resolve conflicts, and push.
5. Optionally order a topic environment from the branch for testing.
6. Open a pull request into `master` in Azure DevOps, and get it approved and merged.
7. A Technician runs a sanity build of `master`. A successful build is what a delivery is created from.

---

## Branch Naming

Topic branches must start with `topic/`. The LEC only recognizes a branch as a topic branch with that prefix, so it won't offer it for a topic environment otherwise.

| Change type | Branch name |
|-------------|-------------|
| Report change | `topic/<user-id>/R-<issue-id>-<description>` |
| Modification | `topic/<user-id>/M-<issue-id>-<description>` |
| Bug fix | `topic/<user-id>/B-<issue-id>-<description>` |
| Service update merge | `topic/<user-id>/SU-<issue-id>-<description, update version>` |

- `<issue-id>` is the ID from your own work tracker (Jira, for example).
- Use only letters, numbers, `-`, `_`, and `.` (a name can't start with `.` or end with `/`), and never put `master` or `release-update` in the name. Special characters are the usual cause of a "Request failed" message when ordering an environment.
- Release Update Studio uses the same patterns with a `topic-ru/` prefix (see [[Service and Release Updates]]).

Commit messages use the same prefixes: `M-<issue-id>-<description>`, and so on. `CC-<issue-id>-<description, service update version>` marks core code from a service update.

---

## Working with Git

Use any Git client (VS Code, Developer Studio, or the command line). Get the repository URL from **Build Studio** in your Build Place. A full clone needs roughly 2–4 GB.

- Keep a clone and update `master` before starting a branch, rather than cloning each time.
- Before pushing, pull `master` into your branch and resolve conflicts there.
- Merge, don't rebase, when bringing `master` into your branch.
- Never revert on `master` directly. Revert on a topic branch and merge it with a pull request.
- A push that fails with HTTP 413 or 503 is usually a large push over a poor connection. Retry from a better network.

> [!important] The folder must be named `workspace`
> IFS Developer Studio expects the customization folder to be named `workspace`.

If you can't or don't want to check out the whole repository, IFS documents a Git sparse checkout of just the components you need ([Working with Selected Components](https://docs.ifs.com/techdocs/ale/en/020_build_studio/030_customer_solution_development/010_working_with_git/040_working_with_selected_components/)).

### Pull Requests

- Create and approve pull requests in **Azure DevOps**, not in the LEC. The target defaults to `master`.
- Leave reviewers empty. Optional reviewers are added from the `LE <buildplace_id> CustomersolutionDev` and `LE <buildplace_id> Technician` groups, and anyone in those groups can approve.
- The pull request title and description appear in the delivery report, so write them for that reader.
- Complete with **Merge (no fast forward)** to keep the commit history, and tick **Delete source branch**.
- IFS sets the branch policies. The number of approvals isn't consistent in IFS's documentation: the overview says at least one, and the security and compliance page says two. Your Azure DevOps branch policy is what applies.

---

## IFS Developer Studio

**Prerequisites:** the Customer Solution Developer or Technician role, IFS Developer Studio, Git, the Azure VPN connection, and a topic branch.

- **Folders:** a **Core** folder with the core code, and a customization folder named `workspace` that holds only your customized files.
- **Core code:** download the zip from the **IFS Cloud Core Codes** list in the LEC and extract it into the Core folder (Developer Studio can do this). The core version must match the Customer Solution repository's version. Keep the zip itself outside the Core and `workspace` folders, extract into an empty folder, and check the **Core Files** location in the project afterwards, since it can change. Keep the core files read-only.
- **Project:** an **IFS Customization Project** with folder type **Existing**, pointing at `workspace`, with the **Target Version** and **Core Files** location set.

Developer Studio shows a **Core Files** node in the navigator. **Customize This** on a core file creates the layered customization in `workspace`. IFS compares this to working with a Build Home in IFS Applications 10.

To deploy, create a database connection from the environment's details in the LEC (database host, port `1521`, service name, user, and password), then use **Generate and Deploy**. The documentation only covers deploying to a Build Place environment.

> [!warning] Don't commit `layers.ini` on its own
> Developer Studio creates `layers.ini` automatically. Committing it to `master` as a single commit breaks the sanity build. Commit it together with customized files.

To clone from inside Developer Studio, use **Team > Git > Clone** with the HTTPS URL and **Generate Git Credentials** from Build Studio. Create the project without a `.cifx` file, move `layers.ini` out of `workspace` before cloning (and back afterwards), set the clone name to `workspace` with the parent folder one level up, and switch to your topic branch after cloning.

### Non-Layered Files

Some files can't be layered, such as report layouts under `<component>\server\reports\layouts`. To customize one, use two pull requests so the change is visible in the history:

1. Copy the unmodified core file from **Core Files** to the same path in `workspace`. Commit, push, and merge it with a pull request, leaving **Delete source branch** unticked.
2. Edit the file on the same branch, push, and open a second pull request.

---

## Topic Environments

A topic environment (TOP) is built from your topic branch so you or a tester can try a change before it's merged.

1. Pull `master` into your branch, and make sure the branch has commits that aren't in `master` yet. Ordering fails otherwise.
2. In **Build Studio**, open the Build Place, choose **Order Environment**, pick the branch, and choose **Order**.
3. The status goes from Pending to Running (or Failed).

| Environment | Default lifespan |
|-------------|------------------|
| TOP (topic) | 7 days |
| DEV | 30 days |
| QAS, DEL, BAS | 7 days |

QAS and DEL are limited to one each. DEV, TOP, and BAS have no per-type limit. Every type can be extended up to 45 days (Technician only). Expired environments are removed by an hourly job. A Build Place has 2 environments by default, up to 6 if more are bought. Environments shut down daily at the time set in the Build Place settings, and keep the time that was set when they were ordered. Starting or stopping one takes 5 to 20 minutes.

Access to environments goes through a point-to-site Azure VPN (**Tools > VPN Connection**), which needs at least one environment and the Azure VPN client on Windows 10 1809 or later. Only one VPN connection can be active at a time, and an unused one ends after 15 days.

Each environment has its own `IFSAPP` (application) and `IFSSYS` (database) accounts, shown in the LEC. Their passwords are destroyed when the environment is deleted. If an environment fails after its database deployment, the `IFSSYS` credentials are shown so you can fix the problem and order it again.

### Testing Integrations

IFS recommends REST for integrations. File, FTP/SFTP, and mail flows can't be fully tested in a Build Place. Test them with HTTP or REST senders, Solution Manager application messages, or the SOAP gateway instead. IFS Connect routing rules and addresses are set up in the client, and moved to the Use Place with a configuration import or by hand.

---

## Sanity Builds

A sanity build builds and deploys `master` and checks database code generation, deployment, and compilation. The documentation describes it as manual: choose **Sanity Build** in the Build Place, pick the target commit, and order it.

| Result | Tag on `master` | Image |
|--------|-----------------|-------|
| Success | `san-<Unix timestamp>-OK` | A sanity image is created. New DEV and QA environments use the latest one. |
| Failure | `san-<Unix timestamp>-FAILED` | None |

A delivery is created from a successful sanity tag.

> [!warning] Don't delete sanity tags
> Deleting them can break later Build Place and Release Update Studio operations.

---

## Security Rules for the Repositories

- Never commit passwords, keys, tokens, or connection strings, or personal, production, or business data.
- Accounts use single sign-on and are never shared.
- Never load production or regulated data into a Build Place environment. If you suspect an environment is compromised, delete it and raise a case with IFS.
- Commercial customers' repositories are in Azure DevOps. FedRAMP customers use GitHub Enterprise Cloud.

---

## See Also

- [[Lifecycle Experience Overview]]: Build Place, Use Place, and roles
- [[Customization Naming]]: naming and prefixing what you add
- [[Deliveries to a Remote Use Place]]: what happens after the sanity build
- [[Service and Release Updates]]: `SU-` and `topic-ru/` branches
