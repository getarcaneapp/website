---
title: "Example Plugins"
description: "Try the container maintenance plugin, the backup storage calculator, and live log search."
---

Arcane images ship only the plugin loader. No plugins are bundled. The examples live in `examples/plugins` in the Arcane repository, and every one is written in Go.

Build any example from the repository root with `arcane-cli plugin build examples/plugins/<name>`. See [Write a plugin in Go](/docs/plugins/build) to set up the CLI and choose targets. End users can install a built ZIP without Go.

## Run container maintenance

The maintenance plugin (`examples/plugins/maintenance`) adds a sidebar page, a dashboard widget, a container tab, and a **Review before restart** action. Its page reads live container data. Confirming a restart calls a backend command that invokes Arcane's container action.

> [!WARNING]
> The restart affects the selected container immediately.

1. Build the package.

   ```bash
   arcane-cli plugin build examples/plugins/maintenance
   ```

2. Upload `maintenance.zip` on the manager in **Administration → Plugins → Store**.
3. Select **Create unassigned roles on the manager** and **Enable background hooks**.
4. Grant `containers:list` for snapshots and `containers:restart` for restart checks and tracking.
5. Install, then assign **maintenance / Operator** to a user in the target environment.
6. Open **Maintenance** from the sidebar or a container's detail page.

For a [manual install](/docs/plugins/configure), extract the ZIP into the `maintenance` directory on each participating node and use these settings.

```yaml
plugins:
  maintenance:
    enabled: true
    permissions: [containers:list, containers:read, containers:restart]
    allowRoles: true
    backgroundPermissions: [containers:list, containers:restart]
    config:
      protectedContainer: example-db
```

The plugin records the last stop or exit and takes a status snapshot on activation and every 15 minutes.

> [!NOTE]
> The sample restart check matches the exact container identifier in the request path. Names and IDs can refer to the same container, so this check is a convenience only. Use [roles](/docs/access/roles) for access control.

## Try a plugin without Docker access

The retention plugin (`examples/plugins/retention`) is a backup storage calculator. It needs no Arcane permissions.

1. Build the package.

   ```bash
   arcane-cli plugin build examples/plugins/retention
   ```

2. Upload `retention.zip`, or extract it into `data/plugins/retention`.
3. Optional. Set the number of copies in the settings file on the same machine. The default is seven backups.

   ```yaml
   plugins:
     retention:
       enabled: true
       config:
         copies: 7
   ```

4. Open **Backup storage calculator** and enter 4.5 GiB. Seven copies require 31.5 GiB.

## Search a log file live

The log-index plugin (`examples/plugins/log-index`) follows a log file with a [persistent worker](/docs/plugins/api#persistent-worker), tracks 2,000 lines, and offers live search.

1. Build the package.

   ```bash
   arcane-cli plugin build examples/plugins/log-index
   ```

2. Install it, then mount the log file into the Arcane container on that host.
3. Set `config.path` to the file. The default is `app.log`, relative to the plugin directory.

   ```yaml
   plugins:
     log-index:
       enabled: true
       config:
         path: /var/log/app/app.log
   ```

4. Give users `plugin:log-index:search` with `plugins:execute` in a [custom role](/docs/access/roles#create-a-custom-role).

## More examples

| Example                                                                                                                            | Shows                                                                                 |
| ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `examples/plugins/business-hours`   | A before hook that blocks restarts. See [Write a plugin in Go](/docs/plugins/build). |
| `examples/plugins/autologin`             | Manager sign-in. See [Auto-login](/docs/plugins/auto-login).                          |
| `examples/plugins/rolling-restart` | Restarts selected containers one at a time. The queue stops on the first error.      |
