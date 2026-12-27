---
title: "CLI Podman"
description: "Manage Podman pods, Quadlets, Kubernetes YAML, and secrets with arcane-cli."
---

These commands skip agents without Podman. See [Podman Overview](/docs/podman/overview) for what the host needs, and check what it supports:

```bash
arcane-cli podman status
arcane-cli podman info
```

## Pods

`create` takes the same flags as `podman pod create`, except `-c`:

```bash
arcane-cli podman pods create --name web -p 8080:80 --memory 512m
arcane-cli podman pods list
arcane-cli podman pods stats
arcane-cli podman pods stop web --timeout 30
arcane-cli podman pods delete web
```

## Quadlets

Check a file with Podman's generator, install it, and start its unit:

```bash
arcane-cli podman quadlets preview web.container
arcane-cli podman quadlets install web.container
arcane-cli podman quadlets start web.container
arcane-cli podman quadlets journal web.container
```

Add `--extra-file web.yaml` to `preview` and `install` when the Quadlet needs another file, such as Kubernetes YAML.

Change an installed Quadlet:

```bash
arcane-cli podman quadlets file web.container > web.container
arcane-cli podman quadlets update web.container --file web.container
arcane-cli podman quadlets restart web.container
```

## Kubernetes YAML

```bash
arcane-cli podman kube play web.yaml --replace
arcane-cli podman kube generate web --type deployment --service > web.yaml
arcane-cli podman kube down web.yaml
```

> [!CAUTION]
> `kube down --force` also deletes the volumes from the YAML, with their data.

## Secrets

Without `--file`, the CLI asks for the value or reads one line from stdin:

```bash
arcane-cli podman secrets create db-password --file ./db-password.txt
arcane-cli podman secrets update db-password
```

`update` replaces the whole secret. Pass `--driver`, `--driver-opt`, and `--label` again to keep them.

## Auto-update

```bash
arcane-cli podman autoupdate
```

`--dry-run`, `--filter`, `--rollback`, `--tls-verify`, and `--authfile` need Podman 6.2 or later.
