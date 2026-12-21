---
title: "Configure Plugins Manually"
description: "Install and configure plugins on a single manager or agent with plugins.yaml."
---

Use manual setup when you manage nodes with files instead of the [Store](/docs/plugins/install). Repeat these steps on each manager or agent that needs the plugin.

## Settings file

Each manager and agent reads `/app/data/plugins.yaml` or `/app/data/plugins.yml` once at startup. For native installs, use `data/` under the process working directory.

- Use only one filename.
- Missing configuration leaves all plugins disabled.
- Conflicting files or malformed YAML disable activation and produce a startup log entry.

## Install a plugin manually

1. Extract the trusted plugin to `/app/data/plugins/<id>/` on the target manager or agent. Its `plugin.yaml` must be directly inside that folder.
2. Add the ID and `enabled: true` to the settings file. Keep existing entries.

   ```yaml
   plugins:
     retention:
       enabled: true
   ```

3. Restart the process where you installed the plugin.
4. Open **Administration → Plugins** in the manager to see the plugins grouped by environment.

## Plugin settings

Each entry under `plugins` accepts these keys.

| Key                     | Purpose                                                                                                   |
| ----------------------- | --------------------------------------------------------------------------------------------------------- |
| `enabled`               | Turns the plugin on.                                                                                      |
| `permissions`           | Arcane permissions granted to the plugin. See [Permissions and roles](/docs/plugins/permissions).        |
| `allowRoles`            | Creates the plugin's proposed roles on the manager.                                                       |
| `backgroundPermissions` | Enables [background hooks](/docs/plugins/hooks#run-in-the-background) with these permissions.             |
| `config`                | Node-local values passed to the plugin. Keep secrets out of it.                                           |
| `distribute`            | Set by the manager for Store installs. See [Install plugins](/docs/plugins/install#requirements-and-distribution). |

The top-level `signInProvider` key selects the [sign-in plugin](/docs/plugins/auto-login), and `registries` lists [plugin registries](/docs/plugins/registries#configure-registries-in-yaml).

## Disable or uninstall

- **Disable.** Remove the plugin's entry or set `enabled: false`, then restart.
- **Uninstall.** Remove the plugin's directory.

A configured plugin with missing files appears as unavailable. Check the logs on the affected manager or agent for loading errors.
