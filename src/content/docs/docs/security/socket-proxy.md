---
title: "Socket Proxy"
description: "Limit what Arcane can do through the Docker socket by putting a proxy in front of it."
---

A socket proxy is a small container that sits between Arcane and `/var/run/docker.sock`. It forwards only the Docker API routes you allow and blocks the rest.

> [!TIP]
> A Manager that only manages remote agents needs no socket, so no proxy either. See [Run the Manager without local Docker](/docs/remote/agents#run-the-manager-without-local-docker).

## What it does and does not protect

- It filters **which API routes** Arcane can call. Blocked routes (for example plugins) fail.
- The `:ro` on the socket mount does **not** make API calls read-only. It only stops the proxy from changing the socket file. Allowed `POST` and `DELETE` calls still change Docker.
- Both configs below allow creating and starting containers, and running `exec` in them. Arcane needs that to manage your stacks.

> [!WARNING]
> Anyone who can create containers can mount the host's root filesystem or run a privileged container. If Arcane is compromised, the attacker can still take over the host, even with a proxy. Treat Arcane's login and API keys like root access.

## Set up the proxy

1. Read [Installation](/docs/get-started/installation) for the encryption key, projects folder, and first login.
2. Create a `compose.yaml` from one of the examples below. We recommend **wollomatic/socket-proxy** (which is what the [Instance Generator](/generator) produces); only use **Tecnativa** if you're already running it.
3. Replace `<your-encryption-key>` with your key and `/opt/docker` with your projects folder.
4. Run `docker compose up -d`.

The proxy starts first. Arcane connects to it through `DOCKER_HOST=tcp://docker-socket-proxy:2375`.

> [!NOTE]
> On SELinux hosts, add `:z` to host bind mounts Arcane manages, such as the projects, builds, and backups folders. `label:disable` is only needed when mounting the socket directly.

### wollomatic/socket-proxy

```yaml
services:
  docker-socket-proxy:
    image: wollomatic/socket-proxy:1.13.1
    container_name: arcane-docker-proxy
    user: "0:0"
    command:
      - "-listenip=0.0.0.0"
      - "-allowfrom=arcane,arcane-upgrader,arcane-trivy"
      - "-allowhealthcheck"
      - '-allowGET=(/v[\d.]+)?/_ping'
      - '-allowGET=(/v[\d.]+)?/events(/.*)?'
      - '-allowGET=(/v[\d.]+)?/version'
      - '-allowGET=(/v[\d.]+)?/info(/.*)?'
      - '-allowGET=(/v[\d.]+)?/system/df'
      - '-allowGET=(/v[\d.]+)?/containers(/.*)?'
      - '-allowGET=(/v[\d.]+)?/exec(/.*)?'
      - '-allowGET=(/v[\d.]+)?/images(/.*)?'
      - '-allowGET=(/v[\d.]+)?/networks(/.*)?'
      - '-allowGET=(/v[\d.]+)?/volumes(/.*)?'
      - '-allowGET=(/v[\d.]+)?/distribution(/.*)?'
      - '-allowGET=(/v[\d.]+)?/swarm(/.*)?'
      - '-allowGET=(/v[\d.]+)?/nodes(/.*)?'
      - '-allowGET=(/v[\d.]+)?/services(/.*)?'
      - '-allowGET=(/v[\d.]+)?/tasks(/.*)?'
      - '-allowGET=(/v[\d.]+)?/secrets(/.*)?'
      - '-allowGET=(/v[\d.]+)?/configs(/.*)?'
      - '-allowHEAD=(/v[\d.]+)?/_ping'
      - '-allowHEAD=(/v[\d.]+)?/version'
      - '-allowPOST=(/v[\d.]+)?/containers(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/exec(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/images(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/networks(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/volumes(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/commit'
      - '-allowPOST=(/v[\d.]+)?/build(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/session'
      - '-allowPOST=(/v[\d.]+)?/grpc'
      - '-allowPOST=(/v[\d.]+)?/auth'
      - '-allowPOST=(/v[\d.]+)?/swarm(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/nodes(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/services(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/secrets(/.*)?'
      - '-allowPOST=(/v[\d.]+)?/configs(/.*)?'
      - '-allowPUT=(/v[\d.]+)?/containers(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/containers(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/images(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/networks(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/volumes(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/nodes(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/services(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/secrets(/.*)?'
      - '-allowDELETE=(/v[\d.]+)?/configs(/.*)?'
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    read_only: true
    cap_drop:
      - ALL
    security_opt:
      - no-new-privileges:true
    healthcheck:
      test: ["CMD", "./healthcheck"]
      interval: 2s
      timeout: 5s
      retries: 15
    networks:
      - arcane-internal
    restart: unless-stopped

  arcane:
    image: ghcr.io/getarcaneapp/manager:latest
    container_name: arcane
    ports:
      - "3552:3552"
    volumes:
      - arcane-data:/app/data
      - /opt/docker:/opt/docker:z
    environment:
      - ARCANE_ENCRYPTION_KEY=<your-encryption-key>
      - ARCANE_PROJECTS_DIRECTORY=/opt/docker
      - DOCKER_HOST=tcp://docker-socket-proxy:2375
    networks:
      - arcane-internal
    depends_on:
      - docker-socket-proxy
    healthcheck:
      test: ["CMD", "./arcane", "health", "--timeout", "2s"]
      interval: 10s
      timeout: 3s
      retries: 5
      start_period: 15s
    restart: unless-stopped

networks:
  arcane-internal:
    driver: bridge
    name: arcane-internal

volumes:
  arcane-data:
    name: arcane-data
```

wollomatic blocks any request whose method and path aren't allowed. The allowlist above is the minimum Arcane needs, including Swarm, builds, commits, BuildKit, registry auth, and image update checks.

`-allowfrom=arcane,arcane-upgrader,arcane-trivy` accepts Arcane, its self-upgrade helper, and its vulnerability scanners. `arcane-upgrader` is a temporary alias on the helper's user-defined network, so the helper stays authorized while Arcane is replaced. `arcane-trivy` is the same kind of alias, shared by every Trivy scan container. Without it, scans of locally built images fail. `-allowhealthcheck` enables the proxy's healthcheck. If you rename the Arcane container, replace `arcane` with its name and keep the other two; the proxy and these containers must share a user-defined network.

> [!IMPORTANT]
> Existing installs using `-allowfrom=arcane` must add `arcane-upgrader` and recreate the proxy. Install the Arcane release with this fix once via Docker Compose (pull and recreate the Arcane service), because older versions create helpers without the alias, even with a newer helper image. Later self-upgrades use the updated allowlist; no subnet-wide access is needed.
>
> To scan locally built images, update to Arcane 3.7.0 or newer, add `arcane-trivy`, and recreate the proxy. Older versions don't set this alias.

### Tecnativa docker-socket-proxy

```yaml
services:
  docker-socket-proxy:
    image: tecnativa/docker-socket-proxy:latest
    container_name: arcane-docker-proxy
    environment:
      - EVENTS=1
      - PING=1
      - VERSION=1
      - AUTH=1
      - SECRETS=0
      - POST=1
      - BUILD=1
      - COMMIT=1
      - CONFIGS=0
      - CONTAINERS=1
      - DISTRIBUTION=1
      - EXEC=1
      - GRPC=1
      - IMAGES=1
      - INFO=1
      - NETWORKS=1
      - NODES=0
      - PLUGINS=0
      - SERVICES=0
      - SESSION=1
      - SWARM=0
      - SYSTEM=1
      - TASKS=0
      - VOLUMES=1
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    networks:
      - arcane-internal
    restart: unless-stopped
    security_opt:
      - no-new-privileges:true

  arcane:
    image: ghcr.io/getarcaneapp/manager:latest
    container_name: arcane
    ports:
      - "3552:3552"
    volumes:
      - arcane-data:/app/data
      - /opt/docker:/opt/docker:z
    environment:
      - ARCANE_ENCRYPTION_KEY=<your-encryption-key>
      - ARCANE_PROJECTS_DIRECTORY=/opt/docker
      - DOCKER_HOST=tcp://docker-socket-proxy:2375
    networks:
      - arcane-internal
    depends_on:
      - docker-socket-proxy
    healthcheck:
      test: ["CMD", "./arcane", "health", "--timeout", "2s"]
      interval: 10s
      timeout: 3s
      retries: 5
      start_period: 15s
    restart: unless-stopped

networks:
  arcane-internal:
    driver: bridge
    name: arcane-internal

volumes:
  arcane-data:
    name: arcane-data
```

Tecnativa switches API sections with environment variables: `1` allows, `0` blocks.

| Variable                                                        | Value | Why                                                                         |
| --------------------------------------------------------------- | ----- | --------------------------------------------------------------------------- |
| `EVENTS`, `CONTAINERS`, `EXEC`, `IMAGES`, `NETWORKS`, `VOLUMES` | `1`   | Watch Docker activity and manage containers, images, networks, and volumes. |
| `POST`                                                          | `1`   | Create and change resources. Without it the proxy is read-only.             |
| `DISTRIBUTION`                                                  | `1`   | Inspect images and check for image updates.                                 |
| `PING`, `VERSION`, `INFO`                                       | `1`   | Health checks and Docker version and system info.                           |
| `SYSTEM`                                                        | `1`   | Allow `/system/df`, which scheduled pruning requires.                       |
| `AUTH`, `BUILD`, `COMMIT`, `GRPC`, `SESSION`                    | `1`   | Registry sign-in, image builds, and container commits.                      |
| `CONFIGS`, `NODES`, `SECRETS`, `SERVICES`, `SWARM`, `TASKS`     | `0`   | Block Swarm.                                                                |
| `PLUGINS`                                                       | `0`   | Block the plugin API, which Arcane doesn't use.                             |

> [!NOTE]
> Unlike the wollomatic allowlist, this blocks Swarm. To use Swarm through Tecnativa, set `SWARM`, `NODES`, `SERVICES`, `TASKS`, `SECRETS`, and `CONFIGS` to `1`.
