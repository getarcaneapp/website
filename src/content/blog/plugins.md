---
title: "Arcane plugins are in preview"
description: "Try a dashboard widget from the Store or build a plugin that blocks container restarts during nightly backups."
date: 2026-12-24
kind: news
featured: false
---

Your nightly backup is halfway done when someone clicks **Restart** in Arcane. With [a plugin](/docs/plugins), you can [block the restart](/docs/plugins/hooks#check-and-observe-actions) during your backup window and show a message like “Backups are running. Try again after 03:00 UTC.”

You can also add a page to the sidebar, put a widget on the dashboard, or run a task on a schedule. You don't need to rebuild the Arcane image.

> [!WARNING]
> **Plugins are in preview.** We may change or remove plugin features and APIs at any time. An Arcane update can break installed plugins.

## Try a plugin

**Plugin storage** shows how much disk space plugins use on your manager and each agent. The dashboard widget gives you the totals. Open the sidebar page to see which files take up the most space.

As a global administrator, open **Plugins (Preview) → Manage** and follow the [Store installation guide](/docs/plugins/install). Only install plugins you trust. **Install everywhere** runs the plugin on your manager and all enabled agents with the same privileges as Arcane.

## Build your own

The [Node clock tutorial](/docs/plugins/build) walks you through building a plugin in one Go file. You pick an environment and click **Check time** to see that machine's clock, hostname, and platform. Arcane renders the form for you.

For a custom interface, [see how Plugin storage works](/docs/plugins/examples). It uses the same Svelte page for the sidebar and the dashboard widget.

## Share your plugin

We're excited to see what you build! If you have a plugin you'd like to share, feel free to open a pull request in the [plugins repository](https://github.com/getarcaneapp/plugins).

You can also [join us on Discord](https://discord.gg/WyXYpdyV3Z) to show us what you built or tell us where you got stuck.
