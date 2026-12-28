---
title: "CLI Accounts & Access"
description: "Manage your account, users, groups, roles, API keys, MFA, and SCIM with arcane-cli."
---

> [!IMPORTANT]
> MFA, passkeys, personal API keys, and the SCIM token need a signed-in user. An API key can't change them. Sign in with `arcane-cli auth login --username <name>`, which replaces the API key in your config.

## Your account

```bash
arcane-cli auth me
arcane-cli auth password
arcane-cli auth profile update --display-name "Alex Doe" --time-format 24h
```

Create a personal API key, which has the same permissions as your account:

```bash
arcane-cli auth api-keys create laptop
```

### MFA and passkeys

Add a passkey [in the web UI](/docs/access/passkeys) first. Turning on MFA prints 10 recovery codes once.

```bash
arcane-cli auth passkeys list
arcane-cli auth mfa status
arcane-cli auth mfa enable
arcane-cli auth mfa recovery
```

`recovery` replaces your recovery codes. Accounts without a password must use the web UI.

## Users

The CLI asks for the new user's password. A user without a role can sign in but can't do anything.

```bash
arcane-cli admin users create --username alex --email alex@example.com --role Editor
arcane-cli admin users list
arcane-cli admin users password alex
```

`password` signs that user out everywhere. Their API keys keep working.

## Roles

Write a role as `<role>`, or limit it to an agent or a single resource:

| Format                                 | Example                                |
| -------------------------------------- | -------------------------------------- |
| `<role>`                               | `Editor`                               |
| `<role>:<agent>`                       | `Viewer:production`                    |
| `<role>:<agent>:<type>:<resource ID>`  | `Deployer:production:project:<id>`     |

`assign` replaces every role you gave the user by hand. Roles from groups, OIDC, or LDAP stay.

```bash
arcane-cli admin roles assign alex --role Editor:production --role Viewer
arcane-cli admin roles assignments alex
```

Create your own role. `permissions` lists what you can grant:

```bash
arcane-cli admin roles permissions
arcane-cli admin roles create --name "Log reader" -p containers:list -p containers:logs
```

See [Roles & Permissions](/docs/access/roles).

## Groups

```bash
arcane-cli admin groups create "Platform Team" --member alex --role Editor
arcane-cli admin groups members add "Platform Team" sam
arcane-cli admin groups roles add "Platform Team" Viewer:production
arcane-cli admin groups get "Platform Team"
```

## Identity providers

Map a group or claim from your identity provider to an Arcane group or role:

```bash
arcane-cli admin groups mappings create platform-eng "Platform Team"
arcane-cli admin oidc create --claim docker-admins --role Admin
```

Sync your LDAP directory now:

```bash
arcane-cli admin ldap sync
```

For [SCIM](/docs/access/scim), `status` shows the base URL. `rotate` creates the token, or replaces it:

```bash
arcane-cli admin scim status
arcane-cli admin scim rotate
```

> [!WARNING]
> The old SCIM token stops working immediately. Your identity provider can't sync until you give it the new one.

## API keys for automation

Grant only the permissions the key needs. Add `@<agent-id>` to limit one to an agent. This takes the ID, not the name.

```bash
arcane-cli admin api-keys create ci -p projects:deploy@0 -p projects:list@0 --expires-at 2027-06-30T00:00:00Z
arcane-cli admin api-keys list --expires-within 30
```

For CI without a stored key, use [Federated Credentials](/docs/access/federated-credentials).
