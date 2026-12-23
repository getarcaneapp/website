---
title: "CLI Commands"
description: "Practical arcane-cli invocations for everyday tasks."
---

Here are the `arcane-cli` commands you'll use most, grouped by task. For commands that contact Arcane, [configure your server URL and sign in](/docs/reference/cli/config) first. Run `arcane-cli <command> --help` for all flags, or `arcane-cli --help` for the full command tree.

## Sign in

Log in interactively with the device-code flow:

```bash
arcane-cli auth login
```

Check who you're signed in as, or sign out:

```bash
arcane-cli auth me
```

```bash
arcane-cli auth logout
```

For CI, use an API key or a federated credential instead. See [Federated Credentials](/docs/access/federated-credentials).

## Agents

Commands cover every agent by default. Use `--agent` for only one:

```bash
arcane-cli containers list --agent 2
```

Changes without `--agent` ask for confirmation before they run on all agents. See [Work across agents](/docs/reference/cli/config#work-across-agents).

List agents and check one is reachable:

```bash
arcane-cli agents list
```

```bash
arcane-cli agents test 2
```

Close an agent's tunnel so it reconnects. Needs `environments:restart`:

```bash
arcane-cli agents tunnel restart 2
```

Add an agent. The CLI prints a single-use enrollment token once, then the `docker run` and Compose commands to start the agent on the remote host:

```bash
arcane-cli agents create --name production
```

## Containers

```bash
arcane-cli containers list
```

```bash
arcane-cli containers get my-container
```

```bash
arcane-cli containers restart my-container
```

List containers with a newer image available:

```bash
arcane-cli containers updates
```

Pull the newer image and recreate the container:

```bash
arcane-cli containers update my-container
```

## Projects

```bash
arcane-cli projects list
```

```bash
arcane-cli projects up my-project
```

```bash
arcane-cli projects down my-project
```

Pull the latest images and restart:

```bash
arcane-cli projects redeploy my-project
```

> [!TIP]
> `projects up`, `projects redeploy`, and `projects pull` print raw Docker output line by line, as `docker compose` would. They allow up to 30 minutes for large pulls and builds.

Remove a project and its resources:

```bash
arcane-cli projects destroy my-project
```

> [!WARNING]
> `destroy` removes the project's files from disk by default. Pass `--remove-files=false` to keep them. Volumes are kept unless you add `--remove-volumes`.

## Variables

Create a variable for every agent, or repeat `--agent <id>` to limit its scope. Without `--inject`, it's only used for [Compose substitution](/docs/docker/variables#substitution-or-injection). Use the ID from `list` to update or delete it:

```bash
arcane-cli variables create --key DOMAIN --value example.com
arcane-cli variables list
arcane-cli variables update <id> --value staging.example.com
arcane-cli variables delete <id>
```

Resend variables and cached provider keys to agents, or check the last sync result. To fetch new values from a provider, use [provider refresh](#external-providers) instead.

```bash
arcane-cli variables sync
arcane-cli variables sync --status
```

## Secrets

`variables list` shows plain variables. `secrets list` shows manual secrets and keys from enabled providers, including their agent scope, without printing values.

```bash
arcane-cli secrets create --key DB_PASSWORD --value "$DB_PASSWORD"
arcane-cli secrets list
arcane-cli secrets update <id> --value "$NEW_PASSWORD"
arcane-cli secrets delete <id>
```

Use the ID from `secrets list` to update or delete a manual secret. Existing scripts using `variables create --secret` still work.

### External providers

Run `arcane-cli secrets providers presets` to see preset IDs and field names. This example connects [Vault or OpenBao](/docs/docker/variables#example-vault-or-openbao) to the local agent (`0`). Set `VAULT_TOKEN` in your shell first. `--credentials-file -` reads `KEY=VALUE` lines from standard input.

```bash
printf 'token=%s\n' "$VAULT_TOKEN" | arcane-cli secrets providers create \
  --name postgres --preset vault-kv2 --agent 0 \
  --input baseUrl=https://vault.example.com:8200 \
  --path apps/postgres --credentials-file -
```

Use `--definition-file provider.yaml` instead of `--preset` for a [custom definition](/docs/docker/variables#custom-definitions). Omit `--agent` on creation to target all agents.

Use the provider ID from `list`. `test` previews keys; `refresh` fetches and syncs the current values. After rotating a secret, recreate services that use it.

```bash
arcane-cli secrets providers list
arcane-cli secrets providers test --id <id>
arcane-cli secrets providers refresh <id>
```

To change the scope, repeat `--agent <id>` or use `--agent all`. To pause a provider, use `update <id> --disabled`; re-enable it with `--disabled=false`.

```bash
arcane-cli secrets providers update <id> --agent 0 --key-prefix PROD_
arcane-cli secrets providers delete <id>
```

When updating inputs, repeat `--input key=value` for **every** input you want to keep. Omitted credentials are retained unless you change the destination or definition. Deleting a provider removes its Arcane configuration, not the upstream secrets.

## Images and volumes

```bash
arcane-cli images list
```

```bash
arcane-cli images pull nginx:latest
```

Reclaim space:

```bash
arcane-cli images prune
```

```bash
arcane-cli volumes sizes
```

Find out what's using a volume before you remove it:

```bash
arcane-cli volumes usage my-volume
```

## GitOps

```bash
arcane-cli gitops list
```

`status` shows the last [drift check](/docs/docker/git-sync#check-for-drift). Use `--check-drift` to inspect the files and containers again without syncing or redeploying. Add `--json` to export the result.

```bash
arcane-cli gitops status my-sync
arcane-cli gitops status my-sync --check-drift --json > status.json
```

```bash
arcane-cli gitops sync my-sync
```

Create a sync. `--mode` is `deploy` (pull, the default), `backup` (push), or `bidirectional` (pull and push). `backup` and `bidirectional` take `--project`, `--backup-directory`, repeatable `--backup-path`, and optional `--commit-message` (supports `{project}` and `{user}`).

```bash
arcane-cli gitops create --name my-app --mode bidirectional --repo-id <repo-id> --branch main --project my-app --backup-directory projects/my-app
```

For a sync that pushes to Git, preview the next push, list its revisions, or resolve a conflict. `--strategy` is `use_arcane` (default) or `use_repository`, which only a `bidirectional` sync accepts.

```bash
arcane-cli gitops preview my-app
```

```bash
arcane-cli gitops history my-app --limit 20
```

```bash
arcane-cli gitops resolve my-app --strategy use_repository
```

Add a Git repository. `--provider` (`github`, `gitlab`, `gitea`, or `bitbucket`) sets the link format for files and commits; leave it out to detect it from the URL. `repos update` takes the same flag.

```bash
arcane-cli repos create --name my-repo --url https://git.example.com/me/stacks.git --provider gitea --auth-type none
```

### Saved Git credentials

`repos credentials create` and `update` read JSON from standard input. For HTTPS, supply `name`, `host`, `authType` (`http`), `username`, and `token`. For SSH, use `authType` (`ssh`), `sshKey`, and optionally `sshKeyPassphrase` instead of a username and token. Keep files containing secrets out of Git.

```bash
arcane-cli repos credentials create < credential.json
arcane-cli repos credentials list
```

Use the returned ID to [share a credential](/docs/docker/git-sync#reuse-git-credentials) across repositories on the same host. To rotate just the token, pass a JSON object containing only `token`.

```bash
arcane-cli repos create --name stacks --url https://git.example.com/me/stacks.git --credential-id "$CREDENTIAL_ID"
arcane-cli repos update my-repo --credential-id "$CREDENTIAL_ID"
arcane-cli repos credentials update "$CREDENTIAL_ID" < rotation.json
```

To detach a repository, pass `--credential-id ''` to `repos update`. Once no repositories use the credential, remove it with `arcane-cli repos credentials delete "$CREDENTIAL_ID"`.

## System

Free up space on every agent, or pass `--agent` for one:

```bash
arcane-cli system prune
```

Check whether an Arcane upgrade is available, and apply it:

```bash
arcane-cli system upgrade --check
```

```bash
arcane-cli system upgrade
```

Turn a `docker run` command into Compose:

```bash
arcane-cli system convert "docker run -d -p 8080:80 nginx"
```

## Vulnerabilities

Get a summary or the full findings list, scan an image now, or show one image's findings:

```bash
arcane-cli images vulnerabilities summary
```

```bash
arcane-cli images vulnerabilities list
```

```bash
arcane-cli images vulnerabilities scan nginx:latest
```

```bash
arcane-cli images vulnerabilities image nginx:latest
```

Silence a CVE you've reviewed (and list or undo ignores with `ignored` / `unignore`):

```bash
arcane-cli images vulnerabilities ignore CVE-2026-1234
```

## Users and access

Set a user's role assignments. Add `:<agent-id>` to scope one to an agent:

```bash
arcane-cli admin roles assign <user-id> --role role_deployer:<agent-id>
```

List a user's assignments:

```bash
arcane-cli admin roles assignments <user-id>
```

Map an OIDC claim value to a role:

```bash
arcane-cli admin oidc create --claim docker-admins --role role_admin
```

Read the Event Log:

```bash
arcane-cli admin events list
```

You can also manage custom roles with `admin roles` (`list`, `get`, `create`, `update`, `delete`, `permissions`) and role assignments with `admin roles assign` and `assignments`. See [Roles & Permissions](/docs/access/roles) for details.

## System backups

Manage [Arcane system backups](/docs/docker/backups) from the terminal:

```bash
arcane-cli admin backups list
```

```bash
arcane-cli admin backups create
```

```bash
arcane-cli admin backups restore <backup-id>
```

There are also subcommands for retention policies (`policies`), the recovery key (`recovery`), uploading a local backup to S3 (`upload`), and finding S3 restore points not in the database (`discover`).

These commands manage the manager's backups. Remote agent backups are managed under **System → Backups**.

## Podman

These commands work on Podman agents; see [Podman Overview](/docs/podman/overview) for host requirements. Check what the host supports first:

```bash
arcane-cli podman status
```

Pods take the same flags as `podman pod create`:

```bash
arcane-cli podman pods list
```

```bash
arcane-cli podman pods create --name web -p 8080:80 --memory 512m
```

```bash
arcane-cli podman pods stop web --timeout 30
```

```bash
arcane-cli podman pods delete web --force
```

Install a Quadlet with any files it needs, then start its unit:

```bash
arcane-cli podman quadlets install web.kube --extra-file web.yaml
```

```bash
arcane-cli podman quadlets start web.kube
```

Play, tear down, or generate Kubernetes YAML:

```bash
arcane-cli podman kube play web.yaml --replace
```

```bash
arcane-cli podman kube down web.yaml
```

```bash
arcane-cli podman kube generate web --type deployment --service
```

Create or replace a secret. Without `--file`, the CLI prompts for the value, or reads one line from stdin:

```bash
arcane-cli podman secrets create db-password --file ./db-password.txt
```

```bash
arcane-cli podman secrets update db-password
```

Run Podman auto-update. `--dry-run` needs Podman 6.2 or later:

```bash
arcane-cli podman autoupdate --dry-run
```

## Activities and webhooks

```bash
arcane-cli activities list
```

```bash
arcane-cli activities get <activity-id>
```

Create an [inbound webhook](/docs/reference/api#project-and-gitops-targets) for selected projects or for the Git syncs in one repository. Replace the example IDs with IDs from your agent.

```bash
arcane-cli webhooks create --agent 0 --name media --target project --action redeploy \
  --target-mode selected --resource-ids project-a,project-b

arcane-cli webhooks create --agent 0 --name homelab --target gitops --action sync \
  --target-mode repository --repository-id "$REPO_ID" --branch main \
  --changed-files-only --skip-disabled
```

Use `--target-mode all` without IDs to include all resources of the chosen type on that agent. `webhooks update` takes the same selection and filter flags. Save the token when you create the webhook; `list` won't show it again.

```bash
arcane-cli webhooks list
```

```bash
arcane-cli webhooks trigger <token>
```

## Build a plugin

Build the [Node clock example](/docs/plugins/build) from its parent directory. This runs the plugin locally to generate its manifest, so only build trusted source. You can build without connecting to a server.

```bash
arcane-cli plugin build ./node-clock
```

The CLI writes `node-clock.zip` to the current directory. Add `--index` to generate `index.json` beside the ZIP for [GitHub releases](/docs/plugins/registries#publish-on-github). Use `-o` or `--archive` to choose the ZIP path, `--output json` to print the result as JSON, or `--target` to [select platforms](/docs/plugins/build#choose-build-targets). [Upload the ZIP](/docs/plugins/install#upload-a-zip) to install it.

## Updater

Inspect the automatic updater, trigger a run, and view history:

```bash
arcane-cli updater status
```

```bash
arcane-cli updater run
```

```bash
arcane-cli updater history
```

History shows one row per resource: resource, type, status, whether the update was applied, and start time. `--limit` (`-n`) sets how many entries to return (default 50).

## Update the CLI

```bash
arcane-cli self-update run
```

Switch between the stable and next release channels:

```bash
arcane-cli self-update channel next
```

`self-update` checks the release signature before it trusts any checksum. Every release signs its checksum file with the Arcane [cosign key](https://github.com/getarcaneapp/arcane/blob/main/cosign.pub) and records it in Sigstore's public transparency log. The CLI downloads the checksum file and its `.sigstore.json` bundle and confirms the file was signed with the Arcane key, is in the transparency log, and is unchanged. Only then does it check the binary against that checksum. The key is built in, so you don't need `cosign` installed.

If verification fails, the update stops and your binary is unchanged; there's no fallback to an unverified update. Verification also runs with `--dry-run` and `--json`, and the JSON output reports `signatureVerified` and `bundleUrl`.

The first update downloads Sigstore's trust data from `tuf-repo-cdn.sigstore.dev`. It's cached in `arcane-cli/sigstore` under your user cache directory (`~/.cache` on Linux, `~/Library/Caches` on macOS). Later updates use the cache, even offline, until the trust data expires; then the CLI must reach `tuf-repo-cdn.sigstore.dev` again.

Releases before v1.18.0 are unsigned, so `self-update` can't install them. A signature proves Arcane published a release. It doesn't stop you from installing an older signed release, for example with `--version`.

## Diagnose problems and set up your shell

Diagnose connectivity and configuration problems, install shell completion, or generate secrets and certificates for a new install:

```bash
arcane-cli doctor
```

```bash
arcane-cli completion zsh
```

```bash
arcane-cli generate secret
```

## Scripting

Every command accepts `--output json` (or `--json`), so you can pair it with `jq`:

```bash
arcane-cli containers list --json | jq -r ".data[].name"
```

In JSON mode, stdout carries exactly one JSON document; status and progress go to stderr. List commands print the paginated response with `data` and `pagination`; others print only the resource or result. `images pull`, `images build`, and streaming `projects` commands print an array of progress frames when done.

Commands that remove or reset resources ask for confirmation. Add `--yes` to skip prompts in unattended scripts; on delete commands, `--force` also works.

> [!IMPORTANT]
> Without a terminal, or with `--json`, a prompt fails with `confirmation required: re-run with --yes` instead of waiting for input. Piping `y` into the command doesn't answer it.

`--all` (`-a`) returns every item, ignoring pagination. It can't be combined with `--limit` or `--start`:

```bash
arcane-cli containers list --all --json
```

> [!NOTE]
> `--all` means "ignore pagination", not "include stopped containers". `containers list` already returns containers in every state.

## Renamed flags

Arcane 3.0 removed these old flag names, so scripts using them fail with `unknown flag`. They clashed with the global `--env` (now `--agent`), `--config`, and `--output` flags, or were separate off switches.

| Command                                                                                                                                                                                        | Old flag     | New flag              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------- |
| `containers create`                                                                                                                                                                            | `--env`      | `--env-var`, `-e`     |
| `admin notifications settings set`                                                                                                                                                             | `--config`   | `--provider-config`   |
| `templates download`                                                                                                                                                                           | `--output`   | `--output-file`, `-o` |
| `agents create`, `agents update`, `registries create`, `registries update`, `templates registries update`, `admin federated create`, `admin federated update`, `admin backups policies update` | `--disabled` | `--enabled=false`     |
