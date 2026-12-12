---
title: "Swarm Nodes and Agents"
description: "Deploy Arcane as a global Swarm service or connect individual agents to manage node-local resources."
---

The **Nodes** page lists every Swarm node with its hostname, role, status, availability, Docker version, and agent status. Use it to drain or remove nodes, and to connect an Arcane Agent to a node so you can manage that host's own containers, images, volumes, and networks.

## Change node availability and role

| Availability | Effect                                                 |
| ------------ | ------------------------------------------------------ |
| **active**   | The node accepts new tasks.                            |
| **pause**    | The node keeps its current tasks but gets no new ones. |
| **drain**    | Swarm moves the node's tasks to other nodes.           |

You can also promote a worker, demote a manager, or remove a node.

> [!WARNING]
> Swarm needs a majority of its managers online to keep working. Before you demote or remove a manager, make sure enough managers remain.

## Connect an agent to a node

Without an agent, Arcane sees only cluster-wide resources like services and stacks. With one, the node's Agent dialog links to that host's own resources. The Manager's own node is covered automatically.

### Use an existing remote agent

If the host is already a [Remote Agent](/docs/remote/agents), add it with **Easy Join** (see [Swarm Cluster](/docs/remote/swarm-cluster)). It then covers the node without re-enrolling. If it joined some other way, open **Swarm → Nodes**: Arcane links a single Remote Agent reporting the same Swarm node ID automatically. This needs `swarm-nodes:list`.

### Create a new agent for a node

1. In **Swarm → Nodes**, open the node's Agent dialog and choose **Create agent**. Arcane creates a Remote Agent and shows a `docker run` command and a Compose snippet for `ghcr.io/getarcaneapp/agent` with a single-use enrollment token.
2. Run one of them on that node.
3. Click **Refresh Status**. The node shows **connected** once the agent reports the expected node ID.

### Enroll many nodes with one token

