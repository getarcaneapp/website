---
title: "CLI Scripting"
description: "Use arcane-cli in scripts: JSON output, prompts, exit codes, pipes, and secrets."
---

## Read JSON

Every command accepts `--json`, so you can pair it with `jq`:

```bash
arcane-cli containers list --all --json | jq -r '.data[].names[0]'
```

- **Output:** stdout holds one JSON document. Status and progress go to stderr.
- **Lists:** `data` holds the items and `pagination` the totals. `--all` returns every item, and can't be combined with `--limit` or `--start`.
- **IDs:** text tables shorten them. JSON has the full IDs.
- **Live commands:** logs, `stats`, and `watch` print one JSON object per line.
- **Several agents:** some commands wrap each agent's result. See [Work across agents](/docs/reference/cli/config#work-across-agents).

> [!TIP]
> Don't parse the text tables. Their columns and labels can change between releases.

## Skip prompts

Commands that delete or replace something ask first. Add `--yes` in scripts:

```bash
arcane-cli images prune --yes
```

> [!IMPORTANT]
> Without a terminal, or with `--json`, a prompt fails with `confirmation required: re-run with --yes` instead of waiting. Piping `y` into the command doesn't answer it.

Prefer `--yes` over `--force`. On some commands `--force` does more than skip the question. For example, `volumes delete --force` also deletes a volume that's in use.

## Check exit codes

Commands exit with `0` on success and another code on failure. A mistyped subcommand also fails.

`containers exec` passes on the exit code of the command it runs:

| Code   | Meaning                                       |
| ------ | --------------------------------------------- |
| `126`  | The command can't be executed.                |
| `127`  | The command or shell doesn't exist.           |
| `130`  | Interrupted while running without a terminal. |
| `1`    | The command returned it, or the connection was lost. |
| Others | Returned by the command.                      |

These fail when something is wrong, so you can use them as checks:

```bash
arcane-cli config test
arcane-cli doctor
arcane-cli agents test production
arcane-cli activities watch <activity-id>
```

## Pipe files

Use `-` in place of a file name for stdin or stdout:

```bash
arcane-cli projects export shop - | tar -tz
arcane-cli images export nginx:alpine - | gzip > nginx.tar.gz
arcane-cli containers logs web --download - | grep error
cat compose.yaml | arcane-cli projects create --name shop --file -
```

Without a file name, a download is saved under a default name and never replaces an existing file. Name the file to replace it.

## Keep secrets out of the command line

Other users can see a command's arguments in the process list. Use a file or stdin instead:

```bash
arcane-cli config set api-key - < key.txt
arcane-cli registries update ghcr.io --token - < token.txt
arcane-cli secrets create --key DB_PASSWORD --value-file ./password.txt
arcane-cli auth login --username alex --password-file ./password.txt
```

In a terminal, leave the value out to type it at a hidden prompt.

## Sign in from CI

Use an [API key](/docs/reference/cli/config#with-an-api-key), or [Federated Credentials](/docs/access/federated-credentials) to avoid storing one. `ARCANE_TOKEN` overrides the API key and session on your computer.

## Update older scripts

These changed after v3.5.0:

| Command                                                   | Change                                                                             |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `doctor`, `config test`, `agents test`, `gitops import`   | Fail when the check or import fails. Before, they exited with `0`.                 |
| `update` commands                                         | Fail when you pass nothing to change.                                              |
| Downloads without a file name                             | Fail when the default file exists.                                                 |
| `settings` with `--scope manager` or `authentication`     | `--json` prints one object, not one per agent.                                     |
| `containers create --cmd` and `--entrypoint`              | Split words like a shell, so `--cmd "sleep 1d"` works.                             |

Arcane 3.0 removed these flags:

| Command                                                                                                                                                                                        | Old flag     | New flag              |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------- |
| `containers create`                                                                                                                                                                            | `--env`      | `--env-var`, `-e`     |
| `admin notifications settings set`                                                                                                                                                             | `--config`   | `--provider-config`   |
| `templates download`                                                                                                                                                                           | `--output`   | `--output-file`, `-o` |
| `agents create`, `agents update`, `registries create`, `registries update`, `templates registries update`, `admin federated create`, `admin federated update`, `admin backups policies update` | `--disabled` | `--enabled=false`     |
