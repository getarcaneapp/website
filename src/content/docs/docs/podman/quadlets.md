---
title: "Quadlets"
description: "Install Quadlet files and control their systemd units from Arcane."
---

A Quadlet is a unit file, such as `web.container`, that Podman turns into a systemd service. **Podman → Quadlets** shows installed Quadlets, their unit names, and whether they're active.

## Install a Quadlet

1. Click **Install quadlet**.
2. Enter the file name with its extension: `.container`, `.pod`, `.kube`, `.network`, `.volume`, `.image`, `.build`, or `.artifact`.
3. Build your file in one of two ways:
   - **Guided setup:** start from a template (such as **Web server** or **Database server**) or fill in image, ports, volumes, environment variables, and **Start automatically with systemd** to generate the unit file.
   - **Editor:** paste or write the Quadlet directly, and add any companion files it needs (such as a `.kube` YAML or an environment file).
4. Check for issues before installing:
   - **Inline editor checks** highlight unknown directives, missing required sections, bad port formats, and offer suggestions for Podman 5.8 directives and existing resources.
   - **Validate** runs Podman's generator on the selected agent without installing or starting anything, showing the **Generated service** preview and any errors.
5. On Podman 6.1 or later, optionally enter an **Application** name to group related Quadlets.
6. Click **Install** (writes the files and reloads systemd without starting) or **Install and start** to bring the unit up right away.

## Manage Quadlets

The Quadlet page shows the file, unit status, explicit **Dependencies**, and its containers with logs. From there you can:

- **Start**, **Stop**, or **Restart** the unit. This isn't available for template units (names ending in `@`) since they don't have a running instance on their own.
- **Edit** the file, **Validate** your changes against the agent's Podman generator, or **Restore previous file in editor** if you want to undo a draft. Use **Save** to update the file and reload systemd, or **Save and restart** to apply changes to a running service in one click.
- **Delete** the Quadlet, which stops the unit and removes its files. If Podman can't remove something, you'll see the error and the Quadlet stays put.

> [!NOTE]
> For safety, Arcane only allows editing Quadlet files inside Podman's install directory.

### View the systemd journal

Open the **Systemd journal** section on a Quadlet's page to see the last 100 journal entries from the unit's current run, and click refresh to check for new events.

Because the official Arcane container images are distroless, reading the host journal from inside a container requires two optional steps:

1. Build a local image with `journalctl` using `docker/examples/Containerfile.journal` from the Arcane repository.
2. Mount the host journal read-only into the Arcane container at `/run/arcane-journal`:
   - Persistent logs: `- /var/log/journal:/run/arcane-journal:ro`
   - Volatile logs: `- /run/log/journal:/run/arcane-journal:ro`

## Containers that belong to a Quadlet

Quadlet containers carry a **Quadlet** badge on the containers list and container page, linking back to the Quadlet. Because systemd owns them:

- **Start**, **Stop**, and **Restart** go to the systemd unit, keeping unit and container in sync.
- **Edit**, **Redeploy**, and **Delete** are blocked; edit the Quadlet file instead.
- Arcane's [auto updates](/docs/docker/auto-updates) skip them. Use [Podman auto-update](/docs/podman/auto-update).

Before Podman 5.8, Arcane can't confirm a container's Quadlet. Start and stop go through the Podman API, and edit, redeploy, and delete stay blocked.
