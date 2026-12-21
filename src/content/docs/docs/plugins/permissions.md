---
title: "Plugin Permissions and Roles"
description: "Request Arcane permissions for a plugin, protect its commands, and register plugin roles."
---

## Request Arcane permissions

Declare the Arcane permissions your plugin needs in `plugin.yaml`.

```yaml
permissions: [containers:list, containers:read, containers:restart]
```

The operator grants them under the plugin ID in `plugins.yaml`.

```yaml
plugins:
  maintenance:
    enabled: true
    permissions: [containers:list, containers:read, containers:restart]
```

- A missing grant prevents activation.
- Grants limit only Arcane calls made through the SDK and `arcane.api`. The native binary itself runs with Arcane's OS permissions. See [Native backend](/docs/plugins/api#native-backend).
- The user's own permissions and resource restrictions still apply on every interactive call.
- The **Plugin User** role alone grants no Docker operations. See [Plugin access](/docs/plugins/access).

### Wildcard grants

Use `permissions: ["*"]` in settings to accept every permission requested by a trusted plugin, including future updates. With the same wildcard in the manifest, the plugin can use all supported operations available to the caller.

> [!WARNING]
> Prefer explicit lists. A widget can make calls as soon as it loads.

## Register permissions and roles

List command names under `rbac.permissions`.

```yaml
rbac:
  permissions: [restart, history]
  roles:
    - name: Operator
      permissions: [restart, history, containers:restart]
```

- `restart` requires `plugin:maintenance:restart` in addition to `plugins:execute`.
- Arcane still checks `containers:restart` for the native operation.
- Other interactive commands require `plugins:execute`.
- Install on the manager to publish these permissions in the role editor.

### Plugin roles

With `allowRoles: true` on the manager, each `rbac.roles` entry creates an editable role named `<id> / <name>`, such as **maintenance / Operator**.

- The role uses the listed command names and declared Arcane permissions.
- Arcane includes plugin execution and prerequisites.
- Existing roles remain untouched.
- Administrators assign roles, and can remove them after disabling the plugin. See [Roles & Permissions](/docs/access/roles).
- Agents enforce the permissions forwarded by the manager.
