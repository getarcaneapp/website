---
title: "Plugins (Preview)"
description: "Add features to Arcane without rebuilding the image. Install a plugin from the Store or build your own."
---

> [!WARNING]
> **Plugins are in preview.** We may change or remove any part of the plugin system, including the API, at any time. We don't guarantee backward compatibility, so an Arcane update can break installed plugins.

Open **Plugins (Preview) → Manage** in the sidebar. **Installed** lists each plugin once, with the environments it's installed on. Global administrators also see **Store** and **Manage Registries**.

> [!CAUTION]
> Only install plugins you trust. A plugin can read files, run commands, control Docker and send data over the network with Arcane's privileges. Its pages can act as the signed-in user. The permissions shown during installation cover Arcane API calls only.

## Start here

- **Try a plugin.** [Install Plugin storage](/docs/plugins/install) to see how much disk space plugins use on each machine.
- **Set up a demo.** [Configure Auto-login](/docs/plugins/auto-login) for an isolated test instance.
- **Build a plugin.** [Create Node clock](/docs/plugins/build) with a Go file and an Arcane form. For a custom interface, [see how Plugin storage uses Svelte](/docs/plugins/examples).

## Where plugins run

Arcane ships with the plugin loader. You choose which packages to install. Each enabled plugin runs as a native process on its manager or agent. A plugin can handle commands, run a background task and add a page or widget in the same package.

Use the [Store](/docs/plugins/install) to install across environments, or [configure a single node](/docs/plugins/configure) with files. [Assign access](/docs/plugins/access) to decide who can use the plugin.
