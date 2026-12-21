---
title: "Install Plugins"
description: "Install plugins from the Store or a ZIP upload and distribute them to every agent."
---

Install plugins as a global administrator under **Administration → Plugins**. The **Store** tab lists plugins from your registries and uploaded ZIPs. The **Installed** tab shows installed plugins grouped by environment.

> [!CAUTION]
> A plugin's native backend runs on your manager and agents with Arcane's own OS permissions, including file, Docker, network, and process access. There is no sandbox. Its HTML pages run as trusted same-origin code and can act with the signed-in user's browser privileges. Install only plugins from sources you trust.

## Install from the Store

1. Open **Administration → Plugins → Manage Registries**. Add a trusted registry, such as the community index `https://registry.getarcane.app/plugins.json` or a working HTTPS index you host, then open **Store**. See [Plugin registries](/docs/plugins/registries). To upload a ZIP instead, go straight to **Store**. This works without any registry, including before the community index is available.
2. Pick a registry plugin. Use **Refresh** to check for new listings. You can also use **Upload ZIP** to add a trusted package locally. See [Upload a ZIP](#upload-a-zip).
3. Select **Review install**. Inspect the permissions, choose whether to create the proposed roles, and optionally enable background hooks and grant specific permissions. Acknowledge that you trust the plugin. Installation requires it.
4. Select **Install everywhere**. Arcane activates the plugin on the manager and sends it to every enabled, enrolled agent through its authenticated tunnel.
5. Check the per-environment results. Offline and newly enrolled agents receive missing packages during sync. **Sync to all agents** retries delivery immediately.

Arcane images ship only the plugin loader, with no plugins bundled. Store installation takes effect without an image rebuild or process restart.

## Upload a ZIP

- Put `plugin.yaml` at the root of the ZIP. Include the paths it references.
- The upload limit is 32 MiB.
- Arcane imports only the manifest, the `bin/<os>-<arch>` binaries, and the frontend entry.
- Each node runs the binary that matches its OS and CPU architecture.
- Uploading leaves the package disabled until you install it.

## Requirements and distribution

- Each node needs writable `/app/data` storage.
- The manager saves `distribute: true` under the plugin in its settings file. Back up this file if you manage it externally.
- Custom `config` values stay local to each node.
- Existing plugin directories are never overwritten. Resolve an ID conflict on the affected node before retrying.
- Sync installs missing plugins. It does not upgrade or remove existing packages.

## Stop distributing a plugin

1. Set `distribute: false` under the plugin in the manager's [settings file](/docs/plugins/configure#settings-file).
2. Restart the manager.
3. Disable or remove the plugin on individual nodes. See [Disable or uninstall](/docs/plugins/configure#disable-or-uninstall).

## Store API

The manager exposes the Store through these endpoints.

| Endpoint                                     | Purpose                    |
| -------------------------------------------- | -------------------------- |
| `GET /api/plugins/store`                     | Browse the Store.          |
| `POST /api/plugins/store`                    | Upload a ZIP.              |
| `PATCH /api/plugins/store/registries`        | Change registry sources.   |
| `POST /api/plugins/store/{pluginId}/install` | Install a plugin.          |

For a remote release, include the reviewed `registryUrl` and `sha256` in the install request.

## Next steps

- [Give users access](/docs/plugins/access) with the **Plugin User** role.
- [Try the example plugins](/docs/plugins/examples).
