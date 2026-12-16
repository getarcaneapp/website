---
title: "API Reference"
description: "Use the Arcane REST API, API keys, and inbound webhooks."
---

Every Arcane instance includes its own interactive API documentation.

## Accessing the API Documentation

In Arcane, go to **System → API Keys** and click the **API Reference** link at the top of the page.

It lives at `/api/docs`. The raw OpenAPI 3.1 document is at `/api/openapi.json`. Point any OpenAPI-aware tool (a client generator, Postman, Insomnia) at that URL.

### Exporting the specification

The Arcane binary can write the specification without a running server:

```bash
arcane openapi -o openapi.yaml
```

| Flag                | Effect                                             |
| ------------------- | -------------------------------------------------- |
| `--format`, `-f`    | `yaml` (default) or `json`.                        |
| `--output`, `-o`    | Write to a file instead of stdout.                 |
| `--downgrade`, `-d` | Emit OpenAPI 3.0.3 for tools that can't parse 3.1. |

## Generating an API Key

1. Go to **System → API Keys → Create API Key**.
2. Enter a **Name** and, optionally, a **Description**.
3. Pick an **Expires** date, or leave it blank for no expiration.
4. Under **Permissions**, pick what the key can do. See [Scope API keys](/docs/access/roles#scope-api-keys).
5. Click **Create API Key**.
6. Copy the key from the dialog. It isn't shown again.

## Static Admin API Key

To manage Arcane declaratively, set a fixed admin API key at startup with `ARCANE_ADMIN_STATIC_API_KEY`. Arcane reconciles it for the built-in admin user: it creates the key if missing, rotates it when the value changes, and removes it when the setting is removed.

Static keys are protected in the UI so they can't be edited or deleted by accident. They work like normal keys in the `X-Api-Key` header.

## Using the API

Send your key in the `X-Api-Key` header on every request. Replace `arcane.example.com` and `your-api-key-here` with your own values:

```bash
curl -X GET "https://arcane.example.com/api/agents/0/projects" \
  -H "X-Api-Key: your-api-key-here"
```

Environment (agent) API keys are strictly bound to their own agent and return `403 Forbidden` if used against a different agent.

> [!TIP]
> You can also use the official [arcane-cli](/docs/reference/cli/install) client.

## Streaming operations

Project deploy, redeploy, pull, and build, plus image pull and build, stream newline-delimited JSON objects instead of one response body. Each line is one of:

| Line                    | Meaning                                            |
| ----------------------- | -------------------------------------------------- |
| `{"activityId": "..."}` | Sent first. The activity you can follow in the UI. |
| `{"log": "..."}`        | A line of raw Docker output.                       |
| `{"done": true}`        | The operation finished successfully.               |
| `{"error": "..."}`      | The operation failed.                              |

Treat `{"done": true}` as completion; don't wait for the connection to close. Behind a reverse proxy the socket may stay open well past the end of the work.

## Chunked uploads

Image import, volume backup upload, and build workspace upload take files through resumable upload sessions:

1. `POST /api/agents/{id}/uploads/{kind}` with the filename and size to create a session (`kind` is `image`, `volume-backup`, or `build-workspace`). The response includes the `uploadId` and chunk size.
2. `PUT /api/agents/{id}/uploads/{kind}/{uploadId}/chunks/{index}` with each chunk as `application/octet-stream`. Re-sending chunks is safe; `GET` on the session lists received chunks so you can resume.
3. Call the consuming endpoint with `{"uploadId": "..."}`, for example `POST /api/agents/{id}/images/upload`.

Chunks default to 10 MB (configurable per session from 1 to 50 MB), so requests stay under common reverse-proxy body-size limits. You don't need to raise `client_max_body_size` (or equivalent) to import a large image tar. Sessions idle for 24 hours are discarded.

Sending `multipart/form-data` directly to the consuming endpoints still works but is deprecated. The web UI and `arcane-cli` use chunked sessions.

## External secret providers

[Providers](/docs/docker/variables#external-secret-providers) are managed on the manager under `/api/variables/providers`, even when scoped to specific agents. Use the provider ID returned by `GET /api/variables/providers`.

| Method | Path relative to `/api/variables/providers` | Purpose |
| --- | --- | --- |
| `GET` | `/presets` | List presets and their YAML definitions. |
| `POST` | `/validate` | Validate custom YAML without fetching secrets. |
| `POST` | `/test` | Test a configuration or saved provider and return key names, not values. |
| `POST` | Base path | Create a provider. |
| `GET`, `PATCH`, `DELETE` | `/{id}` | Read, update, or remove a provider. |
| `POST` | `/{id}/refresh` | Fetch current values and sync them to the selected agents. |

## Inbound Webhooks

Use a webhook when an external system, such as GitHub Actions or another CI job, needs to trigger Arcane without a logged-in session. A webhook can run an action on a container, one or more projects or Git syncs, the agent-wide updater, or a secret provider.

Trigger it with a POST to its tokenized public endpoint:

```bash
curl -X POST "https://arcane.example.com/api/webhooks/trigger/arc_wh_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
```

A valid trigger returns `202 Accepted` and `{"success": true, "data": {"status": "accepted"}}` right away, so CI jobs don't wait on an open connection. The response confirms that Arcane accepted the request, not that deployment succeeded. For projects and Git syncs, open the run in the [Activity Center](/docs/docker/activity) to see which targets succeeded, failed, or were skipped.

The token in the URL is the credential. It's shown once at creation, and Arcane only stores a hash. Disabled webhooks return `403`, and unknown or invalid tokens return `404`.

Create and manage webhooks in **System → Webhooks**. The list shows webhooks from every agent, and **Agent** sets where a new webhook runs.

For secret rotation, select the manager's local agent (`0`), choose **Provider** as the target type, select **Refresh**, and choose the provider. Creating or enabling this webhook requires the global `variables:providers:refresh` permission. A refresh does not redeploy services.

### Project and GitOps targets

Each webhook runs one action on one agent. Create it with `POST /api/agents/{id}/webhooks`. To change its selection or filters without replacing the trigger URL, use `PATCH /api/agents/{id}/webhooks/{webhookId}`.

| Selection | `targetMode` | Targets |
| --- | --- | --- |
| **Selected resources** | `selected` | Supply one or more IDs in `resourceIds`. Existing single-target URLs still work. |
| **All on this agent** | `all` | All projects or Git syncs on the agent at trigger time. |
| **Repository** | `repository` | Git syncs on the agent that use the specified `repositoryId`. GitOps only. |

For example, create a webhook for a monorepo with this request body:

```json
{
  "name": "Homelab main",
  "targetType": "gitops",
  "actionType": "sync",
  "targetMode": "repository",
  "repositoryId": "<repository-id>",
  "branch": "main",
  "changedFilesOnly": true,
  "skipDisabled": true
}
```

The three GitOps filters are optional:

- `branch` matches the branch configured on each sync. It doesn't inspect the incoming push. Configure the Git host to send only the push events you want.
- `changedFilesOnly` compares Git revisions for pull deployments. It checks the Compose file, override, and adjacent `.env`, or the synced folder with **Sync Files** enabled. If history is unavailable, Arcane runs the sync normally. No provider-specific payload is required.
- `skipDisabled` skips syncs with **Auto Sync** off or a disabled repository.

Use **Selected resources** for resource-scoped access. **All on this agent** and **Repository** require permission for the action across the agent. Arcane rechecks permissions for each target when the webhook runs. One failed target doesn't stop the others.

## Git Sync API

Use `GET /api/gitops/credentials` to list [saved credentials](/docs/docker/git-sync#reuse-git-credentials) without their secrets. Create one with `POST` on the same path. Use `PATCH` or `DELETE` on `/api/gitops/credentials/{id}` to rotate or remove it. Set `credentialId` when creating or updating a repository under `/api/gitops/repositories` instead of sending inline credentials.

`GET /api/agents/{id}/gitops/syncs/{syncId}/status` returns the last [drift check](/docs/docker/git-sync#check-for-drift) in `data.drift`. Append `?checkDrift=true` to check again. When available, `drift` includes `checkedAt`, `configuration` and `runtime` lists, and a `status` of `in_sync`, `configuration`, `runtime`, `both`, or `unknown`.
