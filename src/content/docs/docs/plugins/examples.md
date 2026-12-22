---
title: "Plugin storage and Auto-login"
description: "Explore the two plugins in the community repository and build their ZIPs locally."
---

## Plugin storage

[Install Plugin storage](/docs/plugins/install) and open its sidebar page. Select **Rescan** to measure the packages on every environment in view. The page shows a total for each one. Filter the table by plugin ID to see which files account for the total.

| Category | What's counted |
| --- | --- |
| Current platform | The executable this machine uses, such as `bin/linux-arm64`. |
| Other platforms | Binaries packaged for other managers and agents. |
| Assets & metadata | The manifest, frontend and other files outside `bin/`. |

The dashboard widget shows the totals without the plugin table. Both views use the same code.

1. The [Go backend](https://github.com/getarcaneapp/plugins/blob/main/plugins/plugin-storage/main.go) registers a `scan` command and the `sidebar` and `dashboard.widget` targets.
2. The [Svelte page](https://github.com/getarcaneapp/plugins/blob/main/plugins/plugin-storage/src/routes/%2Bpage.svelte) calls `arcane.call("scan")` when it mounts and when you select **Rescan**.
3. The handler walks the plugin directories on that machine. It returns the platform and file sizes in bytes. The page adds up the replies from each environment and checks `arcane.context.target` to decide whether to show the full table.

## Auto-login

[Auto-login](https://github.com/getarcaneapp/plugins/blob/main/plugins/autologin/main.go) uses the same Go SDK with a single `auth.signIn` hook. It has no page or dashboard widget. Follow the [demo setup](/docs/plugins/auto-login) to configure the manager's secret and select the provider.

## Build the examples

Install [Go and arcane-cli](/docs/plugins/build#check-your-tools), Node.js 26 and Vite+. From a checkout of [getarcaneapp/plugins](https://github.com/getarcaneapp/plugins), run the following commands.

```bash
vp install --frozen-lockfile
vp run generate
```

The [generator](https://github.com/getarcaneapp/plugins/blob/main/scripts/build-registry.ts) builds the Svelte page first and packages both plugins. For a local test, [upload a ZIP](/docs/plugins/install#upload-a-zip) from `build/`. You can skip publishing the registry.

To build just Auto-login, run `arcane-cli plugin build ./plugins/autologin` from the repository root. It only needs Go and the CLI.
