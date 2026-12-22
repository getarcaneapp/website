---
title: "Give users access"
description: "Choose who can see plugin pages and run commands on each environment."
---

## Give a user access

1. [Assign the built-in Plugin User role](/docs/access/roles#assign-a-role) to a user or group. Choose a specific environment or grant global access.
2. Have the user open **Plugins (Preview) → Manage → Installed** and check that the environment is listed next to **Installed on** for the plugin.
3. For Plugin storage, select **Open** and then **Rescan**. This checks both page and command access.

Only global administrators can install code, manage sources or choose a sign-in provider.

> [!NOTE]
> If you already had a custom role named **Plugin User**, upgrading renames it to **Plugin User (`<role-id>`)**. Its permissions and members stay the same.

## Choose individual permissions

Use a [custom role](/docs/access/roles#create-a-custom-role) for more specific access. **Plugin User** includes all three permissions below.

| Permission | Allows the user to |
| --- | --- |
| `plugins:list` | View plugin names and status. |
| `plugins:read` | Open plugin pages. |
| `plugins:execute` | Run plugin commands. |

A user who can open a page may still need a [plugin-specific permission](/docs/plugins/permissions#register-permissions-and-roles) for a command. Calls through the Arcane API also require the underlying operation's permission, such as `containers:list`.

## Where plugins run

A plugin page runs commands on every environment in view where you have access. Access on one agent gives no access to another. If a page reports that one environment failed, check the role assignment there.
