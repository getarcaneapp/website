---
title: "Auto-login"
description: "Sign visitors into a shared local account on an isolated demo instance."
---

> [!CAUTION]
> Anyone who can reach the manager and matches the configured network can use the account. Use a dedicated, low-privilege demo account. Keep a separate administrator session open while testing.

## Enable auto-login

1. Create a local account named `demo` and verify that you can sign in normally.
2. On the manager, save the account's password in a private file named `autologin_password.txt` beside your Compose file. Keep it out of version control. Merge these settings into your existing service.

   ```yaml
   services:
     arcane:
       environment:
         ARCANE_PLUGIN_AUTOLOGIN_SECRET_FILE: /run/secrets/autologin_password
       secrets:
         - autologin_password

   secrets:
     autologin_password:
       file: ./autologin_password.txt
   ```

   You can also supply `ARCANE_PLUGIN_AUTOLOGIN_SECRET` directly in the manager environment. Choose one method.

3. Apply the Compose changes with `docker compose up -d`. In [the Store](/docs/plugins/install#install-from-the-store), search for **Auto-login** and install it. Installation alone leaves automatic sign-in off.
4. In the manager's [settings file](/docs/plugins/configure#settings-file), add `config.username` to the existing `autologin` entry. Keep the other settings Arcane saved.

   ```yaml
   plugins:
     autologin:
       enabled: true
       distribute: true
       config:
         username: demo
   ```

5. In the Store, select **Sync to all agents** for **Auto-login** to apply the username, or wait a minute for the manager to pick it up. Then open **Plugins (Preview) → Manage → Installed**. On the manager's **Auto-login** entry, select **Use Auto-login for sign-in** and confirm.
6. Open Arcane in a private window and check that the signed-in account is `demo`.

## Limit access by network

Add `allowedNetwork` under `config` to restrict automatic sign-in to a CIDR range. Replace the example range with your own.

```yaml
config:
  username: demo
  allowedNetwork: 192.0.2.0/24
```

The plugin checks the IP address Arcane sees. Behind a reverse proxy, verify which client address reaches the manager before relying on this filter.

## Configure auto-login manually

For a manager-only installation, [extract the ZIP](/docs/plugins/configure#install-a-plugin-manually) into `/app/data/plugins/autologin/`. Supply the password as above and merge these entries into the manager's settings file. Restart the manager to load the new plugin directory.

```yaml
signInProvider: autologin
plugins:
  autologin:
    enabled: true
    config:
      username: demo
```

If the normal login page appears, check the selected provider, the password file, the username and any network restriction. The username defaults to `arcane` when omitted. The plugin declines sign-in if the secret is missing.

## Disable auto-login

Under **Installed**, select **Stop using Auto-login for sign-in** and confirm. This stops new automatic sign-ins. Existing sessions remain active.

If you manage the settings file directly, remove `signInProvider` instead. The change applies within a minute. Disabling the plugin also stops automatic sign-in, and enabling it again restores your selection.

## Migrate from Buildables

Switch to an Arcane image with plugin support and without the deprecated auto-login build feature. Use the [setup above](#enable-auto-login) to select the plugin. Move your existing settings as follows.

| Previous setting | Plugin setting |
| --- | --- |
| `ARCANE_AUTO_LOGIN_USERNAME` | `plugins.autologin.config.username` in the manager's settings file |
| `ARCANE_AUTO_LOGIN_PASSWORD_FILE` | `ARCANE_PLUGIN_AUTOLOGIN_SECRET_FILE` |
| `ARCANE_AUTO_LOGIN_PASSWORD` | `ARCANE_PLUGIN_AUTOLOGIN_SECRET` |

Set the secret explicitly. The plugin has no fallback to the default administrator password.
