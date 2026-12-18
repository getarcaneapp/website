---
title: "TLS and HTTP/2"
description: "Serve Arcane over HTTPS through a reverse proxy or your own TLS certificates."
---

For most setups, it's easiest to let a reverse proxy handle HTTPS (Option A). If you'd rather not run a proxy, Arcane can serve HTTPS directly using your own certificate (Option B).

## Option A: HTTPS handled by a reverse proxy

1. Set up your proxy (Nginx, Caddy, Traefik, or another) to forward WebSockets. See [Reverse Proxy Setup](/docs/networking/reverse-proxy).
2. Set these on Arcane:

   ```bash
   ARCANE_TLS_ENABLED=false
   ARCANE_APP_URL=https://your-domain.com
   ```

3. Optionally, set `ARCANE_PORT` if you want something other than the default `3552`.

## Option B: Direct Arcane HTTPS and HTTP/2

You'll need a domain name, a valid certificate and private key, and access to Arcane's `.env` or container settings.

1. Set these in your `.env` file or container environment:

   ```bash
   ARCANE_TLS_ENABLED=true
   ARCANE_TLS_CERT_FILE=/full/path/to/your/certificate.pem
   ARCANE_TLS_KEY_FILE=/full/path/to/your/private-key.pem
   ARCANE_APP_URL=https://your-domain.com
   ```

   Arcane won't start with `ARCANE_TLS_ENABLED=true` unless both the cert and key files are set.

2. Optionally, set `ARCANE_PORT` (default `3552`) and `ARCANE_LISTEN` (leaving it empty binds all interfaces; accepts a host or `host:port` such as `:80`, `0.0.0.0:80`, or `[::1]:80`, which overrides `ARCANE_PORT`).
3. Restart Arcane.
4. Open your `https://` URL and verify the browser shows a valid certificate.

> [!NOTE]
> If you generate a self-signed certificate with `arcane generate tls`, Arcane creates a post-quantum **ML-DSA-87** certificate. Make sure any HTTPS clients connecting directly to it support ML-DSA-87 and TLS 1.3.

## HTTP/2 without TLS

With `ARCANE_TLS_ENABLED=false`, Arcane accepts HTTP/1.1 and **h2c** (HTTP/2 without encryption) on one port. Proxies use h2c to forward gRPC, such as the agent tunnel. Keep h2c internal and use HTTPS for public access.

## HTTP Strict Transport Security

Turn on **HTTP Strict Transport Security** under **System → Authentication**, or set `ARCANE_HSTS_ENABLED=true`. It's off by default and applies to the manager only.

When on, Arcane sends `Strict-Transport-Security: max-age=31536000` on HTTPS responses, so browsers use HTTPS for that hostname for one year. A request counts as HTTPS when Arcane serves TLS itself, or when it comes from a [trusted proxy](/docs/networking/reverse-proxy#trust-the-proxy-with-arcane_trusted_proxies) with `X-Forwarded-Proto: https`.
