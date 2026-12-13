---
title: "Variables & Secrets"
description: "Share variables and secrets across Compose projects and Swarm stacks, or pull secrets from an external provider."
---

Open **Deploy → Variables & Secrets**. Use **Variables** for settings like a domain or timezone, **Secrets** for sensitive values, and **Providers** to [connect a secrets manager](#external-secret-providers).

## Add a variable

1. Select **Add Variable** on the **Variables** tab or **Add Secret** on the **Secrets** tab.
2. Enter a **Key** and a **Value**. To add several at once, switch to **Paste .env** and paste `KEY=VALUE` lines.
3. Choose all agents or select specific ones, then save.

Reference it in a project like any Compose variable, for example `${DOMAIN}`.

Keys must be valid POSIX environment names: letters, digits, and underscores, not starting with a digit.

- Allowed: `DB_PASSWORD`, `_INTERNAL`
- Rejected: `db-password`, `2FAST`

## External secret providers

The manager fetches secrets and syncs them to the agents you select. Open **Providers → Add Provider** and choose a preset:

| Preset | What you need |
| --- | --- |
| Vault / OpenBao KV v2 | Server URL, KV mount, secret path, and a token or AppRole credentials. |
| 1Password Connect | Connect server URL, token, vault ID, and item ID. Field labels become keys. |
| Doppler | Service token. For a config-scoped token, leave **Project** and **Config** blank. |
| Infisical | Project ID, environment, and a Universal Auth client ID and secret. Use **Path** for the secret folder. |
| Generic HTTP JSON | Server URL and endpoint path returning a flat JSON object. A bearer token is optional. |
| Generic container command | A trusted image and shell command that prints JSON or `dotenv` to standard output on the manager. |

Use a URL reachable **from the manager**. For a self-hosted service, use its network hostname or private IP, not `localhost` or a loopback address.

### Example: Vault or OpenBao

Suppose the KV v2 mount `secret` contains a secret at `apps/postgres` with a `DB_PASSWORD` key.

1. Enter a provider name and choose **Vault / OpenBao KV v2**.
2. Enter the **URL** reachable from the Arcane manager and set **KV mount** to `secret`. Choose **Token** or **AppRole** and enter the corresponding credentials.
3. Set **Path** to `apps/postgres`, without the mount or `/data/`. Leave **Key Prefix** empty and select the agents that need the secret.
4. Select **Test**. Confirm `DB_PASSWORD` appears in the returned keys, then select **Add Provider**.
5. On the **Secrets** tab, copy the key reference. Use it in your Compose file like this:

```yaml
services:
  db:
    image: postgres:17
    environment:
      POSTGRES_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD is required}
```

The `:?` check stops deployment if the password is missing or empty. If you set a prefix such as `PROD_`, use `${PROD_DB_PASSWORD}` instead.

### Refresh secrets

Change the value in your secrets manager, then select **Refresh** from the provider's menu or trigger a [refresh webhook](/docs/reference/api#inbound-webhooks). **Test** previews key names without updating deployed services. **Refresh** fetches and syncs the values. Recreate affected containers to pick up the new environment.

For an existing PostgreSQL database, change the database password separately. `POSTGRES_PASSWORD` only sets it during initialization.

### Custom definitions

Choose **Custom definition** to adapt a preset or paste your own YAML. For example, if `GET /v1/apps/postgres` returns `{"data":{"DB_PASSWORD":"..."}}`, set **Path** to `apps/postgres` and use:

```yaml
version: 1
id: app-secrets
name: App secrets
kind: http
pathRequired: true
inputs:
  baseUrl:
    label: Server URL
    required: true
credentials:
  token:
    label: Bearer token
    required: true
fetch:
  method: GET
  path: "/v1/{{ .path }}"
  headers:
    Authorization: "Bearer {{ .credentials.token }}"
extract:
  - from: data
    object: true
```

Enter the token in the generated **Bearer token** field, never in the YAML or a plain input. Arcane encrypts saved credentials, but the definition and inputs are visible to users who can list providers.

Use `options` for dropdowns and `when` to show fields based on another input. For two-step authentication, `login` can capture a response value for `fetch` to use as `{{ .login.token }}`. Only `login` and fields support `when`, not `fetch`.

## Substitution or injection

By default, a variable is only used for `${VAR}` substitution in Compose files. Containers don't see it unless a service passes it on, for example `environment: - DOMAIN=${DOMAIN}`.

Turn on **Inject into all containers** to also add the variable to every container's environment in every project and Swarm stack. A service's own `environment` value for the same key wins. Injected variables show an **Injected** badge in the table.

> [!NOTE]
> Variables created before this option existed keep their old behavior: they are injected into all containers. Edit a variable and turn the option off to make it substitution-only.

From the CLI, pass `--inject` when creating or updating a variable, manual secret, or provider. See [CLI commands](/docs/reference/cli/commands#secrets).

## Agent scoping

Each variable or provider applies to **all agents** or to specific ones. An agent-specific value overrides an all-agent value of the same kind. Manual entries take precedence over provider keys. Use **Key Prefix** to keep keys from different providers distinct.

## Secrets

- **Provider secrets:** Arcane keeps fetched values in memory on the manager and selected agents. It stores key names, not fetched values, in the database and skips these values when writing `.env.global`.
- **Manual secrets:** Arcane encrypts values in the database but writes them in plaintext to `.env.global` on the destination host. Protect that directory. You can't read a saved value back in the editor; enter a replacement to change it.

> [!WARNING]
> Anyone who can inspect a container's environment may see the secrets passed to it. Leave **Inject into all containers** off and reference secrets only in the services that need them.

## What Compose can see

On first sync, Arcane imports the remote environment's existing `.env.global` variables before managing the file.

Compose resolves `${VAR}` in this order. Later values win:

1. Arcane's own process environment, but only `TZ`, `LANG`, `LANGUAGE`, and `LC_ALL`.
2. External provider keys.
3. Manual variables and secrets from `.env.global`.
4. The project's own `.env`, unless `COMPOSE_DISABLE_ENV_FILE` disables it.
5. Files listed in `COMPOSE_ENV_FILES`, in order.

> [!WARNING]
> Projects don't inherit any other variables from the Arcane container, including through `environment: - VAR`. This keeps container-specific values and Arcane secrets out of projects. If `${VAR}` resolves empty, define it here or in the project's `.env`.

## Troubleshooting

- **Key missing:** Check that the provider is enabled, includes the target agent, and fetched the expected key. **Test** reports skipped keys. Check the prefix and key naming rules above.
- **Old value:** Check **Last fetched** and any provider error, then refresh and recreate the service. Check for a manual or project-level override.
- **Agent restarted:** Provider values need to sync again from the manager. Check `arcane-cli variables sync --status` or run `arcane-cli variables sync` to resend them.

## Related

- [CLI commands](/docs/reference/cli/commands#secrets): manage secrets and providers from the terminal.
- [Provider permissions](/docs/access/roles#special-cases): grant access to providers separately from manual variables.

- [Projects](/docs/docker/projects): Compose files and per-project `.env` files.
- [Templates](/docs/docker/templates): start projects from ready-made Compose files.
