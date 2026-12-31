---
title: "CLI Server Administration"
description: "Manage agents, jobs, events, settings, diagnostics, plugins, and upgrades with arcane-cli."
---

## Agents

```bash
arcane-cli agents list
arcane-cli agents test production
```

Add an agent. The CLI prints a single-use enrollment token, an [interactive installer](/docs/remote/agents#interactive-installer) command, a `docker run` command, and a Compose file.

```bash
arcane-cli agents create --name production
```

To reconnect an existing agent or move it to another host, request a new installer command. Use `--format compose` for a Compose file instead.

```bash
arcane-cli agents snippets production --format installer
```

> [!NOTE]
> When an agent enrolls with the new token, the one that's connected now disconnects.

Register several hosts with one token:

```bash
arcane-cli agents enrollment create --name "Production hosts" --max-uses 5
```

Close an agent's tunnel so it reconnects, or send it your registries, remote backup destinations, and Git repositories again:

```bash
arcane-cli agents tunnel restart production
arcane-cli agents sync production
```

Download the certificates for [agent mTLS](/docs/security/edge-mtls):

```bash
arcane-cli agents mtls bundle production production-mtls.zip
```

## Upgrade Arcane

The CLI defaults to all agents. To update only the Manager, specify `--agent 0` as shown below. Replace `0` with a remote agent’s name or ID to update that agent instead. These commands support containers and [standalone installations](/docs/remote/agents#update-a-standalone-installation).

```bash
arcane-cli system upgrade --agent 0 --check
arcane-cli system upgrade --agent 0
arcane-cli system upgrade progress --agent 0
```

To [update all agents](/docs/remote/agents#update-all-agents) and the Manager, start a job with `--all`. Add `--status` to inspect the latest job without starting another one.

```bash
arcane-cli system upgrade --all
arcane-cli system upgrade --all --status
```

To select a release for one host, use `--target`, for example `arcane-cli system upgrade --agent 0 --target v3.6.0`. You can't combine `--target` with `--all` or `--check`.

## Host resources

```bash
arcane-cli system info
arcane-cli system stats
arcane-cli system metrics --range 24h
arcane-cli system temperatures
```

`stats` is live. Add `--once` for a single sample.

## Activities and events

`activities` shows background work such as pulls, deployments, and backups. `admin events` shows the event log.

```bash
arcane-cli activities list --status failed
arcane-cli activities watch
arcane-cli activities watch <activity-id>
arcane-cli admin events list --severity error
arcane-cli admin events watch --type container
```

With an ID, `activities watch` prints that activity's output and fails if the activity fails.

## Jobs

```bash
arcane-cli jobs list
arcane-cli jobs run event-cleanup --agent production
arcane-cli jobs runs list event-cleanup --agent production
arcane-cli jobs schedules get
arcane-cli jobs schedules update --auto-update-interval "0 4 * * *"
```

## Settings

```bash
arcane-cli settings search timeout
arcane-cli settings list
arcane-cli settings set diskUsagePath /srv --agent production
```

Settings belong to each agent by default. Use `--scope manager` for app-wide settings and `--scope authentication` for sign-in settings.

Pass `-` as the value to keep a secret out of your shell history:

```bash
arcane-cli settings set --scope authentication oidcClientSecret - < secret.txt
```

## Notifications and branding

```bash
arcane-cli admin notifications settings get
arcane-cli admin notifications test discord
arcane-cli admin branding set logo company.svg
```

## Diagnostics

Check your CLI configuration, credentials, and the server connection:

```bash
arcane-cli doctor
```

Look inside the server:

```bash
arcane-cli admin diagnostics logs --level warn
arcane-cli admin diagnostics logs --follow
arcane-cli admin diagnostics runtime
arcane-cli admin diagnostics connections
arcane-cli admin diagnostics database
```

`runtime`, `connections`, and `database` update until you press Ctrl+C. Add `--once` for a single sample.

Record a performance profile for a bug report. It can contain names and paths from your system, so check it before you share it.

```bash
arcane-cli admin diagnostics profile heap
```

## Plugins

```bash
arcane-cli plugin registries add https://github.com/example/arcane-plugin
arcane-cli plugin store
arcane-cli plugin install <plugin-id>
arcane-cli plugin list
```

> [!WARNING]
> A plugin runs its own program on every host. Only install plugins you trust.

Install from a ZIP file:

```bash
arcane-cli plugin import hello.zip
arcane-cli plugin install hello
```

### Build a plugin

Build the [Node clock example](/docs/plugins/build) from its parent directory. This runs the plugin locally to generate its manifest, so only build trusted source. You don't need a server.

```bash
arcane-cli plugin build ./node-clock
```

The CLI writes `node-clock.zip` to the current directory. Add `--index` to generate `index.json` beside the ZIP for [GitHub releases](/docs/plugins/registries#publish-on-github). Use `-o` or `--archive` to choose the ZIP path, or `--target` to [select platforms](/docs/plugins/build#choose-build-targets).

## Generate secrets and certificates

```bash
arcane-cli generate secret
arcane-cli generate tls --host arcane.example.com
```

## Update the CLI

```bash
arcane-cli self-update --dry-run
arcane-cli self-update
```

Switch between the stable and next release channels:

```bash
arcane-cli self-update channel next
```

### Signature checks

`self-update` checks the release signature before it trusts any checksum. Every release signs its checksum file with the Arcane [cosign key](https://github.com/getarcaneapp/arcane/blob/main/cosign.pub) and records it in Sigstore's public transparency log. The key is built in, so you don't need `cosign` installed.

If the check fails, the update stops and your binary is unchanged. The check also runs with `--dry-run` and `--json`, and the JSON output reports `signatureVerified` and `bundleUrl`.

The first update downloads Sigstore's trust data from `tuf-repo-cdn.sigstore.dev`. It's cached in `arcane-cli/sigstore` under your user cache directory (`~/.cache` on Linux, `~/Library/Caches` on macOS). Later updates use the cache, even offline, until the trust data expires.

Releases before v1.18.0 are unsigned, so `self-update` can't install them. A signature proves Arcane published a release. It doesn't stop you from installing an older signed release, for example with `--version`.
