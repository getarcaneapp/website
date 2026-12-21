---
title: "Install a plugin"
description: "Install Plugin storage from the Store, verify it on each environment and retry an offline agent."
---

Sign in as a **global administrator**. The manager and agents need a version of Arcane with plugin support and writable data directories.

> [!CAUTION]
> **Install everywhere** runs code on the manager and all enabled agents. A plugin with no requested API permissions can still read files, run commands and make network requests. Review the source and author first.

## Install from the Store

1. Open **Plugins (Preview) → Manage → Manage Registries**. If you already have the community registry enabled, skip to step 3.
2. Select **Add Registry**, enter `https://plugins.getarcane.app` and save.
3. Open **Store**, find **Plugin storage** and select **Review install**.
4. Check the source, version and requested permissions. Plugin storage needs no Arcane API grants. Other plugins may also ask to [create roles](/docs/plugins/permissions#plugin-roles) or [run background hooks](/docs/plugins/hooks#run-in-the-background).
5. Select **I trust this plugin and its author** and choose **Install everywhere**. Review the result for each environment.

## Check that it works

Open **Installed** and find **Plugin storage** under the manager. Look for **Enabled** and select **Open**. You should see the disk usage of the installed packages, broken down by platform. Select **Rescan** to read the files again.

The plugin also adds a sidebar link and a dashboard widget. [See how the two views work](/docs/plugins/examples).

## Upload a ZIP

1. In **Store**, select **Upload ZIP** and choose a [plugin package](/docs/plugins/api#package-and-manifest) up to 32 MiB.
2. Find the local package and select **Review install**. Uploading alone leaves it disabled.
3. Review the package, confirm trust and select **Install everywhere**.

If you're starting from a **Disabled** entry under **Installed**, select **View in store** to reach the same review.

## Requirements and distribution

The manager saves `distribute: true` in its [settings file](/docs/plugins/configure#settings-file) and sends the package through the agent tunnel. Installation takes effect immediately. Each machine runs its own binary and keeps its own `config`.

| What you see | What to do |
| --- | --- |
| An environment is missing from **Installed** | Check the environment filter and your access to that environment. |
| Store is empty | Check that a [registry](/docs/plugins/registries) is enabled or upload a ZIP. |
| An agent was offline | Let it reconnect for automatic sync, or use **Sync to all agents** in the Store to retry. |
| Plugin is unavailable | Check that machine's logs, file permissions and [build target](/docs/plugins/build#choose-build-targets). |
| An agent has a different package with the same ID | Back up its settings and [remove the conflicting package](/docs/plugins/configure#disable-or-uninstall) before retrying. |
| Another user can't run a command | Check their [role on that environment](/docs/plugins/access). |

## Stop distributing a plugin

Set `distribute: false` on the manager and restart it before removing any copies. Sync leaves existing packages in place. For upgrades or removal, follow [Disable or uninstall](/docs/plugins/configure#disable-or-uninstall).
