---
title: "CLI Backups"
description: "Create, schedule, and restore system, project, and volume backups with arcane-cli."
---

[Backups](/docs/docker/backups) explains what each type contains. Backups run in the background. List the backups of every agent:

```bash
arcane-cli admin backups history
arcane-cli admin backups history --type volume --search failed
```

The other commands accept the short IDs from this list. To see why a backup failed, use `get`, such as `arcane-cli volumes backups get <backup-id>`.

## Set up the recovery key

Backups are encrypted with a recovery key. Create one, save it on the server, and keep a copy outside Arcane:

```bash
arcane-cli admin backups recovery generate --save
```

Check that the key opens every stored backup:

```bash
arcane-cli admin backups recovery verify
arcane-cli admin backups recovery verify --recovery-key-file ./recovery.key
```

## Add remote storage

Use `arcane-cli admin backups destinations create` to add storage. Arcane tests the connection before saving it. The CLI prompts for the password or secret, or reads it from stdin.

### SFTP

Use the SFTP username for `--access-key-id`. Omit `--ssh-key` to use a password. Supply the server's public key with `--host-key` or trust the key returned on the first connection.

```bash
arcane-cli admin backups destinations create --name nas --type sftp --endpoint nas.lan:2222 \
  --access-key-id backup --prefix /backups/arcane --ssh-key ~/.ssh/id_ed25519
```

### Google Drive

[Create a Google OAuth client](/docs/docker/backups#google-drive) first. Enter the client secret when prompted, then open the URL printed by the CLI and enter the code to authorize access.

```bash
arcane-cli admin backups destinations create --name drive --type google_drive \
  --access-key-id "$GOOGLE_CLIENT_ID" --prefix "Arcane Backups"
```

### S3

S3 is the default storage type.

```bash
arcane-cli admin backups destinations create --name offsite --bucket arcane --region eu-west-1 --access-key-id "$ACCESS_KEY_ID"
arcane-cli admin backups destinations test offsite
```

For S3-compatible storage, add its address:

```bash
arcane-cli admin backups destinations create --name minio --endpoint minio.example.com:9000 --force-path-style \
  --bucket arcane --access-key-id "$ACCESS_KEY_ID" < secret.txt
```

### Choose where backups go

Backups go to local storage by default. The `--s3-destination` flag accepts the name or ID of **any** remote destination. Replace `offsite` with `nas` or `drive` to use the examples above.

| Command               | Remote only                                    | Local and remote                       |
| --------------------- | ------------------------------------------ | ---------------------------------- |
| Create a backup now   | `--s3-destination offsite`                 | `--s3-destination offsite --local` |
| Create a schedule     | `--s3-destination offsite --local=false`   | `--s3-destination offsite`         |

## System backups

A system backup holds Arcane's own data from the server and its agents.

```bash
arcane-cli admin backups create
arcane-cli admin backups list
arcane-cli admin backups policies create --schedule "0 3 * * *" --retention 14
arcane-cli admin backups upload <backup-id> --s3-destination offsite
```

> [!CAUTION]
> `arcane-cli admin backups restore <backup-id>` replaces the whole Arcane database and configuration, then restarts Arcane. Changes made since the backup are lost.

If the server lost its data, find the backups that are still in storage:

```bash
arcane-cli admin backups discover --s3-destination offsite
arcane-cli admin backups discover --local
```

## Project backups

A project backup holds the project's files and volume data. Arcane stops the project while it runs, unless you pass `--stop-containers=false`.

```bash
arcane-cli projects backups create shop
arcane-cli projects backups list shop
arcane-cli projects backups restore shop <backup-id>
```

Restore a backup as a new project:

```bash
arcane-cli projects backups clone shop <backup-id> --name shop-test --start
```

Schedule backups of one project, or of all projects on every agent:

```bash
arcane-cli projects backups policies create shop --schedule "0 3 * * *"
arcane-cli admin backups projects policies create --schedule "0 3 * * *"
```

## Volume backups

```bash
arcane-cli volumes backups create app-data
arcane-cli volumes backups list app-data
arcane-cli volumes backups browse <backup-id>
arcane-cli volumes backups download <backup-id> app-data.tar.gz
```

Restore the whole volume, or only one file or folder:

```bash
arcane-cli volumes backups restore app-data <backup-id>
arcane-cli volumes backups restore app-data <backup-id> --path conf/nginx.conf
```

A full restore replaces everything in the volume. Arcane stops the containers that use it and takes a safety backup first.

Schedule backups of one volume, or of every volume with a name:

```bash
arcane-cli volumes backups policy create app-data --schedule "0 3 * * *"
arcane-cli admin backups volumes policies create --schedule "0 3 * * *"
```
