---
title: "SCIM Provisioning"
description: "Let your identity provider create, update, deactivate and delete Arcane users and groups."
---

SCIM 2.0 lets an identity provider such as Okta, Microsoft Entra ID, Authentik or Keycloak manage Arcane accounts before anyone signs in. It handles accounts and group membership. Users still sign in through [OIDC](/docs/access/sso).

## Set up SCIM

You need to be a **global administrator**. Your identity provider must be able to reach Arcane at the address in `ARCANE_APP_URL`.

1. Set up [OIDC](/docs/access/sso) and turn on account merging, so a user's first sign-in joins the account SCIM created. Merging matches accounts by verified email.
2. Go to **System → Authentication → SCIM**, turn on **SCIM Provisioning** and select **Save**.
3. Copy the **SCIM Base URL**. It looks like `https://<your-arcane-url>/api/scim/v2`.
4. Select **Generate Token** and copy the token. Arcane shows it once.
5. In your identity provider, add a SCIM connector with that URL and **bearer token** authentication.
6. Assign a test user in your identity provider and start a sync. Check that the user appears under **System → Users**.

The token only works on the SCIM endpoints, and regular API keys don't work there. **Rotate Token** replaces it immediately, so syncing stops until you update your identity provider. **Revoke Token** stops provisioning without changing existing users.

## Give provisioned users access

SCIM doesn't assign roles, so a new account has no permissions of its own.

1. Push a group from your identity provider. It appears under **System → Groups**.
2. [Assign roles](/docs/access/roles#user-groups) to that group in Arcane.

Members get the group's roles, and lose them when your identity provider removes them from the group. Members you add by hand in Arcane stay in the group.

## What syncs

| Change in your identity provider | Result in Arcane |
| --- | --- |
| Create or update a user | Sets the username, display name, primary email and active state. |
| Deactivate a user | Disables the account. |
| Delete a user | Deletes the account. |
| Create or update a group | Sets the group name and its SCIM members. |
| Delete a group | Deletes the group, including the roles it granted. |

Arcane refuses a change that would leave it without a global administrator.

## Existing accounts and groups

Your identity provider only sees users and groups created through SCIM.

- **OIDC users:** Arcane links an existing account when the SCIM `externalId` equals the user's OIDC subject and the username or email matches.
- **Local users:** a matching username or email returns a conflict (`409`). Rename or remove the local account first.
- **LDAP users:** LDAP keeps control of these accounts, so SCIM can't change them.
- **Groups:** a group with the same name returns a conflict. Rename the existing group first.

## Supported features

| Feature | Support |
| --- | --- |
| Resources | Users and groups, with create, read, replace, patch and delete |
| Filters | `eq` on `userName`, `displayName` and `externalId` |
| Page size | Up to 100 results |
| Request size | Up to 1 MB |
| Bulk operations, sorting, ETags, password sync and `/Me` | Not supported |

## Troubleshooting

- **`401`:** the token is wrong, revoked or was rotated. Generate a new one and update your identity provider.
- **`403`:** **SCIM Provisioning** is off.
- **`409`:** the username, email or group name is already in use. See [Existing accounts and groups](#existing-accounts-and-groups).
- **`429`:** your identity provider sent too many requests. Arcane allows 600 per minute from each IP address, with bursts of 100.
- **A user has two accounts:** account merging was off, or the OIDC email wasn't verified. Turn on merging and remove the duplicate.
