---
title: "Git Sync"
description: "Deploy projects from a Git repository, commit project changes back to one, or sync both ways."
---

Git Sync connects a project to a Git repository, in one of three directions:

- **Pull** deploys from Git. You edit in Git; Arcane copies the files in and can redeploy.
- **Push** backs up to Git. You edit in Arcane; Arcane commits the files.
- **Pull and push** syncs both ways. You edit in either place; Arcane pulls repository changes and commits yours.

A project has one sync. To change direction, disconnect it and create a new one. Syncs from every agent are on the **Git Syncs** page, with an **Agent** column and filter.

## Connect a repository

1. Go to **Git Syncs → Git Repositories** and click **Add Repository**.
2. Enter the repository URL and a name.
3. Optional: set **Git Provider** to **GitHub**, **GitLab**, **Gitea / Forgejo**, or **Bitbucket**. It sets the link format for files and commits. The default, **Detect from URL**, guesses it from the repository URL.
4. Choose an **Authentication Type**:
   - **None** for a public repository that doesn't need credentials.
   - **Saved credential** to use a [shared login](#reuse-git-credentials). Choose it by name and host.
   - **HTTP (Username/Token)** or **SSH Key** to store the login on this repository only.
5. For SSH, choose a **Host Key Verification** mode:
   - **Accept New** (default): accept the server's key on first connect and save it.
   - **Strict**: only connect if the server key is already known.
   - **Skip Verification**: no check. Insecure and unavailable for saved SSH credentials.
6. Save. **Push** and **Pull and push** need write access to the branch.

> [!NOTE]
> In the official images, Arcane keeps its own `known_hosts` at `/app/data/.ssh/known_hosts`. Set `SSH_KNOWN_HOSTS` to use another path.

### Reuse Git credentials

1. Open **Git Syncs → Git Repositories → Credentials** and click **Add credential**.
2. Enter a name and the **Allowed Git host**, such as `git.example.com` or `git.example.com:2222`. Don't include a scheme or repository path.
3. Choose **HTTPS** and enter a username and token or password, or choose **SSH** and paste the private key and its passphrase, if any. Save the credential.
4. On **Repositories**, add or edit each repository and select the saved credential under **Authentication Type**. The protocol, host, and port must match. Arcane doesn't choose a credential automatically.

To rotate a token or key, edit the credential once. All linked repositories use the replacement. The **Credentials** table shows how many repositories use each login and when it last changed. To change the host or protocol, create a new credential and relink the repositories. You can delete the old one once its count reaches zero.

Existing repositories keep their own login until you select a saved credential. Selecting one replaces the repository's stored login. The [commit identity](#set-the-commit-identity) stays with the repository.

## Pull from Git

### Create a Git-synced project

1. On **Projects**, open the dropdown next to **Create Project** and choose **From Git Repo**. Or click **Add Sync** on **Git Syncs** and pick the **Agent**.
2. Choose **Pull** and enter a **Sync Name**, which becomes the project name.
3. Leave **Target Type** as **Project** (**Stack** deploys to a Swarm stack).
4. Leave **Project** as **Create a new project**, or pick an existing project to link.
5. Pick the **Git Repository** and **Branch**, then set the **Compose File Path** relative to the repository root, or click the folder icon to browse.
6. Optional: set a [**Compose Override File** and **Environment Variables**](#override-file-and-variables).
7. Optional: turn on [**Sync Files**](#sync-the-whole-folder), **Auto Sync** with a **Sync Interval** in minutes, **Pull Image After Sync**, or choose a **Redeploy Policy**.
8. Click **Add Sync**.

> [!WARNING]
> Linking an existing project replaces its files with the repository's on the first pull. Arcane keeps local `.env` values; save any other local changes first.

> [!IMPORTANT]
> **Redeploy Policy** controls what happens after a sync changes files:
>
> - **When running** (default): redeploys only if the project is already running.
> - **Always**: redeploys and recreates containers with freshly pulled images, starting stopped projects too.
> - **Never (files only)**: updates files without redeploying. **Pull Image After Sync** still pulls images if enabled.
>
> **Pull Image After Sync** pulls each service's image even while the project is stopped (disabled when **Redeploy Policy** is **Always**).

### Sync the whole folder

By default, only the Compose file is copied. **Sync Files** copies its whole folder, including files for `include`, `extends`, and relative paths. The copied files are read-only in the workspace.

New syncs take their copy limits from **Settings → Storage & Limits → Git Sync File Limits**: **Max Synced Files** (default 500), **Max Total Size (MB)** (default 50), and **Max Binary Size (MB)** (default 10). Use 0 to remove a cap. A limit set by environment variable overrides every sync's own value.

[Pre-deploy hooks](/docs/docker/gitops-hooks), which run a script before each deploy, need **Sync Files** on.

### Override file and variables

**Compose Override File** sets the override Arcane merges over the Compose file:

- Leave it empty to use `compose.override.yml` or `compose.override.yaml` next to the Compose file.
- Or enter a `.yml` or `.yaml` path relative to the repository root, or click the folder icon to browse. It can't be the Compose file itself.
- With **Sync Files** on, a **Project** target only uses `compose.override.yaml` beside the Compose file. Rename the file, or list it in `COMPOSE_FILE`.
- If the project's Compose file has a custom name, a sync that brings an override fails. Rename the Compose file to `compose.yaml`.

**Environment Variables** takes `KEY=VALUE` lines. Arcane merges them over the repository's `.env` on every sync, so they replace repository values. **Load .env file** appends a file's contents to the field. Clearing the field removes those values on the next sync.

In the API, these are `composeOverridePath` and `envContent`. JSON import doesn't accept them.

### Edit a Git-synced project

The Compose file is read-only for **Pull** projects.

1. Click **Open Project in Git** or **Edit File in Git**.
2. Edit and commit on the Git host.
3. In Arcane, click **Sync from Git**.

`.env` stays editable in Arcane. On sync, Arcane merges the repository's `.env.git` with your `project.env` edits into `.env`: your values win, replacing keys in place while keeping order and inline comments, and new keys are appended. To pass those values to services, add `env_file: .env` to the Compose file.

### Import multiple syncs from JSON

1. On **Git Syncs**, click **Import .JSON**.
2. Pick the **Agent**.
3. Paste or upload a JSON array of **Pull** syncs. Fields are under [Reference](#reference).

```json
[
  {
    "syncName": "project-name",
    "gitRepo": "my-git-repo",
    "branch": "main",
    "dockerComposePath": "compose/myproject/compose.yaml",
    "autoSync": true,
    "syncInterval": 5,
    "syncDirectory": true
  }
]
```

## Push to Git

Pushing doesn't deploy or restart the project; its files stay editable in Arcane.

### Set the commit identity

Before the first push, edit the repository under **Git Syncs → Git Repositories**:

- **Commit identity**: **Author name** and **Author email**. Blank means `Arcane` <`arcane@localhost`>.
- **GPG signing key**: paste an armored OpenPGP private key (and its **Signing key passphrase**, if any) to sign commits; otherwise they're unsigned. It's separate from the SSH connection key. **Clear stored signing key** removes it.

### Set up a push sync

1. On the project's **Git Backup** tab, click **Back up to Git**. Or click **Add Sync** on **Git Syncs**, choose **Push**, and select the **Project**.
2. Pick the repository and branch.
3. Set **Destination folder** to a path inside the repository without a leading `/`. By default, Arcane suggests `<agent>/<project>` so multiple agents can share one repo cleanly.
4. Optional: set **Commit message** to customize the subject line Arcane pushes (up to 200 characters). Use `{project}` and `{user}` placeholders, or leave it blank for Arcane's default (`Back up <project> from Arcane`).
5. Under **Included files**, select extra files or directories. Leave **Include environment file** off unless you want to commit `.env`.
6. Choose when to push: **Back up on save** (default on) pushes after you save in Arcane; **Automatic backup** checks on a schedule. Turn both off for manual only.
7. Click **Save and back up** to run the first push.

Use a separate folder per project. Arcane rejects folders that overlap another push sync on the same branch. To move a folder, disconnect and recreate the sync.

### Choose what to commit

- Push always includes the Compose file and detected overrides.
- **Included files** adds other workspace files or directories, binary or text.
- **Include environment file** adds `.env`.
- Select other environment files one by one. Selecting their parent directory doesn't include them.

> [!WARNING]
> Environment files often contain passwords and tokens. Leave them out unless you want them in Git history. Turning off **Include environment file** or removing a file later doesn't remove earlier copies from history.

Push backs up project configuration only; use [backups](/docs/docker/backups) for data in Docker volumes.

### Check a push

The project's **Git Backup** tab shows pending changes, the last push, and any errors. Click **Back up now** to push immediately, or open the history to see earlier commits. Arcane only commits when selected files differ, and any files you delete or deselect (including `.env`) are removed on the next push while leaving other repository files alone.

### Resolve repository changes

Arcane pauses the sync as **Needs attention** when someone changes files Arcane pushed, or when the first push would overwrite existing files.

1. Open the conflict details.
2. Pick one:
   - **Use Arcane files** overwrites them in a new commit. History is kept.
   - To keep the repository's version, copy the changes into the project first. Or disconnect and choose another folder.

Push never pulls changes into the project; use [Pull and push](#pull-and-push) for that. Disconnecting a push sync stops future pushes and keeps the local files and repository history.

## Pull and push

One sync pulls repository changes into the project and commits changes made in Arcane. The project's files stay editable in Arcane. It needs `gitops:bidirectional` and a repository with write access to the branch.

### Set up a two-way sync

1. On the project's **Git Backup** tab, click **Add Git Sync**. Or click **Add Sync** on **Git Syncs**.
2. Choose **Pull and push** and select the **Project**. Projects that already have a sync aren't listed.
3. Pick the repository and branch, and set the [commit identity](#set-the-commit-identity) on the repository.
4. Set **Destination folder** to the project's folder inside the repository (defaults to `<agent>/<project>`).
5. Optional: set **Commit message** using `{project}` and `{user}` placeholders, or leave blank for Arcane's default.
6. Under **Included files**, select extra files or directories. The Compose file is always included.
7. Optional: turn on **Sync Files** to also pull new repository files inside the included folders.
8. Choose when to sync: **Commit on save** (default on) commits after you save in Arcane; **Auto Sync** checks the repository on a schedule.
9. Optional: set **Environment Variables**, **Pull Image After Sync**, or **Redeploy Policy**. They work as in [Pull](#pull-from-git).
10. Save the sync.

A two-way sync has a few differences from the other directions: it always targets a project (never a Swarm stack), has no **Compose Override File** field or **Max Binary Size** limit, and never syncs environment files (Arcane's own `.env` is neither pushed nor pulled). The project name is also controlled by the sync and can't be changed on the project page. Image tag updates made in Arcane are allowed and pushed back to Git.

### Run a sync

On the project's **Git Sync** tab, click **Sync Now**. Save or discard unsaved edits first.

Each run does three things in order:

1. Compares every file with the last synced version, in Arcane and in the repository.
2. Pulls files changed only in the repository, and deploys as a **Pull** sync would.
3. Commits files changed only in Arcane.

A file deleted on one side is deleted on the other. The tab shows the sync status, the files in the last sync, and recent syncs.

### Resolve conflicts

A file changed on both sides is a conflict. Arcane pauses the sync as **Needs attention** and changes nothing on either side.

1. Open **Resolve Conflicts** to see the conflicting files.
2. Pick one:
   - **Use Arcane files** keeps Arcane's version of the conflicting files.
   - **Use repository files** takes the repository's version of the conflicting files.

Either choice applies only to the conflicting files. All other changes still sync both ways. Arcane never force-pushes; the losing version stays in Git history when it was committed.

Disconnecting a two-way sync stops pulling and pushing. The project, its files, and the repository history are kept.

## Trigger syncs from Git

For a repository that contains several projects, create one [inbound webhook](/docs/reference/api#project-and-gitops-targets) in **System → Webhooks**. Choose the agent, **GitOps → Sync**, and **Repository**. Select the repository and turn on **Only sync when managed files change**.

For example, if a push changes `media/jellyfin/compose.yaml` but not `media/sonarr/compose.yaml`, Arcane can skip Sonarr. With **Sync Files** on, changes anywhere in the synced folder count. If Arcane can't compare revisions, it runs the normal sync.

## Check for drift

The **Drift** column on **Git Syncs** answers a different question from sync status: does the project still match what Arcane last synced and deployed? A new commit upstream isn't local drift. Scheduled checks run even when the branch hasn't changed.

Click the badge to see the last check time and affected files or services. **Check drift** inspects the project on its agent without changing files or containers.

| Drift | What it means |
| --- | --- |
| **In sync** | The checks that apply to this project found no differences. |
| **Configuration drift** | A managed file changed, went missing, or reappeared after removal. |
| **Runtime drift** | Services, images, replica counts, or container states differ from the last deployment. |
| **Both** | Arcane found file and runtime differences. |
| **Unknown** | Arcane doesn't yet have a reliable comparison, for example before the first deployment. |

A files-only sync updates the file comparison without replacing the last deployment. **Never (files only)** skips runtime checks. For **Pull** syncs, local environment overrides and files outside the managed set don't count. **Push** backups don't have a drift check.

Review the differences before taking action. **Sync Now** runs the configured sync direction and redeploy policy. **Redeploy** uses the files already on the agent. Drift alone never triggers either action. You can also [export the results with the CLI](/docs/reference/cli/gitops#git-syncs) or [monitor counts with OpenTelemetry](/docs/settings/opentelemetry#what-arcane-sends).

## Reference

### JSON import fields

| Field                                                                                                         | Required | Description                                                                              |
| ------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `syncName`                                                                                                    | Yes      | Sync name. Also the project name unless `projectName` is set.                            |
| `gitRepo`                                                                                                     | Yes      | Name of a repository already added under **Git Repositories**.                           |
| `branch`                                                                                                      | Yes      | Branch to sync from.                                                                     |
| `dockerComposePath`                                                                                           | Yes      | Compose file path relative to the repository root.                                       |
| `autoSync`                                                                                                    | Yes      | Check for changes on a schedule.                                                         |
| `syncInterval`                                                                                                | Yes      | Minutes between automatic syncs.                                                         |
| `syncDirectory`                                                                                               | No       | Same as **Sync Files**: copy the Compose file's whole folder.                            |
| `projectName`                                                                                                 | No       | Project name, if different from `syncName`.                                              |
| `pullImageAfterSync`                                                                                          | No       | Same as **Pull Image After Sync**.                                                       |
| `redeployPolicy`                                                                                              | No       | `running` (default), `always`, or `never`. Same as **Redeploy Policy**.                  |
| `redeployAfterSync`                                                                                           | No       | Shorthand for `redeployPolicy: "always"` when `redeployPolicy` is omitted.               |
| `maxSyncFiles`                                                                                                | No       | Maximum number of files copied per sync.                                                 |
| `maxSyncTotalSize`                                                                                            | No       | Maximum combined size of synced files, in bytes.                                         |
| `maxSyncBinarySize`                                                                                           | No       | Maximum size of a single binary file, in bytes.                                          |
| `preDeployScriptPath`                                                                                         | No       | Path to a pre-deploy script. Requires `syncDirectory: true`.                             |
| `preDeployRunnerImage`, `preDeployEnv`, `preDeployExtraMounts`, `preDeployTimeoutSec`, `preDeployNetworkMode` | No       | Other [pre-deploy hook](/docs/docker/gitops-hooks) settings. Require `gitops:lifecycle`. |