You can [use a multi-use enrollment token](/docs/remote/agents#enroll-many-hosts-with-one-token) to run agents individually. For an existing Swarm, deploy one global service instead of installing an agent on each host.

## Deploy a global agent service

Docker Swarm runs one agent task on each eligible worker, including workers that join later. Each task exchanges the shared enrollment token for its own Arcane credentials. You don't need to create an agent for each worker or pin tasks to individual hosts.

**Connect a Swarm manager first.** If the Arcane Manager uses a Swarm manager's local Docker socket, no extra pairing is needed. For a remote manager, use either of these paths:

- **Already a Swarm manager:** [Add a Remote Agent](/docs/remote/agents#add-an-agent) on that host with its own single-use deployment token. If it was enrolled with a shared token or became a manager outside Arcane, [re-enroll it](/docs/remote/agents#re-enroll-an-agent) with a new deployment token.
- **Already an Arcane agent:** In [Swarm → Cluster](/docs/remote/swarm-cluster), initialize a Swarm or join one as a manager, including through Easy Join. If you have `environments:pair` on the target in addition to the Swarm permissions, Arcane records the manager's Docker node ID without another enrollment.

Keep the manager agent separate from the worker service. A shared enrollment token alone can't establish manager trust.

### Create the enrollment secret

1. In **Agents → Enrollment Tokens**, click **Create Enrollment Token**. Leave **Unlimited** on so future workers can enroll. Copy the token.
2. Open **Swarm → Secrets** and click **Create Secret**. Select the manager for the target Swarm, name the secret `arcane-enrollment`, paste the token as its value, and click **Create Secret**.
3. If a worker already has an agent, open **Swarm → Nodes** and click **Add Label** on that worker. Set the key to `arcane.agent` and the value to `skip`. The service below skips those workers and all managers.

### Create the stack in Arcane

1. Open **Swarm → Stacks** and click **Create Stack**. Select the same Swarm manager and name the stack `arcane-agents`.
2. Paste the following into the Compose editor. The `external` secret refers to the one you just created, so the token stays out of the saved stack source.
3. Make sure workers can reach the Arcane Manager URL in the token. If the token has no URL, add `ARCANE_MANAGER_API_URL: https://arcane.example.com` under `environment` with your Manager's address.
4. Click **Create Stack**. Arcane deploys the `agent` service in global mode. You don't need to create a separate service or set a replica count.

```yaml
services:
  agent:
    image: ghcr.io/getarcaneapp/agent:latest
    environment:
      ARCANE_AGENT: "true"
      ARCANE_AGENT_TOKEN_FILE: /run/secrets/arcane-enrollment
    secrets:
      - arcane-enrollment
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - agent-data:/app/data
    deploy:
      mode: global
      placement:
        constraints:
          - node.role == worker
          - node.platform.os == linux
          - node.labels.arcane.agent != skip

volumes:
  agent-data:
    driver: local

secrets:
  arcane-enrollment:
    external: true
```

> [!IMPORTANT]
> Keep `/app/data` on a separate persistent volume on each node. The local volume driver above does this even though the volume name is the same. Don't share one data directory across tasks: it contains the node's identity and credentials.

### Verify the deployment

Open **Swarm → Services**, select `arcane-agents_agent`, and check its tasks. You should see one running task per eligible Linux worker. In **Swarm → Nodes**, check that each worker shows **connected**. When another worker joins, Swarm starts its task automatically.

If a task is running but the worker isn't connected, check the manager's pairing and connection. Workers retry while Docker reports no managers or Arcane can't reach a paired manager, without consuming token uses.

### What happens when nodes change

- **Restart or drain:** A drained worker stays registered but goes offline. When Swarm starts the task again on the same node, it reuses its credentials and agent ID.
- **Remove a worker:** At the next successful health check of the local or paired manager, Arcane checks the full Swarm node list. If the original manager is still present and the offline worker is gone, Arcane disables and hides the worker's agent. Its configuration and Git syncs are retained. A lost connection alone doesn't trigger cleanup.
- **Rejoin after removal:** Docker assigns a new node ID. The global service enrolls a new agent for that ID.

Automatic cleanup only applies to workers that Arcane tracked when they enrolled through the service. Older registrations, manually linked agents, and agents you detach or rebind aren't automatically retired.

## Agent dialog

| Coverage                 | Meaning                                                          |
| ------------------------ | ---------------------------------------------------------------- |
| **Local manager**        | Covered by the Arcane Manager's own Docker socket.               |
| **Remote Agent**         | Covered by a Remote Agent that reported this node's ID.          |
| **Dedicated node Agent** | Covered by a hidden registration that exists only for this node. |

With Remote Agent coverage, the dialog links to the **Containers**, **Images**, **Volumes**, and **Networks** pages you're allowed to open. Filter them by the node's agent to see only that host.

### Change which agent covers a node

**Detach agent** removes the link between node and agent but keeps the agent and its connection. To point a node at a different agent, rebind it and confirm. Refreshing the page never moves an existing link on its own.

### Legacy dedicated registrations

Older dedicated node agents keep working, labelled **Legacy dedicated registration**. From the dialog, click **Generate Enrollment Token** to redeploy it, or **Remove registration** to delete its hidden agent and API key. Replacing it with a Remote Agent asks for confirmation, then removes the old registration.

## Agent statuses

| Status         | Meaning                                                                                                       |
| -------------- | ------------------------------------------------------------------------------------------------------------- |
| **none**       | No agent has been set up for this node.                                                                       |
| **pending**    | The agent is registered but hasn't connected yet.                                                             |
| **offline**    | The agent is registered but not connected right now.                                                          |
| **connected**  | The agent is connected and reported this node's ID.                                                           |
| **mismatched** | An agent connected, but it reported a different node than the one it was set up for.                          |
| **ambiguous**  | More than one Remote Agent reported this node's ID, so Arcane didn't pick one. Choose it in the Agent dialog. |

## Troubleshooting

- **pending** doesn't change: check that the command ran on the intended node and that the node can reach the Manager URL. A single-use token only works once, so generate a new one if it was already used.
- **mismatched** on a Remote Agent: detach it or rebind the correct agent.
- **mismatched** on a dedicated agent: generate a new enrollment token and redeploy on the intended node.
