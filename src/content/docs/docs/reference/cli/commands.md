---
title: "CLI Commands"
description: "Manage containers, projects, volumes, and networks with arcane-cli, and find the right command for everything else."
---

[Set your server URL and sign in](/docs/reference/cli/config) first. These pages show the commands you need most. Add `--help` to any command for all its subcommands, flags, and examples:

```bash
arcane-cli --help
arcane-cli projects backups --help
```

| Task                                                     | Page                                                      |
| -------------------------------------------------------- | --------------------------------------------------------- |
| Images, builds, registries, vulnerabilities, and updates | [Images & Security](/docs/reference/cli/images)           |
| System, project, and volume backups, and S3              | [Backups](/docs/reference/cli/backups)                    |
| Git syncs, variables, secrets, webhooks, and templates   | [GitOps & Secrets](/docs/reference/cli/gitops)            |
| Swarm clusters, nodes, services, and stacks              | [Swarm](/docs/reference/cli/swarm)                        |
| Pods, Quadlets, and Kubernetes YAML                      | [Podman](/docs/reference/cli/podman)                      |
| Your account, users, groups, roles, MFA, and SCIM        | [Accounts & Access](/docs/reference/cli/accounts)         |
| Agents, jobs, events, settings, diagnostics, and plugins | [Server Administration](/docs/reference/cli/server)       |
| JSON output, exit codes, and pipes                       | [Scripting](/docs/reference/cli/scripting)                |

## Find something

```bash
arcane-cli search nginx
arcane-cli search web --type container,project
arcane-cli ports list --search 8080
```

## Containers

```bash
arcane-cli containers list
arcane-cli containers list --status unhealthy
arcane-cli containers get web
arcane-cli containers restart web
```

`start`, `stop`, `pause`, `unpause`, `kill`, `redeploy`, and `delete` work the same way.

> [!CAUTION]
> `containers kill` doesn't ask first. Use `stop` for a clean shutdown.

### Logs

```bash
arcane-cli containers logs web --follow
arcane-cli containers logs web --since 10m --tail all
arcane-cli containers logs web --download web.log
```

Logs show the last 100 lines unless you set `--tail`.

### Run a command

`exec` runs a command and exits with its exit code:

```bash
arcane-cli containers exec web ls -la /app
arcane-cli containers exec web -- sh -c 'exit 3'
arcane-cli containers exec --user postgres db psql < dump.sql
```

Leave out the command to open a shell:

```bash
arcane-cli containers exec web
```

> [!IMPORTANT]
> Put flags such as `--user` and `--shell` **before** the container. Everything after it belongs to the command.

If the CLI says the agent is too old to run commands, [update the agent](/docs/remote/agents).

To connect to the container's main process instead, use `arcane-cli containers attach web`. Press Ctrl+] to leave `exec` or `attach`. If the attached container has no terminal, press Ctrl+C.

### Resource use

```bash
arcane-cli containers stats
arcane-cli containers stats web --once
arcane-cli containers top web
arcane-cli containers metrics web --range 24h
```

`stats` is live, and `--once` prints a single sample. `metrics` shows stored history for `1h`, `6h`, `24h`, or `7d`.

### Create and change

```bash
arcane-cli containers create --name web --image nginx:alpine --port 8080:80 --restart unless-stopped
arcane-cli containers edit web --memory 512m --env-var MODE=prod
```

Editing recreates the container, so its ID changes.

Turn existing containers into a Compose file:

```bash
arcane-cli containers compose web db > compose.yaml
```

### Update

```bash
arcane-cli containers updates
arcane-cli containers update web
arcane-cli containers auto-update web --enabled=false
```

`updates` lists containers with a newer image. `update` pulls it and recreates the container. To update everything at once, see [Update to newer images](/docs/reference/cli/images#update-to-newer-images).

## Projects

```bash
arcane-cli projects list
arcane-cli projects create --name shop --file compose.yaml --env-file .env
arcane-cli projects up shop
arcane-cli projects down shop
arcane-cli projects logs shop --follow
```

Pull the latest images and restart:

```bash
arcane-cli projects redeploy shop --pull always
```

Update only the services with a newer image:

```bash
arcane-cli projects upgrade shop
```

> [!TIP]
> `up`, `redeploy`, and `pull` print Docker's progress to stderr and allow up to 30 minutes for large pulls and builds.

### Change files

Print or replace the Compose file, or edit files next to it:

```bash
arcane-cli projects compose shop > compose.yaml
arcane-cli projects update shop --file compose.yaml
arcane-cli projects workspace list shop
arcane-cli projects workspace put shop ./nginx.conf config/nginx.conf
```

Go back to an earlier version of the Compose files, then redeploy:

```bash
arcane-cli projects revisions list shop
arcane-cli projects revisions restore shop <revision-id>
```

### Move, copy, and export

`--check` shows what stands in the way without changing anything:

```bash
arcane-cli projects copy shop --to edge-1 --check
arcane-cli projects move shop --to edge-1
```

`move` takes the volume data along. `copy` only does with `--volumes`.

```bash
arcane-cli projects export shop shop.tar.gz --all-volumes --stop
arcane-cli projects import shop.tar.gz --name shop2 --start
```

To back up a project, see [Project backups](/docs/reference/cli/backups#project-backups).

### Remove

```bash
arcane-cli projects destroy shop
```

> [!WARNING]
> `destroy` deletes the project's files from disk. Pass `--remove-files=false` to keep them. Volumes are kept unless you add `--remove-volumes`.

## Volumes

```bash
arcane-cli volumes list
arcane-cli volumes sizes
arcane-cli volumes usage app-data
arcane-cli volumes create --name app-data
```

Read and change files in a volume:

```bash
arcane-cli volumes workspace app-data
arcane-cli volumes workspace cat app-data conf/nginx.conf
arcane-cli volumes workspace put app-data ./nginx.conf conf/nginx.conf
```

Download a volume's contents without creating a backup. This needs `volumes:backup`:

```bash
arcane-cli volumes export app-data app-data.tar.gz
```

Containers keep running during the export. Stop them first if they write to the volume.

`volumes prune` deletes unused anonymous volumes. Volumes with a name are kept until you run `volumes delete`.

## Networks

```bash
arcane-cli networks list
arcane-cli networks topology
arcane-cli networks create --name backend --subnet 10.20.0.0/24
arcane-cli networks connect backend web --alias api
arcane-cli networks prune
```

## Disk space

```bash
arcane-cli system df
arcane-cli system prune
arcane-cli system prune --images all --volumes anonymous
```

By default, `prune` removes stopped containers, unused networks, and images without a tag. It covers every agent unless you pass `--agent`.
