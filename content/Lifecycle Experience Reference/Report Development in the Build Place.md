---
title: Report Development in the Build Place
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/build-place
aliases:
  - Report Designer
  - Report Studio
  - Report layouts
related:
  - '[[Customization Development Flow]]'
---

# Report Development in the Build Place

Operational reports have two parts that are developed in different tools:

- The **report model and its database package** are code, changed in IFS Developer Studio like any other model or package (see [[Customization Development Flow]]).
- The **layout** is designed in IFS Report Designer (`.rdl` files) or, from 24R1, IFS Report Studio.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Developing with IFS Report Designer](https://docs.ifs.com/techdocs/ale/en/020_build_studio/030_customer_solution_development/040_developing-with-reportdesigner/) and [IFS Report Studio](https://docs.ifs.com/techdocs/ale/en/020_build_studio/030_customer_solution_development/041_report-studio-designer/), checked in December 2026. The report development itself is covered in the IFS technical documentation (Operational Report Development).

---

## Report Designer

Report layouts are non-layered files, so a customized layout is committed with the two-step method in [[Customization Development Flow#Non-Layered Files]].

### Setup

- **Report Designer**, from the IFS Developer Portal. Run `SetupIFSReportDesigner.exe` (it installs to `C:\IFS\IFSReportDesigner` by default).
- **Microsoft OpenJDK 11.0.18.10 or later**, needed from Report Designer 200.3.0000.
- **The environment's certificate**, saved as a `.crt` file in Report Designer's `certificates` folder (see below).
- **An IAM client for Report Designer** in the Build Place environment you'll connect to (see below).

#### Certificate

The installer creates a `certificates` folder in Report Designer's install folder. Without a certificate in it, Report Designer warns "No Certificates found in the directory" when it connects.

1. Open the environment in a browser and select the padlock icon in the address bar.
2. Choose **Connection is secure**, then the certificate icon.
3. On the **Details** tab, check the **Not Before** and **Not After** dates. If the certificate has expired, get the current one first.
4. Choose **Export** and save the file with a `.crt` extension in the `certificates` folder. Don't share it.

([Install IFS Report Designer at customer](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/400_installation_options/005_operational_reporting/140_install_report_designer/), 25R1)

#### IAM Client

In the environment, open **Solution Manager > Users and Permissions > Identity and Access Manager > IAM Client Details**, create a new client with these values, and make sure it's **Enabled**:

| Setting | Value |
|---------|-------|
| Client ID | `IFS_report_designer` (exactly, case-sensitive) |
| Public Client | On |
| Service Accounts Enabled | Off |
| Direct Access Grants Enabled | Off |
| Redirect URLs | `<IFS_Cloud_URL>/*` and `http://localhost/*` (the localhost URL exactly as shown) |

([Setup IAM clients](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/400_installation_options/003_security/030_setup_iam_clients/), 25R1)

### Connecting to a Build Place Environment

1. Connect to the Build Place's Azure VPN.
2. In Report Designer, choose the IFS icon on the toolbar and enter the environment's application URL.
3. Approve the certificate if asked.
4. Log in with the application credentials from the environment's card in the Build Place.

---

## Report Studio (24R1 and Later)

Report Studio is IFS's browser-based successor to Report Designer. It produces layouts in REP format from JSON data sources, and the report logic runs on the server.

In Build Place environments, **Print Report** doesn't work for Report Studio designer reports. Use **Online Preview**, which renders the layout with previously archived report data, or import the layout into a Use Place environment to try it with real data.

---

## See Also

- [[Customization Development Flow]]: Developer Studio, the VPN, and non-layered files
- [[Configuration Management]]: moving configurations between environments
