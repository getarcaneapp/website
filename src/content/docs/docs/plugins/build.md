---
title: "Write a Plugin in Go"
description: "Build an Arcane plugin from one Go file with the SDK and arcane-cli plugin build."
---

You need Go 1.27 or newer and the standalone [`arcane-cli`](/docs/reference/cli/install) on your `PATH`. The CLI includes the SDK for single-file builds. No server or login is required. You can work offline, without a Go module or a hand-written manifest. Plugins compile to native binaries.

## Quickstart

1. In an empty directory, save this as `main.go`.

   ```go
   package main

   import (
   	"time"

   	"getarcane.dev/types/v3/plugin"
   )

   func main() {
   	plugin.Register(plugin.Plugin{
   		Name:        "Business Hours",
   		Version:     "1.0.0",
   		Description: "Block container restarts on weekdays from 09:00 to 17:00 UTC.",
   		Hooks: plugin.Hooks{
   			BeforeContainerRestart: func(ctx plugin.Context) error {
   				now := time.Now().UTC()
   				if now.Weekday() >= time.Monday && now.Weekday() <= time.Friday && now.Hour() >= 9 && now.Hour() < 17 {
   					return ctx.Deny("Restarts are blocked during business hours")
   				}
   				return nil
   			},
   		},
   	})
   }
   ```

2. Build the package.

   ```bash
   arcane-cli plugin build
   ```

3. Upload `business-hours.zip` in **Administration → Plugins → Store**.
4. Select **Enable background hooks**, grant `containers:restart`, and install.

The example checks UTC on the host executing the restart. It only intercepts requests passing through Arcane. The full source is `examples/plugins/business-hours/main.go`.

## Build options

```bash
arcane-cli plugin build [directory] [-o path.zip] [--target linux-amd64 --target linux-arm64]
```

- `directory` defaults to the current directory.
- `-o` sets the ZIP path.
- `--target` picks each `<os>-<arch>` to build. The defaults are `linux-amd64`, `linux-arm64`, and the builder's own OS and architecture.

The result is one ZIP of up to 32 MiB with `plugin.yaml`, a `bin/<os>-<arch>` binary per target, and the optional frontend entry. See [Package and manifest](/docs/plugins/api#package-and-manifest).

## How the builder works

The builder compiles a native binary for each target. It then runs the binary for its own OS and architecture locally with `--manifest` to read your declarations, and validates the package.

> [!IMPORTANT]
> Building runs the plugin's code on your machine. Build only trusted source. Keep declarations deterministic. Hook registration must be the same during build and execution.

## Build a Go module

To compile a directory with its own `go.mod` as a Go package, pass the path and an output file.

```bash
arcane-cli plugin build path/to/plugin -o plugin.zip
```

- Include the SDK dependency in that module.
- Before publication, use a local replacement for `getarcane.dev/types/v3` that points to the checkout's `types` directory.
- The CLI sets `GOWORK=off`.

## List available hooks

`arcane plugin hooks` is part of the Arcane server binary, not `arcane-cli`. It lists the operations you can hook and the permission each one requires. See [Plugin hooks](/docs/plugins/hooks).

```bash
arcane plugin hooks
```

To build the server binary from the root of the [Arcane repository](https://github.com/getarcaneapp/arcane), run this command. Use a different output filename if your dev server uses that binary.

```bash
go build -tags exclude_frontend -o backend/.bin/arcane ./backend/cmd
```

## SDK reference

| Field             | What it does                                                                                                                                       |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Run`             | Optional persistent worker. See [Persistent worker](/docs/plugins/api#persistent-worker).                                                          |
| `Hooks.On`        | Maps hook names to Go callbacks. Read `ctx.Hook`, `ctx.Params`, and host-specific `ctx.Config`. Return an error on failure. For a veto, return `ctx.Deny(reason)` from a before hook. |
| `Hooks.Schedules` | Maps cron expressions to callbacks.                                                                                                                |
| `Hooks.UI`        | Maps [UI targets](/docs/plugins/ui#add-ui-to-arcane) to labels.                                                                                    |
| `Commands`        | Maps public method names to callbacks. Write results into `ctx.Result`.                                                                            |
| `Activities`      | Maps registered command names to Activity titles. See [Long-running commands](/docs/plugins/api#long-running-commands).                            |

`ctx` embeds `context.Context`. Use `ctx.Call(plugin.Request{...})` to [call Arcane](/docs/plugins/api#use-arcane-operations), `ctx.Progress(percent, message)` in activities, and standard `net/http` for [outbound HTTP](/docs/plugins/api#outbound-http). Write logs to stderr.

The [example plugins](/docs/plugins/examples) cover API calls, storage, RBAC, events, jobs, UI, sign-in, and a persistent worker.

## Next steps

- [Plugin API](/docs/plugins/api) for the manifest, deadlines, workers, activities, and Arcane calls.
- [Plugin UI](/docs/plugins/ui) for forms and custom pages.
- [Publish a registry](/docs/plugins/registries#publish-a-registry) to share your plugin.
