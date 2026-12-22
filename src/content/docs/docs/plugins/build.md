---
title: "Build your first plugin"
description: "Create a sidebar page that shows the time, hostname and platform of the machine running Arcane."
---

> [!WARNING]
> Plugins are in [preview](/docs/plugins). This API may change at any time, without backward compatibility.

You'll build **Node clock** in one Go file. Arcane renders the button and results. You choose which environment it runs on, so you can compare the clocks on your manager and agents.

## Check your tools

Install Go 1.27 or later and the standalone [Arcane CLI](/docs/reference/cli/install) with plugin support. You can build locally without signing in.

```bash
go version
arcane-cli plugin build --help
```

If your CLI lacks `plugin build`, you can build the CLI from the matching [Arcane](https://github.com/getarcaneapp/arcane) preview checkout. From its root, run the following commands in the same shell.

```bash
mkdir -p ./bin
go build -o ./bin/arcane-cli ./cli
export PATH="$PWD/bin:$PATH"
```

## Create the plugin

Create an empty directory named `node-clock`. Save this as `node-clock/main.go`.

```go
package main

import (
	"os"
	"runtime"
	"time"

	"getarcane.dev/types/v3/plugin"
)

func main() {
	plugin.Register(plugin.Plugin{
		ID:      "node-clock",
		Name:    "Node clock",
		Version: "1.0.0",
		Hooks:   plugin.Hooks{UI: map[string]string{"sidebar": "Node clock"}},
		Frontend: plugin.Frontend{
			Form: &plugin.Form{
				Method: "check",
				Submit: "Check time",
				Results: map[string]string{
					"host":     "Hostname",
					"platform": "Platform",
					"utc":      "UTC time",
				},
			},
		},
		Commands: map[string]plugin.Handler{"check": check},
	})
}

func check(ctx plugin.Context) error {
	host, err := os.Hostname()
	if err != nil {
		return err
	}
	ctx.Result["host"] = host
	ctx.Result["platform"] = runtime.GOOS + "-" + runtime.GOARCH
	ctx.Result["utc"] = time.Now().UTC().Format(time.RFC3339)
	return nil
}
```

The form's `Method` matches the key in `Commands`. Each key in `Results` labels a value that `check` writes to `ctx.Result`. In Docker, the hostname belongs to the Arcane container.

## Build and install

> [!CAUTION]
> The CLI runs the plugin on your machine with `--manifest` to read its declarations. Only build source you trust.

1. From the parent directory, run the build.

   ```bash
   arcane-cli plugin build ./node-clock
   ```

2. Open **Plugins (Preview) → Manage → Store → Upload ZIP** and select `node-clock.zip`.
3. Select **Review install**. This example requests no Arcane API permissions. Confirm you trust the code and choose **Install everywhere**.
4. Open **Plugins (Preview) → Node clock** and select **Check time**. You should see a hostname, a platform like `linux-arm64` and the current UTC time.

To test on just one machine, use [manual installation](/docs/plugins/configure#install-a-plugin-manually) instead of steps 2 and 3.

## Choose build targets

The default ZIP includes the build machine and all seven Arcane release targets.

| OS | Targets |
| --- | --- |
| Linux | `linux-386`, `linux-amd64`, `linux-arm` (ARMv7), `linux-arm64`, `linux-riscv64` |
| macOS | `darwin-amd64`, `darwin-arm64` |

Use `--target` to include only the platforms you specify. Include the manager and every agent that should run the plugin. Use `-o` or `--archive` to set the ZIP path.

```bash
arcane-cli plugin build ./node-clock --target linux-amd64 --target linux-arm64 -o clock-linux.zip
```

## Grow beyond one file

You can split a plugin across several Go files in the same directory. Without a `go.mod`, the CLI compiles them together using its embedded SDK. Platform-specific files such as `disk_linux.go`, build tags and `//go:embed` work as usual. For external dependencies, add a Go module with the `getarcane.dev/types/v3/plugin` package available. The builder sets `GOWORK=off` and `CGO_ENABLED=0`.

- [Add a Svelte page or dashboard widget](/docs/plugins/ui#custom-pages).
- [Run a command as a cancellable Activity](/docs/plugins/api#long-running-commands).
- [Respond to an event or block an action](/docs/plugins/hooks).
- [Package a plugin for a registry](/docs/plugins/registries#publish-a-registry).
