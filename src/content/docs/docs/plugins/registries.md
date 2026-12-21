---
title: "Plugin Registries"
description: "Add the community plugin registry or publish your own plugin index."
---

A plugin registry is a public HTTPS index of plugin packages. Like [template registries](/docs/docker/template-registries), plugin registries are opt-in. Arcane lists no registry plugins until you add a source.

## Add a registry

1. Open **Administration → Plugins → Manage Registries**.
2. Select **Add Registry**.
3. Enter the URL of the community index, or of your own public HTTPS index. This is the community index URL.

   ```text
   https://registry.getarcane.app/plugins.json
   ```

4. Save. Arcane validates the index before saving, so it accepts only an index it can reach and read.

> [!TIP]
> If the community index isn't available yet, you can still install plugins. Use **Upload ZIP** in the **Store**, or add a working HTTPS index you host. See [Upload a ZIP](/docs/plugins/install#upload-a-zip) and [Publish a registry](#publish-a-registry).

You can switch sources on or off and remove them without affecting installed plugins.

## How the Store reads registries

- The manager reads enabled registries when you browse the Store.
- If a registry fails, other sources and ZIP uploads remain available.
- Local packages take precedence over remote ones, followed by registries in configuration order.
- The manager rechecks the selected source at installation.
- Agents receive packages from the manager, not from registries.

## Configure registries in YAML

Changes in the UI are saved in the manager's `/app/data/plugins.yaml` or `plugins.yml`. Restart the manager after manual edits.

```yaml
registries:
  - url: https://registry.getarcane.app/plugins.json
    enabled: true
plugins: {}
```

The single `registry` key also accepts one enabled source.

## Publish a registry

Run these from the root of the [Arcane repository](https://github.com/getarcaneapp/arcane). You need Go 1.27 or newer and `arcane-cli`. See [Write a plugin in Go](/docs/plugins/build).

1. Build the publisher.

   ```bash
   go build -tags exclude_frontend -o backend/.bin/plugin-registry ./backend/cmd/plugin-registry
   ```

2. Build each plugin and extract it into a directory named after its plugin ID, then generate the registry.

   ```bash
   mkdir -p dist/packages
   for name in business-hours maintenance retention autologin rolling-restart log-index; do
     arcane-cli plugin build "examples/plugins/$name" -o "dist/$name.zip"
     unzip -o "dist/$name.zip" -d "dist/packages/$name"
   done
   backend/.bin/plugin-registry dist/plugin-registry dist/packages/*/
   ```

3. Serve the contents of `dist/plugin-registry/` at the site root. Publish the ZIPs first and `plugins.json` last.

Keep the templates index in `registry.json`. Adding a plugin requires only publishing the updated registry. The install flow does not upgrade a plugin already installed under that ID.

## Index format

The index contains `name`, `version`, and a `plugins` array. Each entry includes these fields.

- The fields of the package's `plugin.yaml`.
- `packageUrl`, relative to the index or an absolute HTTPS URL.
- `sha256`, the ZIP's lowercase hexadecimal checksum.

| Limit         | Value  |
| ------------- | ------ |
| Index size    | 2 MiB  |
| Each ZIP      | 32 MiB |

## How installs are verified

The manager downloads only the index when browsing. On installation it does the following before writing files.

1. Reloads the entry.
2. Checks the reviewed version, permissions, and digest.
3. Verifies the ZIP checksum.
4. Compares the packaged manifest with the listing.

> [!WARNING]
> The index supplies the checksums. Choose a registry operator you trust.
