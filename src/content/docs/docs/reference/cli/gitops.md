---
title: "CLI GitOps & Secrets"
description: "Manage Git repositories, syncs, variables, secrets, templates, and webhooks with arcane-cli."
---

## Git repositories

```bash
arcane-cli repos create --name stacks --url https://github.com/myorg/stacks.git --auth-type none
arcane-cli repos test stacks
arcane-cli repos files stacks --branch main
```

For a private repository, use a token or an SSH key:

```bash
arcane-cli repos create --name shop --url https://github.com/myorg/shop.git --auth-type http --username me --token-file ./token.txt
arcane-cli repos create --name shop --url git@github.com:myorg/shop.git --auth-type ssh --ssh-key ~/.ssh/id_ed25519
```

`--provider` (`github`, `gitlab`, `gitea`, or `bitbucket`) sets the link format for files and commits. Leave it out to detect it from the URL.

### Saved Git credentials

[Share a credential](/docs/docker/git-sync#reuse-git-credentials) between repositories on the same host:

```bash
arcane-cli repos credentials create --name github --host github.com --auth-type http --username me --token-file ./token.txt
arcane-cli repos create --name shop --url https://github.com/myorg/shop.git --credential-id github
```

Replace the token for all of them:

```bash
arcane-cli repos credentials update github --token-file ./token.txt
```

To detach a repository, pass `--credential-id ""` to `repos update`. You can delete a credential once no repository uses it.

## Git syncs

```bash
arcane-cli gitops create --name shop --repo-id stacks --branch main --compose-path shop/compose.yaml --auto-sync --interval 15
arcane-cli gitops list
arcane-cli gitops sync shop
```

`status` shows the last [drift check](/docs/docker/git-sync#check-for-drift). `--check-drift` checks again without syncing or redeploying:

```bash
arcane-cli gitops status shop
arcane-cli gitops status shop --check-drift --json > status.json
```

Create several syncs from a JSON file:

```bash
arcane-cli gitops import --file syncs.json
```

`gitops import --help` lists the fields. The command fails if any sync wasn't imported.

### Push to Git

`--mode` is `deploy` (pull, the default), `backup` (push), or `bidirectional` (both):

```bash
arcane-cli gitops create --name shop --mode bidirectional --repo-id stacks --branch main --project shop --backup-directory projects/shop
```

Preview the next push, or see what earlier ones changed:

```bash
arcane-cli gitops preview shop
arcane-cli gitops history shop
arcane-cli gitops revision shop <commit>
```

Resolve a conflict by keeping Arcane's files (`use_arcane`, the default) or the repository's (`use_repository`, only for `bidirectional`):

```bash
arcane-cli gitops resolve shop --strategy use_repository
```

## Variables

A variable applies to every agent unless you pass `--agent`, which you can repeat. Without `--inject`, it's only used for [Compose substitution](/docs/docker/variables#substitution-or-injection).

```bash
arcane-cli variables create --key DOMAIN --value example.com
arcane-cli variables list
arcane-cli variables update DOMAIN --value staging.example.com
arcane-cli variables delete DOMAIN
```

Send variables and cached provider keys to the agents again, or check the last result:

```bash
arcane-cli variables sync
arcane-cli variables sync --status
```

## Secrets

The CLI asks for the value, or reads it from a file or stdin. `list` never prints values.

```bash
arcane-cli secrets create --key DB_PASSWORD
arcane-cli secrets create --key API_TOKEN --value-file ./api-token.txt
arcane-cli secrets list
arcane-cli secrets update DB_PASSWORD
arcane-cli secrets delete DB_PASSWORD
```

### External providers

`presets` lists the supported providers and their fields. This example connects [Vault or OpenBao](/docs/docker/variables#example-vault-or-openbao) to the agent `production`. The credentials file holds `KEY=VALUE` lines, here `token=...`:

```bash
arcane-cli secrets providers presets
arcane-cli secrets providers create --name postgres --preset vault-kv2 --agent production \
  --input baseUrl=https://vault.example.com:8200 \
  --path apps/postgres --credentials-file ./vault.env
```

For a [custom definition](/docs/docker/variables#custom-definitions), check the file, then use it instead of a preset:

```bash
arcane-cli secrets providers validate ./provider.yaml
arcane-cli secrets providers create --name internal --definition-file ./provider.yaml
```

`test` shows the key names a provider returns. `refresh` fetches the current values and sends them to the agents. Recreate the services that use a secret after you change it.

```bash
arcane-cli secrets providers list
arcane-cli secrets providers test --id postgres
arcane-cli secrets providers refresh postgres
arcane-cli secrets providers update postgres --agent production --key-prefix PROD_
```

- **Change the scope:** repeat `--agent`, or pass `--agent all`.
- **Pause a provider:** pass `--disabled` to `update`. Turn it on again with `--disabled=false`.
- **Change inputs:** repeat `--input key=value` for **every** input you want to keep. Credentials stay unless you change the destination or definition.

## Templates

```bash
arcane-cli templates list
arcane-cli templates create --name nginx --file compose.yaml --env-file .env
arcane-cli templates content nginx
```

## Webhooks

Create an [inbound webhook](/docs/reference/api#project-and-gitops-targets), and save its token. It's shown once.

```bash
arcane-cli webhooks create --name deploy-shop --target project --action redeploy --target-id shop
arcane-cli webhooks trigger --token-file ./webhook-token
```

Target selected projects, or every sync that uses one repository and branch. `--target-mode all` covers everything of that type on the agent.

```bash
arcane-cli webhooks create --agent production --name media --target project --action redeploy \
  --target-mode selected --resource-ids <project-id>,<project-id>

arcane-cli webhooks create --agent production --name homelab --target gitops --action sync \
  --target-mode repository --repository-id <repository-id> --branch main \
  --changed-files-only --skip-disabled
```
