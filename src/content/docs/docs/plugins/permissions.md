---
title: "Permissions and roles"
description: "Declare which Arcane operations a plugin needs and restrict individual commands to selected users."
---

> [!WARNING]
> Plugins are in [preview](/docs/plugins). This API may change at any time, without backward compatibility.

## Request Arcane permissions

For a plugin that lists containers, add this field to `plugin.Plugin` in Go.

```go
Permissions: []string{"containers:list"},
```

The CLI copies the request into the package manifest. A global administrator reviews the list in the Store. For a manual install, grant the same permissions in the machine's [settings file](/docs/plugins/configure).

```yaml
plugins:
  inventory:
    enabled: true
    permissions: [containers:list]
```

Arcane checks the grants when enabling the plugin. For an interactive [API call](/docs/plugins/api#use-arcane-operations), the caller must also have the required operation and resource access. Unattended calls use [background permissions](/docs/plugins/hooks#run-in-the-background).

> [!CAUTION]
> These grants apply to `ctx.Call` and `arcane.api`. The native executable runs with Arcane's OS permissions, and a custom page can act as the signed-in user.

### Wildcard grants

A settings grant of `permissions: ["*"]` accepts every permission the plugin requests, including future additions. If the manifest also requests `"*"`, the plugin can call any supported operation the caller can access. It can also offer [roles](#plugin-roles) with any built-in Arcane permission, but not with another plugin's permissions. Background access still lists each permission separately for you to approve. Prefer explicit grants.

## Register permissions and roles

Suppose the plugin ID is `inventory` and its `Commands` map includes `export`. Add these fields to the plugin declaration to protect that command and propose a role.

```go
Permissions: []string{"containers:list"},
RBAC: plugin.RBAC{
	Permissions: []string{"export"},
	Roles: []plugin.Role{
		{Name: "Reporter", Permissions: []string{"export", "containers:list"}},
	},
},
```

Users now need `plugin:inventory:export` in addition to `plugins:execute` to run the command. Register the plugin on the manager so this permission appears in the role editor. The [Plugin User role](/docs/plugins/access) alone covers only the general plugin permissions.

### Plugin roles

1. During installation, choose **Create unassigned roles on the manager**. For manual setup, use `allowRoles: true`.
2. Open the role editor and review **inventory / Reporter**. Arcane includes plugin execution and prerequisite permissions.
3. [Assign the role](/docs/access/roles#assign-a-role) to users or groups on the intended environments.

An existing role with the same name stays unchanged. Review its permissions separately if the plugin changes.
