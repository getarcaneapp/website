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

## Install from GitHub

In **Manage Registries**, choose **Add Registry** and paste a public repository URL such as `https://github.com/owner/repo`. Arcane reads the [release index](/docs/plugins/registries#publish-on-github). If the repository lists one plugin, its install review opens automatically. For multiple plugins, choose one in **Store**. Later releases appear as updates.

## Review public routes

Leave **Allow access without an Arcane login** unchecked to keep the listed [HTTP routes](/docs/plugins/api#serve-http-through-arcane) behind Arcane sign-in. Check it only if every listed path should be reachable by anyone who can reach the manager. For manual installs, list approved paths under the plugin's `publicRoutes` in [settings](/docs/plugins/configure#settings-file). Each path must match a declaration in the manifest.

> [!WARNING]
> Public routes pass `Authorization` and `X-Api-Key` to the plugin. Use credentials issued for that plugin. Sending your Arcane API key to a public route gives the plugin your key.

## Check that it works

Open **Installed** and find **Plugin storage**. **Installed on** lists the manager and each agent that has it. Select **Open** to see the disk usage of the installed packages across those environments. Select **Rescan** to read the files again.

The plugin also adds one sidebar link and one dashboard widget. [See how the two views work](/docs/plugins/examples).

## Upload a ZIP

1. In **Store**, select **Upload ZIP** and choose a [plugin package](/docs/plugins/api#package-and-manifest) up to 32 MiB.
2. Find the local package and select **Review install**. Uploading alone leaves it disabled.
3. Review the package, confirm trust and select **Install everywhere**.

If the manager's copy shows **Disabled** under **Installed**, select **View in store** to reach the same review. Choose background access and role creation again, because reinstalling a disabled plugin replaces its earlier choices.

## Requirements and distribution

The manager saves `distribute: true` in its [settings file](/docs/plugins/configure#settings-file) and sends the package and its background permissions through the agent tunnel. Installation takes effect immediately. Each machine runs its own binary and keeps its own `config`.

| What you see | What to do |
| --- | --- |
| An environment is missing from **Installed on** | Check the environment filter and your access to that environment. |
| Store is empty | Check that a [registry](/docs/plugins/registries) is enabled or upload a ZIP. |
| An agent was offline | Let it reconnect for automatic sync, or use **Sync to all agents** in the Store to retry. |
| Plugin is unavailable | Arcane retries a stopped distributed plugin automatically. If it stays unavailable, check that machine's logs, file permissions and [build target](/docs/plugins/build#choose-build-targets). |
| An agent has a different package with the same ID | Back up its settings and [remove the conflicting package](/docs/plugins/configure#disable-or-uninstall) before retrying. |
| Another user can't run a command | Check their [role on that environment](/docs/plugins/access). |

## Uninstall a plugin

1. As a global administrator, open **Plugins (Preview) → Manage → Installed**.
2. For a Store installation, find the plugin and select **Uninstall everywhere**. For a plugin installed manually, select **Uninstall**. If it's on several machines, choose one from the menu.
3. Check the scope in the confirmation dialog. Back up any files you need from the plugin directory before confirming.

Arcane stops the plugin, removes its files and settings, and clears its sign-in provider selection if active. Existing user sessions, custom roles and values saved with the [storage API](/docs/plugins/api#storage) remain.

**Uninstall everywhere** targets the manager and enabled agents. Offline agents retry when they reconnect. Arcane leaves a different package with the same ID in place. Review any reported failures under **Installed**. Removing a registry only hides its listings.

## Stop distributing a plugin

To keep existing copies and stop sending the package to new agents, set `distribute: false` on the manager and restart it. You can then [disable or remove individual copies](/docs/plugins/configure#disable-or-uninstall).
