---
title: Build Place Test Data
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Test Data Management
  - TDM
  - Script-A-Rest
  - CustomTestData.mkd
related:
  - '[[Customization Development Flow]]'
  - '[[Service and Release Updates]]'
---

# Build Place Test Data

Build Place environments are created empty of customer data. Test data gets into them in two ways:

- **Script-A-Rest scripts** load data through the OData APIs when an environment is created: IFS's own R&D data, then your custom scripts.
- **Test Data Management** (TDM, an optional feature from 23R2) keeps test data you've approved in a QA environment, and provisions later environments with it.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Working with Test Data](https://docs.ifs.com/techdocs/ale/en/020_build_studio/050_working_with_environments/030_test_data/) and [Test Data Management](https://docs.ifs.com/techdocs/ale/en/020_build_studio/025_test_data_management/), checked in December 2026.

---

## Script-A-Rest

**Script-A-Rest** (SAR) is IFS's command-line tool for calling OData APIs from script files: creating, changing, and reading data, with parameters, C#-style expressions, and calls to other scripts. Download it from the **Script-A-Rest** entry in the Build Studio navigator. IFS's technical documentation has a Script-A-Rest commands reference.

A script is a Markdown file with the commands in a fenced block. For example:

````markdown
Creates an example dock code.

```cs
Create DockCodesHandling.svc/PurchaseDockCodes
{"Contract": "1", "DockCode": "DockA", "Description": "Main Gate"}
```
````

It runs against a server with `ServerUrl`, `Username`, `Password` (or a `Token`), `FileToRead`, and `ResultFilePath`, either as arguments or in `appsettings.config`. Running it without `FileToRead` starts an interactive mode. Re-running a script that creates records fails for records that already exist, unless the keys are generated (for example with `Random()`).

> [!note] Numbers are sent as strings
> Script-A-Rest sends requests with the IEEE 754 header, so numeric values in the JSON must be quoted (`"3.14"`). See [[OData Endpoints and Debugging#`main` or `int` for an Integration?]].

### Preloaded and Custom Test Data

When a DEV, QAS, TOP, BAS, or DEL environment is created, IFS's R&D test data scripts run automatically. Loading can take up to 45 minutes after the environment shows **Running**. The logs are on the Build Place's **Logs** page.

Your own scripts run right after the R&D data, in every new environment built from the repository:

- Put them in `inttst/testdata/testdatacustom` in the Customer Solution repository. Create the folder if it doesn't exist.
- The entry point is `CustomTestData.mkd` in that folder. It calls your other scripts, in order, by their paths relative to the folder.
- IFS suggests adding new scripts there rather than changing the R&D scripts.

If loading fails, check the logs, then load the data by hand or order a new environment.

---

## Test Data Management (23R2 and Later)

TDM keeps test data through the life of the Build Place: data is entered and approved in a QA environment, and DEV and topic environments are then created with the latest approved data. It's enabled through IFS sales and then shows under **Build Place Settings > Feature Management**. Disabling it also goes through sales, and it stays active until the next release update.

> [!note] Not tested
> This section is from IFS's documentation only. We don't have TDM, so none of it has been tried in practice, including which data topic environments get (see [[#DEV and Topic Environments]]).

> [!warning] Before enabling
> The Build Place must be activated, with the mode of implementation set and the initial delivery created. All environments must be deleted, no builds can be running, and a daily shutdown time must be set.

### Setting Up the Initial Data

1. Choose **Order QA Environment**. It takes about an hour (up to 3–4 hours if the middle tier installation is retried).
2. Enter the data in the QA environment.
3. Back in the Build Place, choose **Approve QA** and confirm. Within about 30 minutes, the next commit is tagged `qa-OK`.

Other Build Place operations are blocked until the initial QA environment has been approved once. It can be approved empty and filled in later. Data that isn't approved is lost when the QA environment is deleted.

### Tags

| Tag | Meaning |
|-----|---------|
| `san-OK` | The sanity build passed. |
| `qa-OK` | A QA environment was built from this commit, and its data was approved. |
| `qa-OK-pending` | Not QA-approved yet. |
| `san-Pending` | A sanity build is in progress. |

### Sanity Builds with QA

**Sanity Build** has an extra option, **Order Sanity Build with QA environment**, which builds and provisions a QA environment together. It needs a commit newer than the latest `qa-OK`, no sanity build running, and no active QA environment.

After more than five sanity builds without a QA approval, you're warned. If you go ahead, you can't order DEV environments until a QA environment is approved again.

### DEV and Topic Environments

- **DEV** environments get the approved data from the latest successful sanity commit.
- **Topic** environments get the most recently approved QA data instead of the R&D data. (IFS's overview page says topic environments still get the R&D data, which contradicts this.)
- Data added in DEV or topic environments is lost when they're deleted or expire. Only data approved through QA is kept.

Add data gradually: too much at once can fill the tablespace and make QA approval fail.

### Release Updates

During a release update, the **Test Data Update** step moves the approved data to the new release. It runs after the release update delivery is ordered, with no environments left in either view and no builds running. It creates a temporary delivery environment, which you delete afterwards. If it fails, fix the cause in the database, delete the failed environment, and choose **Test Data Update** again.

---

## See Also

- [[Customization Development Flow]]: environments and sanity builds
- [[Service and Release Updates]]: the release update steps
- [Test Data Management troubleshooting](https://docs.ifs.com/techdocs/ale/en/010_getting_started/130_troubleshooting_issues/050_test_data_management_troubleshooting_issues/)
