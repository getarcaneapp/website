---
title: "Plugin Hooks"
description: "Run plugin code on startup, events, schedules, Arcane actions, and sign-in."
---

The [Go SDK](/docs/plugins/build) generates the `hooks` map in `plugin.yaml` from your Go callbacks. This is what it looks like.

```yaml
hooks:
  ui.sidebar: Maintenance
  lifecycle.start: snapshot
  schedule.snapshot: '*/15 * * * *'
  event.container.stop: stopped
  'event.*': record
  action.before.container-action: check
  action.after.container-action: record
```

- Arcane sends the actual `hook` name alongside `method`, `params`, and `config` to the backend.
- A method can serve multiple hooks.
- Hook handlers are private to Arcane. UI buttons and forms call ordinary commands under the signed-in user's permissions.
- For `ui.*` entries, see [Add UI to Arcane](/docs/plugins/ui#add-ui-to-arcane).
- Hooks have the 5-second limit of ordinary calls. See [Native backend](/docs/plugins/api#native-backend).

## Check and observe actions

Use `action.before.<operationId>` and `action.after.<operationId>` for permissioned reads and writes. To list them, run this command with the Arcane server binary, not `arcane-cli`.

```bash
arcane plugin hooks
```

- Public routes, admin-only routes without a named permission, and plugin management are excluded.
- The executing manager or agent runs hooks after route authorization and before handler validation.
- Calls made from an action hook skip action hooks to prevent recursion.
- Only plugins granted the operation's specific background permission participate. For instance, checking restarts needs `containers:restart`. See [Run in the background](#run-in-the-background).
- An exact operation or event takes precedence over `*` within each plugin.

### Hook parameters

Read `params.operation`, `params.method`, `params.permission`, `params.action`, and `params.path`, such as `path.containerId`. Headers and request bodies stay private.

### Before hooks

Before hooks run in plugin ID order. Return `{}` to continue, or a `deny` reason to stop the request with HTTP 403.

```json
{ "deny": "Maintenance in progress" }
```

A failed check stops the request with HTTP 503. In Go, return `ctx.Deny(reason)`.

### After hooks

After hooks receive `params.status` when the handler returns, including failed requests. They cannot change the result. Vetoed requests skip after hooks.

## Run in the background

Enable background hooks during [install](/docs/plugins/install), or set `backgroundPermissions` in `plugins.yaml`.

```yaml
plugins:
  maintenance:
    enabled: true
    backgroundPermissions: [containers:list, containers:restart]
```

- Omitting `backgroundPermissions` disables background hooks.
- Set it to an explicit list of declared permissions, or `[]` for hooks that need no Arcane permissions.
- Runs use a separate local plugin identity. The same grants apply to Arcane calls from the [persistent worker](/docs/plugins/api#persistent-worker).
- Only the manager receives organization-wide rights. Agents can use environment permissions on their own node.
- A user cannot invoke registered background methods through the command endpoint.

### Lifecycle

`lifecycle.start` runs at startup and on live activation. `lifecycle.stop` runs during graceful shutdown.

### Events

`event.container.stop: stopped` calls `stopped` with `params` containing `type`, `id`, `resourceId`, and `resourceName`.

- Delivery is best effort.
- Each plugin queues up to 32 events.
- Events attributed to background plugins are skipped.

### Schedules

`schedule.snapshot: "*/15 * * * *"` registers a job using Arcane's scheduler. Return an object containing a nonempty `error` string to report failure.

## Handle sign-in

Map `auth.signIn` to a backend method such as `signin`.

```yaml
hooks:
  auth.signIn: signin
```

- Only one plugin can handle `auth.signIn` on the manager. A global administrator must select it separately after installation.
- Arcane supplies `params.ip`, `params.userAgent`, and the plugin's own `params.secret` from `ARCANE_PLUGIN_<UPPERCASE_ID>_SECRET` or its `_FILE` secret.
- The hook can't call Arcane through `ctx.Call`.
- Return an empty object to decline, or return `username` and `password` for Arcane to verify through local authentication.
- Credentials stay on the manager.
- Failed authentication or required MFA leaves the regular login screen available.

The [Auto-login](/docs/plugins/auto-login) plugin is a complete example.
