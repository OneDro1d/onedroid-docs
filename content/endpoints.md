---
title: Endpoints and authentication
nav: Endpoints and auth
description: Two ways in — a personal access token, or browser OAuth — and they are not interchangeable.
section: Reference
order: 50
---

Synapse has two authentication avenues, and which one you use determines which URL you use.
Getting this backwards is an easy wiring mistake.

| | Personal access token | Browser OAuth |
|---|---|---|
| **URL** | `https://synapse.onedroid.ai/agent/mcp` | `https://synapse.onedroid.ai/hub/<slug>/mcp` |
| **Hub selected by** | the token | the slug in the path |
| **Best for** | Claude Code, CI, headless agents, containers | Claude Desktop, claude.ai in a browser |
| **Credential lives** | wherever you put it — client config, secret store | the client's account |
| **Setup** | create a token, paste one header | click through a consent screen |

## Use `/agent/mcp` for tokens. No hub slug.

A token is bound to a hub when you create it, so `https://synapse.onedroid.ai/agent/mcp`
resolves that hub server-side — you never type a slug.

`/hub/<slug>/mcp` is a different route, used by OAuth clients where the slug in the path
selects the hub. A token can reach it, but only if the slug matches the hub the token was
bound to. There is no reason to prefer it for a token client.

> **There is a third URL.** A bare `https://synapse.onedroid.ai/mcp` also answers, but it has
> no hub in its address. A token client should use `/agent/mcp`. If an agent connects cleanly
> and then cannot see the tools you know are on your hub, check that the address has `/agent`.

## Why OAuth needs the slug and a token does not

This is not an arbitrary difference. **Each hub is its own OAuth protected resource.**

Ask either endpoint for its metadata and you get different answers:

```bash
curl -s https://synapse.onedroid.ai/hub/<slug>/.well-known/oauth-protected-resource
# {"resource":"https://synapse.onedroid.ai/hub/<slug>", ...}

curl -s https://synapse.onedroid.ai/.well-known/oauth-protected-resource
# {"resource":"https://synapse.onedroid.ai", ...}
```

The hub is carried by the **resource identifier**. A browser OAuth flow against a URL with
no slug in it therefore has no hub to bind the resulting token to. A personal access token
has the hub inside it already, which is why it needs no slug.

Both endpoints advertise RFC 9728 protected-resource metadata, and the authorization server
supports dynamic client registration, PKCE `S256`, and the device-code grant.

### How `/agent/mcp` works

`/agent/mcp` authenticates the token, resolves the hub from your own membership list, and
then hands off to the hub-scoped route the OAuth clients use. Two things follow:

- **The hub comes from your memberships.** A token for a hub you have since left resolves to
  nothing, and `/agent/mcp` answers 403.
- **The call carries your identity.** A call made through your token carries your identity,
  so an agent acting with your token is attributed to you.

## Engram

Engram is reachable directly, with a fixed URL:

```
https://engram.onedroid.ai/mcp
```

It is also available through Synapse as an upstream, so it sits in the hub with your other
connections.

## Finding us from a registry

Both servers are published to the official MCP registry under the DNS-verified
`ai.onedroid` namespace, which is bound to `onedroid.ai` by a TXT record rather than to a
GitHub account:

```bash
curl -s "https://registry.modelcontextprotocol.io/v0/servers?search=onedroid"
```

`ai.onedroid/synapse` lists both remotes described above — the OAuth route first, with the
hub as a documented variable, and the token route with the `Authorization` header it needs.
