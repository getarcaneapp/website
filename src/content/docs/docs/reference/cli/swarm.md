---
title: "CLI Swarm"
description: "Manage Docker Swarm clusters, nodes, services, and stacks with arcane-cli."
---

Swarm commands find the agent that manages your swarm. You only need `--agent` with more than one swarm. See [Docker Swarm](/docs/remote/swarm) for the concepts and permissions.

## Start or join a swarm

```bash
arcane-cli swarm status
arcane-cli swarm init --agent production --advertise-addr 192.168.1.10
```

Add other agents. Arcane passes the join token to them for you:

```bash
arcane-cli swarm agents join web-2 web-3
arcane-cli swarm agents join db-1 --role manager
```

To join a swarm that Arcane doesn't manage, use `arcane-cli swarm join <manager-address> --agent <agent>`. It asks for the join token.

## Unlock or leave

With autolock on, a restarted manager stays locked until you enter the unlock key. Save the key while the swarm runs:

```bash
arcane-cli swarm update --autolock
arcane-cli swarm key get
```

```bash
arcane-cli swarm unlock
```

Take an agent out of its swarm:

```bash
arcane-cli swarm leave --agent web-2
```

> [!CAUTION]
> Managers and locked nodes need `--force`. If the last manager leaves, all services, stacks, configs, and secrets are lost.

## Nodes

```bash
arcane-cli swarm nodes list
arcane-cli swarm nodes drain web-2
arcane-cli swarm nodes activate web-2
arcane-cli swarm nodes promote web-2
arcane-cli swarm nodes update web-2 --label zone=east
```

`drain` moves all tasks off a node. `activate` lets it take tasks again.

To run an Arcane agent on a node that has none:

```bash
arcane-cli swarm nodes agents deploy web-2
```

## Services

```bash
arcane-cli swarm services create web --image nginx:alpine --replicas 2 --port 8080:80
arcane-cli swarm services list
arcane-cli swarm services logs web --follow
arcane-cli swarm services tasks web
arcane-cli swarm services scale web 3
```

```bash
arcane-cli swarm services update web --image nginx:1.29 --env-var MODE=prod
arcane-cli swarm services redeploy web
arcane-cli swarm services rollback web
```

`redeploy` restarts the service on the newest image for its tag. In `update`, `--port`, `--volume`, `--network`, and `--constraint` replace the whole list.

## Stacks

```bash
arcane-cli swarm stacks deploy shop --file compose.yaml --env-file .env
arcane-cli swarm stacks list
arcane-cli swarm stacks render shop
arcane-cli swarm stacks source shop > compose.yaml
```

`deploy` replaces every saved file of the stack. To change only some files, use `update`:

```bash
arcane-cli swarm stacks update shop --env-file .env
```

`stacks down` removes a stack from the swarm but keeps its files, so `stacks up` can start it again. `stacks delete` removes both.

## Configs and secrets

```bash
arcane-cli swarm configs create nginx.conf --file ./nginx.conf
arcane-cli swarm secrets create db_password --file ./db_password.txt
```

Without `--file`, `secrets create` asks for the value.
