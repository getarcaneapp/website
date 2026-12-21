---
title: "Plugin Access"
description: "Let users open plugin pages and run plugin commands with the Plugin User role."
---

## Give a user access

Assign the built-in **Plugin User** role to a user or group on one environment or globally. See [Assign a role](/docs/access/roles#assign-a-role).

| Permission        | Lets the user                |
| ----------------- | ---------------------------- |
| `plugins:list`    | View the plugin inventory.   |
| `plugins:read`    | Open plugin pages.           |
| `plugins:execute` | Run plugin commands.         |

[Custom roles](/docs/access/roles#create-a-custom-role) can grant these separately with their prerequisites.

> [!NOTE]
> The **Plugin User** role does not grant access to install code across the fleet. It also grants no Docker operations. A plugin that restarts containers still needs the user to hold `containers:restart`. Plugins can also register their own roles. See [Permissions and roles](/docs/plugins/permissions).

## Where plugins run

Plugins run on the environment where they are installed. The manager forwards calls to an agent through the existing agent tunnel.

- The manager and the target agent must both support plugins.
- [Store installs](/docs/plugins/install) send the plugin to every enrolled agent.
- For [manual installs](/docs/plugins/configure), place the package on each agent that needs it.
- The same ID can have different versions and settings on different agents.
