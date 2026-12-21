---
title: "Plugin registries"
description: "Connect the Store to the community registry or publish your own collection of plugins."
---

## Add a registry

1. As a global administrator, open **Plugins (Preview) → Manage → Manage Registries**.
2. Select **Add Registry** and paste the community address.

   ```text
   https://plugins.getarcane.app
   ```

3. Save the registry. Open **Store** and search for **Plugin storage** or **Auto-login**.

The manager reads the index from the root URL. You can disable or remove a registry without affecting installed plugins.

## Troubleshoot a missing registry

- **Certificate signed by unknown authority.** Check the certificate chain served to the manager and the CA certificates trusted inside its container. A browser on another machine may trust a different CA.
- **Registry unavailable.** The manager needs access to a public HTTPS URL that returns the JSON index. Check DNS and outbound connectivity from the manager. Other sources and [ZIP uploads](/docs/plugins/install#upload-a-zip) still work.
- **A listing is missing.** Check for an existing package with the same ID. Local packages take priority, followed by enabled registries in configuration order.

## Configure registries in YAML

To manage sources in a file, add this top-level entry to the manager's [settings file](/docs/plugins/configure#settings-file) and restart the manager.

```yaml
registries:
  - url: https://plugins.getarcane.app
    enabled: true
```

## Publish a registry

The [plugins repository](https://github.com/getarcaneapp/plugins) contains the community packages, the TypeScript generator and the Cloudflare deployment configuration.

1. Start with a checkout of that repository. Install Go, [arcane-cli with plugin support](/docs/plugins/build#check-your-tools), Node.js 26 and Vite+.
2. Add a directory under `plugins/` for each package you want to publish. The directory name must match the plugin ID. For a Svelte page, follow the [Plugin storage example](/docs/plugins/examples).
3. Run these commands at the repository root.

   ```bash
   vp install --frozen-lockfile
   vp run generate
   ```

4. Inspect `build/index.json` and the ZIPs in `build/`. The generator replaces this directory each time.
5. Publish the ZIPs and serve the index at the registry URL. The generated `_redirects` file maps `/` to `/index.json` on Cloudflare. On another host, configure an equivalent rewrite.

## Index format

The JSON index contains a `name`, a string `version` and a `plugins` array. Each entry contains the package manifest fields plus two values.

| Field | Value |
| --- | --- |
| `packageUrl` | A URL relative to the index or an absolute public HTTPS URL. |
| `sha256` | The SHA-256 digest of the ZIP in hexadecimal. |

Keep the index under 2 MiB and each ZIP at or below 32 MiB. Each plugin ID must be unique within the index.

At installation the manager rechecks the listing, verifies the ZIP against its checksum and compares the packaged manifest with the listing. The registry operator supplies both the file and the checksum, so choose a source you trust.
