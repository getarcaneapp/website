---
title: "Plugin API"
description: "Plugin API v1 reference for the manifest, native backend, workers, activities, HTTP endpoints, Arcane calls, and storage."
---

This is the reference for Plugin API v1. The [Go SDK](/docs/plugins/build) and `arcane-cli plugin build` generate the manifest and binaries for you.

## Package and manifest

A plugin is one ZIP of up to 32 MiB.

```text
plugin.yaml
bin/linux-amd64
bin/linux-arm64
frontend/index.html   # optional
```

```yaml
apiVersion: 1
id: retention
name: Backup storage calculator
version: 1.0.0
backend: native
targets: [linux-amd64, linux-arm64]
```

- **ID.** Use a unique folder ID of up to 64 lowercase letters, digits, hyphens, or underscores, starting with a letter or digit. The ID must match the manifest.
- **Required fields.** Supply `apiVersion: 1`, `id`, `name`, `version`, and at least one of `backend` and `frontend.entry`.
- **Binaries.** Each target has an executable at `bin/<os>-<arch>`. Arcane installs the ZIP on the manager and agents, and each node runs the executable that matches its Go OS and CPU architecture.
- **Paths.** All paths are relative to the plugin directory.

For the UI fields `frontend.form` and `frontend.entry`, see [Plugin UI](/docs/plugins/ui). For `hooks`, see [Plugin hooks](/docs/plugins/hooks). For `permissions` and `rbac`, see [Permissions and roles](/docs/plugins/permissions). For `activities`, see [Long-running commands](#long-running-commands).

## Native backend

Arcane starts one native process per enabled plugin. It lives until Arcane shuts down, and serves every command, hook, and activity for that plugin.

> [!CAUTION]
> There is no sandbox. The binary runs with Arcane's own OS permissions, including file, Docker, network, and process access. Install only plugins you trust.

- `ctx` embeds `context.Context`. Cancellation is cooperative, so pass `ctx` to blocking calls and return when `ctx.Done()` closes.
- `ctx.Config` holds this host's settings from `plugins.yaml`. Each manager and agent can use different values.
- The working directory is the plugin directory.
- Write logs to stderr. Stdin and stdout are reserved for the SDK.

| Deadline                                  | Value      |
| ----------------------------------------- | ---------- |
| Ordinary command or hook                  | 5 seconds  |
| [Activity](#long-running-commands)        | 30 minutes |
| [Worker](#persistent-worker) (`Run`)      | None       |

> [!WARNING]
> Keep secrets out of plugin configuration. Plugins can return their inputs to the browser.

## Persistent worker

Set `Run` for an optional worker that starts with the plugin and stops when Arcane shuts down.

```go
func main() {
	plugin.Register(plugin.Plugin{
		Name:    "Heartbeat",
		Version: "1.0.0",
		Run: func(ctx plugin.Context) error {
			ticker := time.NewTicker(time.Minute)
			defer ticker.Stop()
			for {
				select {
				case <-ctx.Done():
					return nil
				case <-ticker.C:
					log.Println("still running") // log writes to stderr
				}
			}
		},
	})
}
```

- Commands run concurrently with the worker. Guard shared state with a mutex or channels.
- The worker's Arcane calls use the plugin's [background permissions](/docs/plugins/hooks#run-in-the-background).

## HTTP endpoints

Use `/api/agents/{id}/plugins` with the environment ID, or `0` for the manager. These paths are relative to it.

| Request                           | Purpose                    |
| --------------------------------- | -------------------------- |
| `GET`                             | List plugins.              |
| `GET /{pluginId}/page`            | Fetch the page source.     |
| `POST /{pluginId}/api/{method}`   | Run a command.             |

The request body is the command's params as a plain JSON object. The response wraps the command's result in `data`. For an [activity command](#long-running-commands), the result is `{activityId}`.

```bash
curl -X POST "$ARCANE_URL/api/agents/0/plugins/retention/api/estimate" \
  -H "Content-Type: application/json" \
  -d '{"size": 4.5}'
```

From a plugin page, `arcane.call('estimate', { size: 4.5 })` does the same.

## Long-running commands

Map registered command names to Activity titles with `Activities` in Go, or `activities` in the manifest. A call to one of these commands returns `{activityId}` right away, and the command keeps running for up to 30 minutes.

```go
plugin.Register(plugin.Plugin{
	Name:       "Image cleanup",
	Version:    "1.0.0",
	Commands:   map[string]plugin.Handler{"cleanup": cleanup},
	Activities: map[string]string{"cleanup": "Clean up images"},
})

func cleanup(ctx plugin.Context) error {
	if err := ctx.Progress(50, "Removing unused images"); err != nil {
		return err
	}
	return nil
}
```

- Report progress with `ctx.Progress(percent int, message string) error`, and return its error.
- Users follow and cancel the run in [Activities](/docs/docker/activity). Cancellation closes `ctx.Done()`.

## Outbound HTTP

Use Go's standard `net/http` with `ctx`, so requests stop when the call is cancelled.

```go
req, err := http.NewRequestWithContext(ctx, http.MethodPost, "https://hooks.example.com/notify", strings.NewReader(`{"text":"Restart finished"}`))
if err != nil {
	return err
}
req.Header.Set("Content-Type", "application/json")
resp, err := http.DefaultClient.Do(req)
if err != nil {
	return err
}
defer resp.Body.Close()
ctx.Result["status"] = resp.StatusCode
```

## Use Arcane operations

Call Arcane's own API with `ctx.Call`. Use operation IDs from Arcane's [OpenAPI schema](/docs/reference/api).

```go
data, err := ctx.Call(plugin.Request{
	Operation: "get-container",
	Path:      map[string]string{"containerId": "abc123"},
})
```

- Plugin [permission grants](/docs/plugins/permissions) apply to these SDK calls and to `arcane.api` in the browser, not to the native process itself.
- The user's own permissions still apply on interactive calls.
- The API supports published JSON operations guarded by Arcane permissions, including action-specific permissions.
- Arcane supplies the local environment ID.
- Agents can call their own environment operations. Manager installations can also call permissioned manager operations.
- Plugin recursion, authentication, admin-only endpoints, file transfers, and streams are excluded.

> [!CAUTION]
> An action may already have run when a call returns an error. Avoid automatic retries.

### From a custom page

```js
const { data } = await arcane.api('list-containers', { query: { all: 'true' } });
await arcane.api('container-action', {
	path: { containerId: data[0].id },
	query: { action: 'restart' }
});
```

- The helper resolves to the original JSON response and throws on HTTP errors.
- Pass path and query values as strings, and JSON input as `body`.
- Use `arcane.call('restart', { containerId })` when the plugin needs its own command logic or permission check.

## Storage

Commands also have private `storage.get`, `storage.set`, and `storage.delete` operations.

```go
_, err := ctx.Call(plugin.Request{
	Operation: "storage.set",
	Path:      map[string]string{"key": "last-stop"},
	Body:      ctx.Params,
})
```

- Keys follow the plugin ID format.
- Values are JSON, up to 64 KiB per key.
- Values are shared by all users of that plugin on that node.
- A missing key returns `null`.

Protect commands that expose stored data with [command permissions](/docs/plugins/permissions#register-permissions-and-roles).
