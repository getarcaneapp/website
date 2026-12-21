---
title: "Plugins"
description: "Add pages, widgets, commands, and hooks to Arcane with WebAssembly plugins."
---

A plugin is a small package that adds features to Arcane without an image rebuild. It can add a sidebar page, a dashboard widget, a container tab, resource action buttons, global UI, commands, long-running activities, background jobs, action checks, or a sign-in provider. Arcane images ship only the plugin loader, with no plugins bundled. A plugin's backend is a native binary that runs on the manager or agent where it's installed, with Arcane's own OS permissions. Browser pages run as trusted code inside Arcane.

Plugins replace the deprecated Buildables. Auto-login is now a plugin. See [Migrate from Buildables](/docs/plugins/auto-login#migrate-from-buildables).

## Use plugins

| Page                                                  | What it covers                                                              |
| ----------------------------------------------------- | --------------------------------------------------------------------------- |
| [Install plugins](/docs/plugins/install)              | Install from the **Store**, upload a ZIP, and sync plugins to every agent.  |
| [Plugin registries](/docs/plugins/registries)         | Add the community registry or publish your own.                             |
| [Configure plugins manually](/docs/plugins/configure) | Set up one manager or agent with `plugins.yaml`.                            |
| [Plugin access](/docs/plugins/access)                 | The **Plugin User** role and where plugins run.                             |
| [Example plugins](/docs/plugins/examples)             | Container maintenance and the backup storage calculator.                    |
| [Auto-login](/docs/plugins/auto-login)                | Automatic sign-in for isolated demos, and migration from Buildables.        |

## Build plugins

| Page                                               | What it covers                                                              |
| -------------------------------------------------- | --------------------------------------------------------------------------- |
| [Write a plugin in Go](/docs/plugins/build)        | Go quickstart with the SDK and `arcane-cli plugin build`.                   |
| [Plugin API](/docs/plugins/api)                    | Manifest, native backend, workers, activities, Arcane calls, and storage.   |
| [Plugin UI](/docs/plugins/ui)                      | Native forms, custom pages, styling, and UI targets.                        |
| [Plugin hooks](/docs/plugins/hooks)                | Action checks, events, schedules, background runs, and sign-in.             |
| [Permissions and roles](/docs/plugins/permissions) | Request Arcane permissions and register plugin roles.                       |

> [!TIP]
> The source for every example is in `examples/plugins` in the Arcane repository.
