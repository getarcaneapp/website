---
title: "Scheduled Image Patching"
description: "Build patched Docker images on a schedule, keep them up to date, and choose when to restart workloads."
---

Start with **Patch only** if you want to inspect the results without restarting anything. If you want to decide which services move to each new patch, choose **Require approval**.

## Schedule the job

1. Pick the agent in **Settings → Automations**. Make sure [vulnerability scanning](/docs/security/vulnerability-scans#find-and-fix-vulnerabilities) is on and Docker uses the [containerd image store](/docs/security/vulnerability-scans#4-patch-the-image).
2. Under **Security**, turn on **Scheduled Image Patching**. Click the pencil next to **Schedule** to change the time. The default `0 3 * * *` runs daily at 03:00 in the timezone shown. Schedule scans early enough to finish before patching starts.
3. Optional: turn on [Refresh upstream images](#follow-the-original-image) to check for new builds of previously patched images.
4. Choose what happens **After verification** and save your changes.

| Choice | What happens |
| --- | --- |
| **Patch only** (default) | Arcane keeps the patched image on the agent. Running workloads stay as they are. |
| **Require approval** | Arcane lists eligible workloads in **Security → Deployments** and waits for your decision. |
| **Deploy automatically** | Arcane recreates eligible workloads with the verified image on the scheduled run. |

The job uses saved scan reports for local images with fixable OS package vulnerabilities. It skips patch outputs and images already patched since their latest scan. See **Security → Patches** for the image, patched tag, and verification result. A successful patch doesn't mean a container has restarted.

## Follow the original image

Suppose you patched `nginx:stable` and now run `nginx:stable-patched`. With **Refresh upstream images** on, Arcane checks `nginx:stable` in the registry, not the local `-patched` tag. If the publisher changes that tag, Arcane pulls the new build, scans it, and patches it again. It keeps the same output tag, including a custom one.

If the new build has no fixable OS packages, Arcane verifies it and points the patched tag at that build without rebuilding it. A workload still using the original tag switches to the patched tag on deployment, even when both tags have the same image ID. Subsequent runs leave it alone until the image changes.

Keep the patched tag on the agent. Arcane uses its patch records to match the original and patched images, not the tag suffix. It skips a recorded output if its tag is missing or points to a different image. For private images, save the [registry credentials](/docs/docker/images#private-registries) first.

## Limit what changes

**Image sources** controls which images Arcane refreshes and deploys. **Project deployment policies** control which Compose services can restart. Projects that share an image also share the patch build.

### Choose images

When refresh or deployment is on, click **Choose images**. Search for original tags, such as `nginx:stable`, or use **Add image references** to paste several, separated by commas or new lines. Use **Selected only** to check the list, then click **Apply** and save.

> [!IMPORTANT]
> An empty selection includes **all eligible images**. This list limits refresh and deployment, not the initial patching of other eligible scan reports.

### Set exceptions for Compose projects

For example, to deploy automatically in staging but review production first, set **After verification** to **Require approval**. Then:

1. Select a single agent and click **Edit policies**.
2. Search for your staging projects. Select individual projects or use **Select all matching** to include results across pages.
3. Choose **Automatic**, then click **Apply** and save. Other projects and standalone containers still need approval.

You can also set projects to **Require approval** or **Disabled**. Disabled prevents patch deployments to those projects. Filter by **Overrides** and choose **Reset to default** to make selected projects follow the agent setting again.

Arcane respects the [Auto Update container list and labels](/docs/docker/auto-updates#turn-on-auto-updates). It skips stopped containers, Swarm tasks, and workloads pinned to a digest or image ID. A Compose service and its replicas are one decision. If a running replica is excluded or the replicas run different images, Arcane skips that service.

## Review and deploy patches

1. Open **Security → Deployments**. Pending workloads appear first. Compare **Previous image** and **Target image**. When the tag hasn't changed, the image IDs distinguish the builds.
2. Search by workload, image, or agent, or filter by **Status**. Use a row's menu for one decision, or select several rows. **Select pending** selects all matching pending workloads you can deploy, across pages.
3. Check the selected count before confirming. **Approve and deploy** recreates the selected workloads. **Reject** skips this patch for those workloads. A newer patch can still be proposed.

For Compose services, Arcane uses the [existing updater](/docs/docker/auto-updates#how-compose-projects-are-updated) to save tag changes on disk and redeploy affected services. The same Compose file restrictions apply. Standalone containers are recreated with the patched image.

Compose may need to recreate a dependent service too, for example when it shares another service's network namespace. Approving one service doesn't approve a new image for its dependents. Arcane blocks the deployment if recreating a dependent would change its image without approval.

If you enable [Scan Images Before Updating](/docs/security/vulnerability-scans#block-vulnerable-updates), the current limits also apply when Arcane reuses a saved patch or you approve one. If the check fails, the workload stays on its current image. Check the agent's [run history](/docs/docker/activity#review-automation-runs) for scheduled failures.

### Failed deployments

If a deployment fails after container recreation has already started, Arcane marks the row **Failed** with the error message and **stops trying to auto-redeploy that same patch** on future scheduled runs.

From a **Failed** row's menu:

- Choose **Retry** to try deploying the patch again manually.
- Choose **Roll back** if the workload was left running on the patched image and a rollback tag was saved.

A newer patch build can still deploy automatically on a later run.

You need `vulnerabilities:list` and `image-updates:read` to see deployments, and `image-updates:apply` to approve, reject, retry, or roll back.

## Roll back a deployment

In **Security → Deployments**, open the menu on a **Deployed** row, choose **Roll back**, and confirm. Arcane recreates the workload using its previous image and skips the same patch on later runs. Before deploying a patch, Arcane saves the running image under a separate local rollback tag. A later pull can move the original tag without changing the saved build.

Keep the previous image and its rollback tag on the agent. Arcane won't roll back if the saved tag no longer matches the previous image ID or the workload has moved on to another image.
