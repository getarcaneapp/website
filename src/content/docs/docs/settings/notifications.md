---
title: "Notifications"
description: "Send alerts about deployments, image updates, container events, prunes, and vulnerabilities to chat, email, or webhooks."
---

Get alerts when Arcane deploys a project, finds an image update, updates a container, detects a container crash or OOM kill, crosses a host resource threshold, finishes a scheduled prune, finds a fixable vulnerability, or auto-heals a container. Arcane sends them via [Shoutrrr](https://github.com/nicholas-fedor/shoutrrr) to email (SMTP), Discord, Telegram, Signal, Slack, Ntfy, Pushover, Gotify, Matrix, Google Chat, or any HTTP endpoint (the **Generic** webhook provider).

## Set up a provider

Providers are set once on the Manager and cover every agent. Changing them needs `notifications:update`; sending a test needs `notifications:test`.

1. Open **System → Notifications** and choose your provider.
2. Fill in the provider's settings. See [Provider-specific fields](#provider-specific-fields) for the ones that need care.
3. Pick the events this provider receives. Each provider has its own selection, so chat, email, and webhooks can get different alerts.
4. Open **Test Provider** and pick a message type, such as **Simple** or **Image Update**. If it fails, check the provider details, that the destination exists and is reachable, and Arcane's logs.

Image update messages link to the image's release notes. Turn off **Include release notes links** on the same page to drop the link.

For phone alerts, turn on mobile push on the same page; see [Arcane Mobile](/docs/settings/mobile-app). If your service isn't listed, use **Generic**, a plain HTTP webhook whose body you shape. If Shoutrrr supports the service, you can also ask for it to be added.

## Deployment alerts

Enable **Deployment successful**, **Deployment failed**, or both on each provider that should receive them. Both are off by default. For example, send failures to your on-call channel and successes to a deployment log.

These events cover [Git Sync](/docs/docker/git-sync) deployments and manual project redeployments. A Git check that finds no changes, a files-only sync, or a backup that only pushes to Git doesn't send a deployment alert. A manual sync with **Always** can still redeploy an unchanged revision.

The message identifies the project or stack, agent, source, and elapsed time. When available, it includes the repository, branch, previous and current commits, commit message and link, changed service images, and the reason for a failure. Use **Test Provider** to preview either event.

## Container crash and health alerts

Get notified right away when something goes wrong with a running container. Enable any combination per provider:

- **Container Out of Memory:** fires when a container is killed for hitting its memory limit.
- **Container Crashed:** fires when a container exits with a non-zero exit code. Normal stops, restarts, clean exits (`0`), and deaths right after an OOM kill don't double-notify.
- **Container Unhealthy:** fires when a container's Docker health check starts failing.

To keep crash loops from flooding your chat, Arcane enforces a **5-minute cooldown** per container and event type. Use **Test Provider → Container Crash** to preview the message.

## Metrics alerts

Get alerted when a host runs hot or fills up, and again when it recovers:

1. Open **Settings → Metrics** and pick the agent.
2. Turn on **Metrics Alerts** and set your thresholds (set any threshold to `0` to turn it off):
   - **CPU Threshold (%)** — default `90%`
   - **Memory Threshold (%)** — default `90%`
   - **Disk Threshold (%)** — default `90%`
   - **CPU Temperature Threshold (°C)** — default `75°C` (when host sensors are available)
   - **Sustained For (minutes)** — default `5` minutes before alerting
3. In **System → Notifications**, enable **Metrics Alert** on each provider that should receive them.

Metrics alerts keep running even if you turn off [Metrics History](/docs/get-started/dashboard#resource-history-and-temperatures) recording.

## Custom email templates

Want your SMTP emails to match your own style or branding? Open **System → Notifications → Email (SMTP)** and customize:

- **Subject Template** — Go `text/template` syntax (leave empty to keep Arcane's default subject).
- **HTML Body Template** — Go `html/template` syntax (leave empty to use Arcane's default layout).

| Variable                                          | Value                                                                      |
| ------------------------------------------------- | -------------------------------------------------------------------------- |
| `{{.Subject}}`                                    | Arcane's default subject line (handy for adding a prefix or suffix).       |
| `{{.Title}}`                                      | Heading for the alert.                                                     |
| `{{.Intro}}`                                      | Short summary line.                                                        |
| `{{.Environment}}`                                | Agent name.                                                                |
| `{{.Event}}`                                      | Event key (such as `metrics_alert`, `auto_heal`, `image_update`, `test`).  |
| `{{.AppURL}}`                                     | Your Arcane URL.                                                           |
| `{{range .Rows}}{{.Label}} {{.Value}}{{end}}`     | Detail rows for the event (image, container, threshold, error, and so on). |

Quick tips:

- **Start from the built-in design:** click **Load Default Template** to pull Arcane's default subject and HTML into the editor.
- **Preview before saving:** pick any event type from the preview menu to see the rendered subject and email right away.
- **Customize just one event:** wrap your HTML in `{{if eq .Event "auto_heal"}}...{{end}}`. Any other event renders empty and automatically uses Arcane's default layout.
- **Safe fallback:** if a custom template ever fails when sending, Arcane falls back to its default email so you never miss an alert.

## Custom webhook payloads

Use **Payload Template** when your endpoint needs nested objects, specific field names, or a non-JSON body; **Generic** otherwise sends a flat JSON body. Templates use Go [`text/template`](https://pkg.go.dev/text/template) syntax with these variables:

| Variable             | Value                                  |
| -------------------- | -------------------------------------- |
| `{{.title}}`         | The notification title.                |
| `{{.message}}`       | The notification body.                 |
| `{{.environment}}`   | Name of the agent the event came from. |
| `{{.environmentId}}` | ID of that agent.                      |
| `{{.event}}`         | The event type, e.g. `image_update`.   |
| `{{.timestamp}}`     | When the event fired, RFC 3339 in UTC. |

Here's a minimal template for a single `text` field. Arcane escapes quotes and newlines in values, so add the surrounding JSON quotes yourself:

```json
{ "text": "{{.message}}" }
```

> [!NOTE]
> `{{.title}}` and `{{.message}}` follow the provider's **Title Key** and **Message Key** fields. Rename those and the variables change too.

Templates must parse and execute cleanly, and produce valid JSON when using a JSON content type; otherwise saving fails with `invalid generic webhook payload template`. A template defaults the content type to `application/json`. Use **Test Provider** to check the rendered payload.

## Success body matching

If an endpoint returns `HTTP 200` even on failure, set **Success Body Contains** to a string that confirms delivery, such as `"code":200`. Arcane will then require that text in the response body (this works with **Payload Template** too).

## Reference

### Notification events

| Event                                   | Sent when                                                    |
| --------------------------------------- | ------------------------------------------------------------ |
| **Deployment successful**               | A Git deployment or manual project redeployment succeeds.                           |
| **Deployment failed**                   | A deployment fails after any retries.                                               |
| **Image Update Detected**               | Arcane finds a newer version of an image.                                           |
| **Container Updated**                   | A container has been updated or restarted successfully.                             |
| **Container Out of Memory**             | A container is killed for reaching its memory limit.                                |
| **Container Crashed**                   | A container exits with a non-zero error code (not a normal stop or restart).        |
| **Container Unhealthy**                 | A container's health check starts failing.                                          |
| **Metrics Alert**                       | Host CPU, memory, disk, or CPU temperature stays above its threshold, and recovers. |
| **System Prune Report**                 | A scheduled prune finishes. The message is a summary.                               |
| **Vulnerability Found (Fix Available)** | A scan finds a vulnerability with a fixed version available.                        |
| **Auto-Heal Restart**                   | Arcane automatically restarts an unhealthy container.                               |

### Provider-specific fields

| Provider     | What to know                                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Ntfy         | For token authentication, leave **Username** empty and put the token in **Password or token**. For a password, fill in both. |
| Matrix       | **Password or token** is required. Leave **Username** empty when using a token.                                              |
| Google Chat  | Copy the space's webhook URL from **Apps & integrations → Webhooks**. Messages are plain text with the title in the body.    |
| Email (SMTP) | **From Address** accepts a bare address or one with a display name, such as `Arcane <notifications@example.com>`.            |
