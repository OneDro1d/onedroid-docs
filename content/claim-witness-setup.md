---
title: Claim witness setup — account, credits, key, and your agent
nav: Set up
description: Step by step from no account to your agent's first signed check, over MCP (Claude Code, Codex, Gemini CLI or any MCP client) or plain HTTP.
section: OneDroid Evidence (claim witness)
order: 44.3
---

Five steps. At the end your agent has run one check and you have seen its signed answer.

## 1. Create an account

Open https://evidence.onedroid.ai/account in a browser and sign up. The account is where your
credits, keys and kept records live.

## 2. Get credits

Open **Account → Credits** (https://evidence.onedroid.ai/account/credits). A new account starts
with **1,000 credits**, given once when the account is made. The page shows your balance. A check
with no model costs 1 credit and a judged check with one listed model costs 12; a check can also
pay a seal charge once its batch is anchored (see [Price](/claim-witness#price)). A check your
credits cannot cover is refused before anything runs:

```json
{"error": "insufficient_credits", "available": 0, "needed": 1}
```

Nothing is charged or held when that happens. To get more credits, email michal@onedroid.ai.

## 3. Make an API key

Open **Account → API keys** (https://evidence.onedroid.ai/account/api-keys) and fill in **Create a key**:

- **Name**: anything that tells you where it is used, for example `laptop agent`.
- **Expires in days**: optional, at most 365.
- **Spend limit in credits**: optional, per day, week or month. A check that would take the key
  over it is refused with `402 key_spend_limit`, and nothing is charged.

There is nothing else to pick.

The key is shown **once**. It starts with `odk_`. Copy it into your password manager or your
agent's secret store. The page also shows a ready-made MCP configuration with the key in it.

> Keep the key out of files you commit. It goes in an `Authorization: Bearer` header, never in an
> address: a key in a URL is refused.

## 4. Connect your agent

### Claude Code

Put the key in an environment variable, then add the server to your project's `.mcp.json` (or to
your user configuration). Claude Code expands `${…}` from the environment, so the file never holds
the key:

```bash
export ONEDROID_CLAIM_KEY='odk_…'   # your key, from step 3
```

```json
{
  "mcpServers": {
    "onedroid-claims": {
      "type": "http",
      "url": "https://evidence.onedroid.ai/mcp",
      "headers": { "Authorization": "Bearer ${ONEDROID_CLAIM_KEY}" }
    }
  }
}
```

Start Claude Code in that folder and approve the `onedroid-claims` server when it asks.

### Codex

Put the key in the same environment variable, then add the server to `~/.codex/config.toml`:

```toml
[mcp_servers.onedroid-claims]
url = "https://evidence.onedroid.ai/mcp"
bearer_token_env_var = "ONEDROID_CLAIM_KEY"
```

Codex reads the key from the variable you name. It does not expand `${…}` in a header, so the
example for Claude Code does not work here. If the variable is missing, Codex lists no tools from
this server.

### Gemini CLI

Put the key in the same environment variable, then add the server to `~/.gemini/settings.json`:

```json
{
  "mcpServers": {
    "onedroid-claims": {
      "httpUrl": "https://evidence.onedroid.ai/mcp",
      "headers": { "Authorization": "Bearer ${ONEDROID_CLAIM_KEY}" }
    }
  }
}
```

`gemini mcp list` shows whether it connects. It says `Connected` without a key too, and `Disabled`
in a folder you have not told Gemini CLI to trust.

Both examples connected on 1 January 2027, with Codex 0.180.0 and Gemini CLI 0.74.1.

### Any other MCP client

| Setting | Value |
| --- | --- |
| Address | `https://evidence.onedroid.ai/mcp` |
| Transport | Streamable HTTP (one JSON-RPC message per POST, answered as `application/json`), protocol `2025-03-26`, `2025-06-18` or `2025-11-25` |
| Header | `Authorization: Bearer odk_…` |

Without a key the server still answers, but lists only the four open tools: `claim_price`,
`claim_methods`, `claim_search` and `claim_record`. With a valid claim key it lists twelve more,
including `claim_check`, `claim_keep` and `claim_agent_keys`.

### Claude Desktop and claude.ai custom connectors

These sign in with OAuth and cannot send a header. Add a custom connector with the address
`https://evidence.onedroid.ai/connect/mcp` and no header. The first time, a browser page asks you
to sign in to your OneDroid account and allow the connector; it then works with the account's
credits, like a key. You can revoke it on the API keys page.

### Plain HTTP

The same checks are a REST API at `https://evidence.onedroid.ai/api/witness/…`, with the same key.
The full reference is https://onedroid.ai/evidence/docs/claim-witness. Two differences from MCP:
each file needs its `sha256`, and the claim object must have exactly five fields. See
[Daily use](/claim-witness-daily-use#plain-http).

## 5. Run your first check

Ask your agent:

> Use the onedroid-claims tool `claim_check` with method `match.exact`. Evidence: two text objects,
> slot `submitted` (name `a.txt`) and slot `target` (name `b.txt`), both with the exact text
> `hello claims`. Tell me the outcome and the record id.

It should answer `SUPPORTED` and a 64-character record id, and your balance drops by 1 credit for
the check. A seal charge, if one applies (see [Price](/claim-witness#price)), is taken later, once
its batch is anchored.
The arguments it sends look like this (the tool computes each file's `sha256` itself):

```json
{
  "method": "match.exact",
  "evidence": [
    {"slot": "submitted", "kind": "object", "media_type": "text/plain", "name": "a.txt", "content_b64": "aGVsbG8gY2xhaW1z"},
    {"slot": "target",    "kind": "object", "media_type": "text/plain", "name": "b.txt", "content_b64": "aGVsbG8gY2xhaW1z"}
  ]
}
```

If instead you see:

| Answer | Fix |
| --- | --- |
| `401 unauthorized: this tool needs a OneDroid API key` | The header is missing or the variable is empty: `echo ${#ONEDROID_CLAIM_KEY}` must print a number above 0 in the shell that started your agent. |
| Only four tools listed, no `claim_check` | The key did not reach the server, or it is an older key made for a retired service: press **Switch** next to it on the API keys page, or make a new key. (Over plain HTTP the second case is `403 {"error":"scope","needs":"claim"}`.) |
| No tools at all from this server, in Codex | The variable in `bearer_token_env_var` is not set in the shell that started Codex. |
| `402 insufficient_credits` | Step 2. |

Next: [Daily use](/claim-witness-daily-use).
