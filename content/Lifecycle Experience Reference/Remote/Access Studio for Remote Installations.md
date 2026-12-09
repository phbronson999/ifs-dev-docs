---
title: Access Studio for Remote Installations
publish: true
tags:
  - ifs-lifecycle
  - ifs-lifecycle/remote
aliases:
  - Access Studio
  - Register Remote Tenant
  - User Management Center
  - IFS.ai remote
related:
  - '[[Remote Use Place]]'
  - '[[Lifecycle Experience Overview]]'
---

# Access Studio for Remote Installations

**Access Studio** in the LEC handles security set-up for IFS's cloud services. For a remote installation, it's where you connect the installation to the IFS.ai services (Copilot, ML) and, if end-user AI services were bought, where users of those services are managed. This is administration work, done once per environment.

> [!info] Source and version
> From the IFS Lifecycle Experience documentation, [Access Studio](https://docs.ifs.com/techdocs/ale/en/010_getting_started/095_access_studio/), and the IFS Cloud 25R1 Remote Deployment Guide, [Connecting to AI Services](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/600_connecting_to_ifsai/), checked in December 2026. Needs IFS Cloud 25.1.1 or later.

> [!warning] Not covered in this vault
> The IFS AI platform is out of scope here. We don't use it, so documenting it further isn't worth the investment, and nothing below has been tried. Treat this note as a summary only, and follow the official documentation: [Access Studio](https://docs.ifs.com/techdocs/ale/en/010_getting_started/095_access_studio/) and [Connecting to AI Services](https://docs.ifs.com/techdocs/25r1/070_remote_deploy/600_connecting_to_ifsai/) (25R1).

---

## Connecting a Remote Installation to IFS.ai

**Prerequisites:** IFS Cloud 25.1.1 or later, the AI entitlements bought, and outbound network access to IFS's AI services (an air-gapped installation can't connect).

### 1. Register the Tenant

In **Access Studio > Service Authentication**, choose **Register Remote Tenant** and fill in:

| Field | Value |
|-------|-------|
| Environment Name | Three lowercase characters, starting with a letter (for example `dev`, `tst`, `p01`) |
| Environment Type | Non-PROD or PROD |
| Residency Type | Leave as `REMOTE` |
| Product Version, Region | Your installation's |

Choose **Create Tenant** and wait for the status to show it's ready for installation.

### 2. Get the Token and Tenant URL

Choose **Configure Service Access**, then generate a **one-time token** and copy the **Tenant URL**. The token works once, expires after 24 hours, and generating a new one cancels the old one.

### 3. Install

Add the values to `ifscloud-values.yaml`:

```yaml
accessStudioUrl: <Tenant URL>
accessStudioNonceKey: <one-time token>
deploymentModel: REMOTE
nxsUri: https://plt-eu.nxs.ifs.cloud        # or https://plt-us.nxs.ifs.cloud
mlServiceApi: api://prd.ifsmlservice.ifs.cloud
xdivServiceApi: api://prd.xdiv.ifs.cloud
```

Then redeploy the middle tier with a full restart, or the new credentials aren't picked up:

```powershell
mtctl stop
.\installer.cmd --set action=mtinstaller
mtctl start
```

The installer swaps the one-time token for a refresh token (valid for about six months) and stores it in a Kubernetes secret. On later service and release updates the secret is reused. If it's gone (for example because the Kubernetes cluster was recreated for a release update), generate a new token, update `accessStudioNonceKey`, and run the installer again.

> [!note] Which values file
> The Access Studio page calls the file `custom-values.yaml`. The 25R1 Remote Deployment Guide uses `ifscloud-values.yaml`, the file the installer reads (see [[Remote Use Place#Repository Credentials in `ifscloud-values.yaml`]]).

---

## User Management Center

If end-user AI services were bought, the **User Management Center** (Customer Admins only, one per tenant) controls who can use them. Users aren't created there: they come from your own identity provider.

1. **Add an identity provider:** any OpenID Connect provider (Microsoft Entra ID, Okta, and so on). Enter a name, copy the generated redirect URL into the provider, and enter the provider's well-known (discovery) URL, client ID, and client secret.
2. **Set up SCIM provisioning:** copy the tenant's SCIM connector URL and secret into the provider, and provision **groups** (with their members), not individual users.
3. **Map groups to tags:** tags are IFS's predefined IFS.ai roles. They're assigned to groups only.

> [!warning] Secrets expire without warning
> The client secret and the SCIM secret both expire, and sign-in or provisioning simply stops, with no alert from IFS. Set your own reminders to renew them.

Multi-factor authentication is handled by the identity provider. Deleting an identity provider blocks every user who came from it. Each tenant is set up separately.

For Microsoft Entra ID: register an app, create a client secret, add the redirect URI as a **Web** platform, and set up provisioning under **Enterprise Applications > Provisioning** with bearer authentication ([Configuring Microsoft Entra ID](https://docs.ifs.com/techdocs/ale/en/010_getting_started/095_access_studio/030_user_management_center/020_identity_providers/010_configuring_microsoft_entraid/)).

---

## See Also

- [[Remote Use Place]]: `ifscloud-values.yaml` and the management server
- [[Lifecycle Experience Overview]]: the LEC studios and roles
