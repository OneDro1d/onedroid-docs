---
title: Claim witness agent keys — which agent made a record
nav: Agent keys
description: Optional Ed25519 keys that let an agent sign what it sends, so each record and action names the agent, not just the account. How to make one, add it, sign, revoke and verify.
section: OneDroid Evidence (claim witness)
order: 44.7
---

Without an agent key, a record names the **account** whose API key sent it. With one, it also names
**the agent**: the agent signs each request with its own key, and the witness records that
signature in the signed record. This is optional: an agent with only an API key can still make
checks.

## 1. Make a key (on the agent's machine)

Keep the private key on the agent's machine. You add only the public line to your account (step 2),
and a pasted private key is refused. Indie never sends the private key.

- **Indie:** `onedroid claims remote agent-key init` writes `~/.config/onedroid/agent_ed25519`
  (mode `0600`) and `agent_ed25519.pub`, and prints the public line.
- **Any other agent:** any Ed25519 key works, for example
  `ssh-keygen -t ed25519 -N "" -f ~/.config/onedroid/agent_ed25519`.

## 2. Add the public key in your dashboard

Open **Account → Agent keys** (https://evidence.onedroid.ai/account/agent-keys), give it a label,
and paste the one line of the `.pub` file, which starts with `ssh-ed25519`. You get an
`agent_key_id` (`ak_…`) and an `agent` id (`agt_…`). Only a signed-in person can add or revoke a key.
An API key can only list them. A pasted private key is refused, and nothing is stored.

The agent finds its `agent_key_id` with the MCP tool `claim_agent_keys` (or
`GET https://evidence.onedroid.ai/api/witness/agent-keys`). The answer also gives the `witness_id`
it signs for:

```json
{"witness_id": "witness:onedroid", "keys": [{"agent_key_id": "ak_…", "agent": "agt_…", "public_key": "…",
  "label": "laptop agent", "created_at": "…", "revoked_at": null}]}
```

## 3. Sign

Each request may carry one `agent` block:

```json
{"agent_key_id": "ak_…", "agent_sig": "<standard base64 of the Ed25519 signature>",
 "nonce": "<8 to 128 of A-Z a-z 0-9 _ . : ->", "agent_time": "2026-11-28T12:00:00Z"}
```

`nonce` is used once. `agent_time` is UTC and must be within 5 minutes of the witness's clock. The
signed bytes are JCS ([RFC 8785](https://www.rfc-editor.org/rfc/rfc8785)) of a small object:

- **A check** (`claim_check`, `POST /api/witness/checks`):
  `{"witness_id", "claim_id", "evidence", "nonce", "agent_time"}`. `claim_id` is the lowercase hex
  sha256 of the JCS of the claim object `{method, method_major, params, assertion, statement}`.
  `evidence` is the sorted list of the evidence references: each object's sha256, each URL, each
  observation or record id. Over MCP, a check with `agent` must give all five claim fields.
- **Any other action:** `{"v": 2, "witness_id", "action", "target", "nonce", "agent_time"}`.

| action | target |
| --- | --- |
| `observe` | the URL exactly as sent |
| `keep`, `share-create`, `takedown`, `delete`, `delete-evidence` | the record id |
| `share-revoke` | `<record id>/<share token id>` |

For example, a keep signs these bytes:

```
{"action":"keep","agent_time":"2026-11-25T09:47:40Z","nonce":"nonce-vector-v2-keep","target":"e8b4bccc3636c4ab4ce29a109d23a1b0bd4765ef6dc2d8c30ca91b4c10dd980e","v":2,"witness_id":"witness:vectors"}
```

Test vectors (fixed seed, nonce and time, with the exact bytes and signature for each message) are
in `claim_witness/vectors/vectors.json`, key `agent_messages`, in
[onedroid-witness](https://github.com/OneDro1d/onedroid-witness).

**Where the block goes:** in the JSON body field `agent` on a JSON request. On a DELETE, or a file
upload (multipart), it goes in the header `X-OneDroid-Agent`, as base64url without padding of the
block's JCS bytes. Never both. The MCP tools take an `agent` argument and put it in the right place.

Resending a check with the same `Idempotency-Key` and a fresh block answers the first record and
does nothing new.

## 4. What the record shows

A signed check's record names `agent`, `agent_key_id`, `agent_sig`, `nonce` and `agent_time` in its
signed submitter. For a private record they are in the disclosure, under its commitment. Every
action (keep, share, takedown, delete, observe, key changes) gets a **receipt** signed by the
witness, which names the agent when the agent signed. Read them with
`GET https://evidence.onedroid.ai/api/witness/records/<record_id>/actions` or `claim_record` part
`actions`, under the same reader rule as the record. The public record page shows the agent and the
list of actions.

## 5. Revoke

**Revoke** on the Agent keys page stops the key's new signatures at once (`403 agent-key-revoked`).
Records it signed before stay valid. The open lookup
`GET https://evidence.onedroid.ai/api/witness/agent-keys/<agent_key_id>` shows `revoked_at`, and
witness-verify (`claim_witness/verify.py` of onedroid-witness, which calls itself witness-verify; see
[Verify a record offline](/claim-witness-daily-use#verify-a-record-offline) for how to get and run it) says the key was revoked after the record.

## 6. Verify

`witness-verify --bundle` checks the agent's signature when the bundle holds the key (public
records) or when you give it with `--agent-key <file>` (the open lookup's answer). It also checks
every receipt in `actions/`:

```
PASS agent-signature: ak_… (key revoked at …, after this record)
PASS action-signature: action 1 (keep of … by acct_…, result 'kept') signed by witness:onedroid:…
PASS action-agent-signature: action 1 (keep) by ak_…
```

## When a signed request is refused

A refusal does nothing and charges nothing.

| Answer | Meaning |
| --- | --- |
| `400 invalid-agent` | The block is malformed, or it was sent in both the body and the header |
| `401 bad-agent-signature` | The signature does not match this request (another action, target or claim) |
| `401 nonce-reused` | This nonce was used in the last 24 hours |
| `401 stale-agent-time` | `agent_time` is more than 5 minutes from the witness's clock |
| `403 agent-key-not-yours` | The key is not registered to this account |
| `403 agent-key-revoked` | The key was revoked |
| `409 agent-key-limit` | The account has 20 active keys |
| `422 private-key-pasted` | A private key was pasted: paste the `.pub` line |

## The witness's own key

The witness signs every record, observation and receipt with one key per witness agent type (there
is one type today, the claim witness). A OneDroid admin can replace it from the admin page. The new
key is made inside the witness's signer and never leaves it. The new key list is signed by both the
old and the new key, and records signed before stay valid, because each key's validity window is in
the key list.

The admin can also revoke the old key, for a key that may have leaked. Then only the old key's
records that were sealed before the revocation stay valid. A record it signed that was not sealed
yet can no longer prove it was signed before the revocation, and witness-verify answers
`FAIL key-validity: key … was revoked at … (<reason>); an unsealed record cannot prove it was signed before that`.
Records are sealed in hourly batches, so revoke only for a key that may have leaked.
