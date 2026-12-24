---
title: "Hooks and schedules"
description: "Respond to events, check an action before it runs or schedule work on each machine."
---

> [!WARNING]
> Plugins are in [preview](/docs/plugins). This API may change at any time, without backward compatibility.

Register callbacks in `plugin.Hooks`. The SDK generates the manifest entries. Arcane gives each hook five seconds to finish by default. For continuous work, use a [persistent worker](/docs/plugins/api#persistent-worker).

## Check and observe actions

To block restarts during a maintenance window, add this field to the `plugin.Plugin` declaration of a dedicated plugin. Import `time` and `getarcane.dev/types/v3/plugin`.

```go
Hooks: plugin.Hooks{
	BeforeContainerRestart: func(ctx plugin.Context) error {
		if time.Now().UTC().Hour() == 2 {
			return ctx.Deny("Restarts are paused from 02:00 to 03:00 UTC")
		}
		return nil
	},
},
```

The SDK requests `containers:restart` automatically for this shortcut. Grant that permission for background use when installing. This check applies to restarts through Arcane on the machine executing the request.

For other operations, register `action.before.<operationId>` or `action.after.<operationId>` in `Hooks.On`. Run `arcane plugin hooks` with the **server binary** to list the operations and required permissions. The standalone `arcane-cli` builds packages.

### Hook parameters

Read `ctx.Hook` for the hook name. `ctx.Params` contains `operation`, `method`, `permission`, `action` and `path`. The path includes parameters such as `containerId`. Headers stay private. Action hooks receive the JSON request body only when they opt in.

### Read or change a request

For example, add a default restart policy when creating a container. Request `containers:create` and grant it for background use. Put these fields inside `plugin.Hooks`.

```go
On: map[string]plugin.Handler{
	"action.before.create-container": func(ctx plugin.Context) error {
		body, ok := ctx.Params["body"].(map[string]any)
		if !ok {
			return nil
		}
		if _, set := body["restartPolicy"]; set {
			return nil
		}
		body["restartPolicy"] = "unless-stopped"
		return ctx.SetBody(body)
	},
},
Options: map[string]plugin.HookOptions{
	"action.before.create-container": {Body: true, TimeoutSeconds: 10},
},
```

`ctx.SetBody` replaces the entire request. Later hooks see the replacement before Arcane validates and runs it. After hooks can read the body but cannot replace it. When a matching hook requests the body of a JSON operation, Arcane rejects requests larger than 4 MiB with HTTP 413.

> [!WARNING]
> Request bodies can contain secrets. Enable `Body` only for operations you need and avoid logging the payload.

### Change a deadline

Set `TimeoutSeconds` from 1 to 1,800 for an action, event or schedule. Zero uses the five-second default. Key `Hooks.Options` by the registered hook name or the exact cron expression from `Hooks.Schedules`. A before hook delays the caller until the check finishes.

### Before hooks

Arcane runs checks after authorization in plugin ID order. Returning `nil` allows the request to continue. Returning `ctx.Deny(reason)` stops it with HTTP 403. A failed check stops it with HTTP 503.

Only plugins with the action's background permission participate. Calls from an action hook skip further action hooks to avoid recursion.

When a request covers several agents, each one runs its own hooks for its part of the request. A check on the manager can't block an action on an agent.

### After hooks

Read `ctx.Params["status"]` to see the HTTP status after the handler runs. An after hook cannot change the response. A veto skips the handler and after hooks.

## Run in the background

During installation, select **Allow background access to the Arcane API** and choose the required permissions. For the restart example, a manual [settings file](/docs/plugins/configure) would contain the following entry if the plugin ID is `restart-window`.

```yaml
plugins:
  restart-window:
    enabled: true
    permissions: [containers:restart]
    backgroundPermissions: [containers:restart]
```

Omitting `backgroundPermissions` disables lifecycle, event, schedule and action hooks. An empty list (`[]`) enables hooks that need no API permissions. Background calls use the plugin's identity. An agent can operate only on its own environment.

### Lifecycle

Use `lifecycle.start` for activation and `lifecycle.stop` for graceful shutdown. Register both by name in `Hooks.On`.

### Events

For a specific event, use a key such as `event.container.stop`. Use `event.*` to receive all matching events. An exact match takes precedence. The callback receives `type`, `id`, `resourceId` and `resourceName` in `ctx.Params`.

Each plugin queues up to 32 events. Delivery is best effort. Arcane skips events attributed to background plugins.

### Schedules

Use a cron expression as the key in `Hooks.Schedules`. For example, this calls a handler named `snapshot` every 15 minutes on each machine with background hooks enabled.

```go
Hooks: plugin.Hooks{
	Schedules: map[string]plugin.Handler{"*/15 * * * *": snapshot},
},
```

## Handle sign-in

Register `auth.signIn` in `Hooks.On`. A global administrator must select the provider on the manager. Only one plugin can handle sign-in at a time.

Arcane supplies `ip`, `userAgent` and `secret` in `ctx.Params`. The secret comes from `ARCANE_PLUGIN_<UPPERCASE_ID>_SECRET` or its `_FILE` variant. The sign-in hook cannot use `ctx.Call`.

Leave the result empty to decline. Otherwise, return `username` and `password` in `ctx.Result` for Arcane to verify through local authentication. See [Auto-login](/docs/plugins/auto-login) for a working example.
