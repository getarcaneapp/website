---
title: "Plugin API"
description: "Reference for native packages, commands, workers, Activities and calls to Arcane."
---

> [!WARNING]
> Plugins are in [preview](/docs/plugins). This API may change at any time, without backward compatibility.

The [Go quickstart](/docs/plugins/build) creates a complete plugin. This page explains what the CLI packages and how the running plugin communicates with Arcane.

## Package and manifest

`arcane-cli plugin build` generates a ZIP containing the following files.

| Path | Contents |
| --- | --- |
| `plugin.yaml` | Generated manifest at the ZIP root, up to 64 KiB. |
| `bin/<os>-<arch>` | One executable per [build target](/docs/plugins/build#choose-build-targets), up to eight targets. |
| `dist/index.html` | Optional custom page at the path declared in `Frontend.Entry`, up to 2 MiB. |

The compressed ZIP limit is 32 MiB. The manifest requires `apiVersion: 1`, `backend: native`, a nonempty `targets` list, `id`, `name` and `version`. A page or form is optional.

Use a stable ID of up to 64 lowercase letters, digits, hyphens or underscores. Start with a letter or digit. The directory name under `data/plugins/` must match the ID.

## Native backend

Arcane starts a native process for each enabled plugin on each machine. The working directory is the plugin directory. Write logs to stderr. The SDK uses stdin and stdout for communication.

| Field on `plugin.Plugin` | When it runs |
| --- | --- |
| `Commands` | On request. Cancellation follows the request context. |
| `Activities` | Named commands queued as Activities, with up to 30 minutes of execution time. |
| `Run` | Once per process, alongside commands, until it returns or the plugin stops. |
| `Hooks.On` and `Hooks.Schedules` | On a matching [hook or schedule](/docs/plugins/hooks), with a five-second deadline. |

A handler takes a `plugin.Context` and returns an error. Read `ctx.Params` for caller input and `ctx.Config` for [machine-local settings](/docs/plugins/configure). Write response fields to `ctx.Result`. The SDK sends an ordinary command error as an `error` field.

Pass `ctx` to blocking operations. Cancellation is cooperative. Protect shared state with channels or a mutex because handlers can run concurrently.

## Persistent worker

Use `Run` to keep a connection open or watch for changes between calls. For example, this worker writes a heartbeat to stderr until Arcane stops it. The snippet uses Go's `time` and `log` packages.

```go
Run: func(ctx plugin.Context) error {
	ticker := time.NewTicker(time.Minute)
	defer ticker.Stop()
	for {
		select {
		case <-ctx.Done():
			return nil
		case <-ticker.C:
			log.Println("worker active")
		}
	}
},
```

The worker starts with the plugin. Its Arcane API calls use the plugin's [background permissions](/docs/plugins/hooks#run-in-the-background).

## Long-running commands

Register a command in `Commands` and give it a title under the same key in `Activities`.

```go
Commands:   map[string]plugin.Handler{"scan": scan},
Activities: map[string]string{"scan": "Scan files"},
```

The caller receives an `activityId` immediately. Users can track or cancel the run under [Activities](/docs/docker/activity). Report progress from the handler and stop if the call fails.

```go
if err := ctx.Progress(50, "Scanned half the files"); err != nil {
	return err
}
```

Use a percentage from 0 to 100 and a nonempty message. Check `ctx.Err()` between batches. If the page needs the results later, save them in [storage](#storage) and expose a separate command to read them.

## Use Arcane operations

Look up the operation ID in the instance's [OpenAPI document](/docs/reference/api). For example, declare `Permissions: []string{"containers:list"}` and grant that permission during installation. Then call the operation from a Go handler.

```go
response, err := ctx.Call(plugin.Request{
	Operation: "list-containers",
	Query:     map[string]string{"all": "true"},
})
if err != nil {
	return err
}
ctx.Result["response"] = response
return nil
```

The bridge supports permissioned JSON operations with responses up to 1 MiB. The manager can call manager operations and its local environment. Agents can call their own environment. Arcane supplies the environment ID.

[Plugin grants and user permissions](/docs/plugins/permissions) both apply to interactive calls. Operations without a named permission, plugin management, streams and file transfers are outside the bridge.

### From a custom page

```ts
const { byEnvironment, failedEnvironments } = await arcane.api("list-containers", {
	query: { all: "true" },
});
```

Supply path and query values as strings and JSON input as `body`. The operation runs on every environment in view. Each entry in `byEnvironment` has the response body in `data`, and HTTP errors go in `failedEnvironments`. Add `environments: ["0"]` to the options to run a manager operation, or use another environment ID to target one agent. Use `arcane.call` for the plugin's own commands.

## Outbound HTTP

Use Go's standard `net/http` client. Pass the handler context and set a timeout for the remote service.

```go
req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
if err != nil {
	return err
}
client := &http.Client{Timeout: 3 * time.Second}
resp, err := client.Do(req)
if err != nil {
	return err
}
defer resp.Body.Close()
ctx.Result["status"] = resp.StatusCode
return nil
```

## Storage

Use `storage.set`, `storage.get` and `storage.delete` through `ctx.Call`. Specify the key in `Path`. Supply a JSON value in `Body` when writing.

```go
_, err := ctx.Call(plugin.Request{
	Operation: "storage.set",
	Path:      map[string]string{"key": "last-scan"},
	Body:      ctx.Result,
})
return err
```

Keys follow the plugin ID rules. Each value can hold up to 64 KiB. A missing key returns `null`. The data belongs to this plugin on this machine and is shared across users. [Protect commands](/docs/plugins/permissions#register-permissions-and-roles) that expose sensitive results.

## HTTP endpoints

To run the [quickstart](/docs/plugins/build) command from outside Arcane, set `ARCANE_URL` to the manager URL and `ARCANE_API_KEY` to an [API key](/docs/reference/api#generating-an-api-key) with plugin execution access.

```bash
curl "$ARCANE_URL/api/agents/0/plugins/node-clock/api/check" \
  -H "X-Api-Key: $ARCANE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'
```

Use `0` for the manager or an agent ID for a remote environment. Send command parameters as a JSON object. The response wraps the command result in `data`.

To list plugins or run a command on several environments, separate their IDs with commas, such as `/api/agents/0,<agent-id>/plugins`. Each result is in `environments`, and failures are in `failedEnvironments`. Running a command this way requires `plugins:execute` on every environment in the list.

| Request | Purpose |
| --- | --- |
| `GET /api/agents/{id}/plugins` | List plugins. |
| `GET /api/agents/{id}/plugins/{pluginId}/page` | Fetch page source. |
| `POST /api/agents/{id}/plugins/{pluginId}/api/{method}` | Run a command. |

Global administrators can also manage packages on the manager. For a registry install, include the reviewed `registryUrl` and `sha256`.

| Request | Purpose |
| --- | --- |
| `GET /api/plugins/store` | Browse packages. |
| `POST /api/plugins/store` | Upload a ZIP. |
| `PATCH /api/plugins/store/registries` | Manage registry sources. |
| `POST /api/plugins/store/{pluginId}/install` | Install and distribute a package. Add `"sync": true` to resend an installed plugin without enabling a disabled one. |
| `DELETE /api/plugins/store/{pluginId}?environmentId={id}&distributed=false` | Uninstall a local package on one machine. |
| `DELETE /api/plugins/store/{pluginId}?environmentId=0&distributed=true` | Uninstall a distributed package on the manager and enabled agents. |
| `PUT /api/plugins/signin` | Select or clear the sign-in provider. |
