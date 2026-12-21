---
title: "Auto-login"
description: "Sign visitors into a shared demo account with the Auto-login plugin, and migrate from the deprecated Buildables."
---

Auto-login (`examples/plugins/autologin`) is an optional plugin for isolated demos. It signs visitors in to a shared account on the manager.

> [!CAUTION]
> Anyone who can reach the manager and matches the plugin's policy can use the shared account. Use it only in isolated test environments, with a dedicated account that has limited permissions.

## Enable auto-login

1. Set `ARCANE_PLUGIN_AUTOLOGIN_SECRET_FILE` on the manager to a file containing the account password, or set `ARCANE_PLUGIN_AUTOLOGIN_SECRET`.

   ```yaml
   services:
     arcane:
       environment:
         - ARCANE_PLUGIN_AUTOLOGIN_SECRET_FILE=/run/secrets/autologin_password
   ```

2. Restart the manager after changing its environment.
3. Install the package from the [Store](/docs/plugins/install) or upload its ZIP. The default username is `arcane`.
4. As a global administrator, open **Administration → Plugins → Installed** and select **Use Auto-login for sign-in**. Installing alone does not turn on sign-in.

To disable new automatic sign-ins, stop using it in the same place. Existing sessions remain active.

## Configure auto-login manually

1. Extract the package under `/app/data/plugins/autologin`.
2. Configure the manager in `/app/data/plugins.yaml`.

   ```yaml
   signInProvider: autologin
   plugins:
     autologin:
       enabled: true
       config:
         username: demo
         allowedNetwork: 192.0.2.0/24
   ```

3. Restart the manager.

| Setting          | Default     | Description                                                                                         |
| ---------------- | ----------- | --------------------------------------------------------------------------------------------------- |
| `username`       | `arcane`    | Account to sign in as.                                                                              |
| `allowedNetwork` | All visitors | CIDR range allowed to sign in. This is the address Arcane sees, which can be a reverse proxy.      |

The password always comes from the manager environment, never from `plugins.yaml`. See [Handle sign-in](/docs/plugins/hooks#handle-sign-in) for how the hook works.

## Migrate from Buildables

> [!IMPORTANT]
> Buildables are deprecated. Plugins replace them, and auto-login is now a plugin.

Existing custom images built with `ENABLED_FEATURES=autologin` keep their original authentication endpoints and credentials. To remove the legacy sign-in path, follow these steps.

1. Rebuild your image without `ENABLED_FEATURES` or `BUILD_FEATURES`, or switch back to the official image.
2. Move the password from `ARCANE_AUTO_LOGIN_PASSWORD` to `ARCANE_PLUGIN_AUTOLOGIN_SECRET`, or from `ARCANE_AUTO_LOGIN_PASSWORD_FILE` to `ARCANE_PLUGIN_AUTOLOGIN_SECRET_FILE`.

   > [!WARNING]
   > The buildable fell back to `ARCANE_DEFAULT_ADMIN_PASSWORD` when no auto-login password was set. The plugin has no fallback. Set its secret explicitly, or the plugin declines every sign-in.
3. Move the username from `ARCANE_AUTO_LOGIN_USERNAME` to the plugin's `username` setting. Skip this if you used the default `arcane`.
4. [Enable auto-login](#enable-auto-login) with the plugin.

To port another buildable feature, write it as a plugin. See [Write a plugin in Go](/docs/plugins/build).
