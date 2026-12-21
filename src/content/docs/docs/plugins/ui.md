---
title: "Plugin UI"
description: "Add native forms, custom pages, sidebar links, widgets, and container tabs to Arcane."
---

A plugin can show UI in two ways. A native form needs no HTML or JavaScript. A custom page is a self-contained HTML document for richer interfaces.

## Native forms

Use `frontend.form` with a backend for actions and calculators. Arcane renders its own inputs, submit button, and results. The backup calculator (`examples/plugins/retention`) is a complete UI without HTML or JavaScript.

- The `method` receives required `text` or `number` fields by key, plus `containerId` in a container view.
- Numbers support `min`.
- Omit `fields` for a single button.
- Map response keys to labels with `results`, or omit them for a success notification.
- Return an `error` string to explain a failure.

This is the retention form in `plugin.yaml`.

```yaml
frontend:
  navigation:
    title: Backup storage calculator
    icon: hard-drive
  form:
    method: estimate
    submit: Calculate
    fields:
      - key: size
        label: Size per backup (GiB)
        type: number
        min: 0
    results:
      copies: Backups
      total: Total storage (GiB)
```

## Custom pages

For richer interfaces, use `frontend.entry` instead of `frontend.form`.

- Compile Svelte or another framework into one self-contained HTML document, up to 2 MiB, with inline scripts and styles. Bundle dependencies inline.
- Arcane loads it as trusted same-origin code. There is no sandbox and no injected restrictive CSP, so the page can act with the signed-in user's browser privileges. Installers acknowledge this when they [install](/docs/plugins/install#install-from-the-store) the plugin.
- Supported navigation icons include `hard-drive`, `code`, and `chart`.

Call the same plugin's backend from the page.

```js
const result = await arcane.call('estimate', { size: 4.5 });
```

To call Arcane's own API, use `arcane.api`. See [Use Arcane operations](/docs/plugins/api#use-arcane-operations).

| Helper            | Purpose                                                                    |
| ----------------- | -------------------------------------------------------------------------- |
| `arcane.call`     | Runs a command in this plugin's backend.                                   |
| `arcane.api`      | Calls an Arcane API operation with the plugin's grants.                    |
| `arcane.context`  | Describes where the page is mounted. See [Add UI to Arcane](#add-ui-to-arcane). |
| `arcane.document` | Arcane's own page, the same object as `parent.document`.                   |
| `arcane.signal`   | An `AbortSignal` that aborts when the page unmounts.                       |

Use `arcane.signal` to clean up listeners, timers, and requests.

```js
const onKey = (event) => {
	if (event.key === 'm') openMaintenance();
};
arcane.document.addEventListener('keydown', onKey, { signal: arcane.signal });
const timer = setInterval(refresh, 5000);
arcane.signal.addEventListener('abort', () => clearInterval(timer));
```

### Styling custom pages

Arcane supplies a base stylesheet for headings, text, inputs, and buttons. The frame receives the active theme, dark mode, font settings, and bundled display and mono fonts. Changing themes updates the page in place.

```css
.panel {
	background: var(--card);
	color: var(--card-foreground);
	border: 1px solid var(--border);
	border-radius: var(--radius);
}

.panel button {
	background: var(--primary);
}
```

- Ordinary CSS overrides the defaults.
- The frame has its own document, so Arcane's Tailwind classes and Svelte components are unavailable there.
- Bundle any additional styles with your page.

## Add UI to Arcane

Set `ui.<target>` to the display title in `hooks`. In Go, use `Hooks.UI`. Use each page target once.

```yaml
hooks:
  ui.sidebar: Maintenance
  ui.dashboard.widget: Container health
  ui.container.tab: Maintenance
  ui.container.actions: Review before restart
  ui.container.actions.restart: Restart
  ui.image.actions.scan: Scan
```

| Target              | Behavior                                                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `sidebar`           | Links to the plugin page with target `page`.                                                                                                 |
| `dashboard.widget`  | Embeds the page in the dashboard.                                                                                                            |
| `container.tab`     | Embeds the page for the selected container.                                                                                                  |
| `container.actions` | Opens the page for that container.                                                                                                          |
| `app`               | Mounts the entry invisibly, once, from the manager in the signed-in Arcane shell. Use it for global UI such as shortcuts or banners.        |

The same entry document can branch on `arcane.context`. It contains `pluginId`, `environmentId`, `target`, and, when relevant, `containerId`.

```js
if (arcane.context.target === 'container.tab') {
	showContainer(arcane.context.containerId);
}
```

### Native action buttons

`ui.<resource>.actions.<method>: Label` adds a button that runs the registered command `<method>` directly. It needs no frontend. Add as many as you need.

| Resource    | Command receives |
| ----------- | ---------------- |
| `project`   | `projectId`      |
| `container` | `containerId`    |
| `image`     | `imageId`        |
| `network`   | `networkId`      |
| `volume`    | `volumeId`       |

Existing `ui.container.actions` page links keep working alongside these buttons.

> [!NOTE]
> A widget can make calls as soon as it loads.
