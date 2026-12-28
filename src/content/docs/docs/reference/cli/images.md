---
title: "CLI Images & Security"
description: "Pull, build, scan, patch, and update images, and manage registries with arcane-cli."
---

## Images

```bash
arcane-cli images list
arcane-cli images list --updates has_update
arcane-cli images search nginx
arcane-cli images pull nginx:alpine
arcane-cli images tag nginx:alpine myorg/nginx:1.0
```

Save an image to a file, or load one:

```bash
arcane-cli images export nginx:alpine nginx.tar
arcane-cli images upload nginx.tar
```

Remove images that no container uses:

```bash
arcane-cli images prune
arcane-cli images prune --until 168h
```

## Build an image

Build from Git:

```bash
arcane-cli images build https://github.com/myorg/app.git --tag myorg/app:1.0
```

A folder must be on the agent's host, not on your computer. Copy your files to the build workspace first, which is `/builds` by default:

```bash
arcane-cli images builds workspace put ./Dockerfile app/Dockerfile
arcane-cli images build /builds/app --tag app:1.0 --load
```

`arcane-cli images builds` lists past builds.

## Registries

`create` asks for the token, or reads it from stdin:

```bash
arcane-cli registries create --url ghcr.io --username me < token.txt
arcane-cli registries test ghcr.io
```

Replace a token, or save the repositories you push builds to:

```bash
arcane-cli registries update ghcr.io --token - < token.txt
arcane-cli registries update ghcr.io --repository myorg/app --repository myorg/api
```

Browse a registry:

```bash
arcane-cli registries repositories list registry.example.com
arcane-cli registries tags list registry.example.com myorg/app
arcane-cli registries tags delete registry.example.com myorg/app 1.0
```

> [!WARNING]
> Deleting a tag also deletes every other tag of the same image.

If a registry only speaks plain HTTP, Arcane won't send its password until you allow it. See [Registries without HTTPS](/docs/docker/images#registries-without-https).

```bash
arcane-cli registries update registry.lan:5000 --insecure
```

## Update to newer images

Check the registries, then update everything that has a newer image:

```bash
arcane-cli images updates check --all
arcane-cli updater run --dry-run
arcane-cli updater run
```

Name resources to update only those:

```bash
arcane-cli updater run web worker --type project --agent production
```

Read the release notes of an update, or see what the updater did:

```bash
arcane-cli images updates notes grafana/grafana:12.0.0
arcane-cli updater overview
arcane-cli updater history
```

## Vulnerabilities

```bash
arcane-cli images vulnerabilities scan nginx:alpine
arcane-cli images vulnerabilities get nginx:alpine
arcane-cli images vulnerabilities image nginx:alpine
```

The scan runs in the background. `get` shows its status and which packages to fix, and `image` lists every finding.

Across all scanned images:

```bash
arcane-cli images vulnerabilities overview
arcane-cli images vulnerabilities scans
arcane-cli images vulnerabilities list --severity critical,high --fixable
arcane-cli images vulnerabilities export findings.csv --severity critical,high
```

Ignore a finding you've reviewed, or everything that matches a filter:

```bash
arcane-cli images vulnerabilities ignore CVE-2026-1234 --image nginx:alpine --package openssl --reason "Not reachable"
arcane-cli images vulnerabilities bulk ignore --image nginx --severity low,unknown
arcane-cli images vulnerabilities ignored
arcane-cli images vulnerabilities unignore <ignore-id>
```

## Patch an image

`patch` updates the image's OS packages and saves the result under a new tag. The original image and running containers don't change.

```bash
arcane-cli images patches targets
arcane-cli images patch nginx:alpine
arcane-cli images patches list
```

If [scheduled patching](/docs/security/scheduled-image-patching) waits for your approval, review the deployments:

```bash
arcane-cli updater patches list
arcane-cli updater patches approve shop/web
arcane-cli updater patches rollback shop/web
```
