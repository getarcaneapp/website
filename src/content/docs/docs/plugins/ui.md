---
title: "Forms, pages and widgets"
description: "Use Arcane's built-in form controls or package a Svelte page that follows the active theme."
---

## Native forms

Start with [Node clock](/docs/plugins/build) if you need a button, inputs and a result. Arcane renders `plugin.Form` with its own controls. You write only Go.

To add an input, include a field in the form and read the same key from `ctx.Params` in your command.

```go
Fields: []plugin.Field{
	{Key: "label", Label: "Display name", Type: "text"},
},
```

Fields are required and accept `text` or `number`. Numeric fields support `Min`. Validate the input again in your handler because callers can use the API directly. Omit `Fields` for a single button. Omit `Results` for a success notification.

## Custom pages

Use [Plugin storage](/docs/plugins/examples) as a starting point for a table, chart or interactive dashboard. It builds a SvelteKit page into one HTML file.

1. Start with the [Svelte project](https://github.com/getarcaneapp/plugins/tree/main/plugins/plugin-storage). Its `+page.ts` enables prerendering. The [Vite config](https://github.com/getarcaneapp/plugins/blob/main/plugins/plugin-storage/vite.config.ts) uses `@sveltejs/adapter-static`, embedded mode and inline bundling.
2. Set `Frontend.Entry` to the generated HTML path. Choose either an entry or a form for each plugin.
3. Register the places the page should appear. These fields go inside `plugin.Plugin`.

   ```go
   Frontend: plugin.Frontend{
       Entry:      "dist/index.html",
       Navigation: plugin.Navigation{Icon: "hard-drive"},
   },
   Hooks: plugin.Hooks{UI: map[string]string{
       "sidebar":          "Plugin storage",
       "dashboard.widget": "Plugin storage",
   }},
   ```

4. [Build the frontend before packaging](/docs/plugins/examples#build-the-examples). The CLI includes only the entry file. Inline scripts and styles and keep the HTML at or below 2 MiB.

> [!TIP]
> Requests to `/_app/version.json` or missing JS chunks mean the page still expects a standalone SvelteKit site. Check the inline bundle settings and the [version check patch](https://github.com/getarcaneapp/plugins/blob/main/patches/sveltekit-inline-version.patch) used by the example workspace.

### Call the backend

Call the plugin's own command after the page mounts. In Svelte, use `onMount` so the call runs inside Arcane after prerendering.

```ts
const result = await arcane.call("scan");
if (result.error) throw new Error(result.error);
const compact = arcane.context.target === "dashboard.widget";
```

| Browser helper | Purpose |
| --- | --- |
| `arcane.call(method, params)` | Run a registered command on the page's environment. |
| `arcane.api(operation, options)` | [Call an Arcane API operation](/docs/plugins/api#use-arcane-operations). |
| `arcane.context` | Read `pluginId`, `environmentId`, `target` and, in container views, `containerId`. |
| `arcane.document` | Access the parent Arcane document as trusted, same-origin code. |
| `arcane.signal` | Cancel requests or remove listeners when the page unmounts. |

### Styling custom pages

Arcane supplies base styles for headings, buttons, inputs and text. The page receives the active theme, font settings and CSS variables. Use those variables to follow theme changes.

```css
.panel {
	background: var(--card);
	color: var(--card-foreground);
	border: 1px solid var(--border);
	border-radius: var(--radius);
}
```

The page has its own document. Bundle any other styles or components you use. Arcane's compiled Tailwind classes and Svelte components live in the parent application. Dashboard widgets already have an outer layout, so avoid adding a second padded card.

## Add UI to Arcane

Use these keys in `Hooks.UI`. The SDK adds the `ui.` prefix when it generates the manifest.

| Key | Where it appears |
| --- | --- |
| `sidebar` | A link under **Plugins (Preview)**. Users can [move or hide it](/docs/settings/appearance#customize-the-sidebar). The opened page receives target `page`. |
| `dashboard.widget` | A compact view on the dashboard. |
| `container.tab` | A tab for the selected container. |
| `container.actions` | A link to the plugin for that container. |
| `app` | A hidden entry loaded by the signed-in app from the manager. Use it for global shortcuts or banners. Requires a custom page. |

### Native action buttons

Use `<resource>.actions.<method>` to call a registered command directly, even without a page. For example, `"image.actions.scan": "Scan"` runs `scan` with the selected image ID in `ctx.Params["imageId"]`.

| Resource | Parameter |
| --- | --- |
| `project` | `projectId` |
| `container` | `containerId` |
| `image` | `imageId` |
| `network` | `networkId` |
| `volume` | `volumeId` |
