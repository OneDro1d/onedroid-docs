---
title: Tools, features and the audit trail
nav: Tools & governance
description: See every tool your hub exposes, turn one off for everyone, set hub features, and read the log of what happened.
section: Synapse
order: 36
---

Once a hub has connections, it exposes their tools to your agents. The rest of the **Connect**
and **Admin** nav is about seeing that surface, narrowing it, and reviewing what was done
with it.

## Tools — what your hub actually exposes

**Connect → Tools** lists every tool available on the hub, grouped by the service it comes
from, with a count per service and a running total. It answers *what
can my agent call here* — search it by name, description or namespace. The page shows a
total tool count, one chip per service, a search box, and the list of tools, each tagged
with its source.

The list includes **built-in** tools (the baseline `synapse__*`, `router_*`, `engram_*`
and first-party Atlassian / Google tools that every hub has) plus one block per connected
upstream. **Refresh all** re-fetches the list from the upstreams — use it after mounting a
new connection, since a client only sees a hub's tools as of the moment it connected.

> The list is filtered by role: a
> non-member of the hub sees only the baseline self-service tools, a member sees everything
> except admin-only tools, and admin-only tools show only to admins. So two people on the
> same hub can see different-length lists, and that is correct.

## Tool Toggles — turn one tool off for everyone

**Admin → Tool Toggles** disables a specific tool across the whole hub. Every tool is enabled
by default; this page holds only the explicit overrides. Disable one by its canonical name
(for example `gmail_send_email`) and it is gone for every member until you re-enable it.

![The Disable a Tool dialog: a single field for the tool's canonical name and the note that this disables it for every member of the hub](/img/tools-and-governance/disable-tool.png)

Use it to keep a destructive or irrelevant tool out of reach on a hub without removing the
whole connection it belongs to.

> **This is a blunt, hub-wide switch.** For *per-person* differences in what tools are
> reachable, use roles and groups ([Members, groups & sharing](/hub-administration)) rather
> than toggles — a toggle is all-or-nothing for the hub.

## Compact tool list

Also worth knowing, and set under **Features** below: **Compact tool list**. With it on, an
agent sees **one dispatcher tool per connection** instead of every individual tool — it
calls the dispatcher with `describe` to discover the connection's operations, then invokes
one. It is off by default. It changes how many tools an agent *sees*. Turn it on for a hub with
many connections where the raw tool count would otherwise overwhelm a client.

## Features

**Admin → Features** carries the hub's security and behaviour switches. A platform operator can
force some of them on or off for every hub; the page marks those rows as locked, and a hub
admin cannot change them.

![The Features page: toggles for PHI detection, credential encryption, audit trail, compliance logging, rate limiting and more, with several marked locked-on by a platform override](/img/tools-and-governance/features.png)

What the page lists, with its own one-line description of each switch:

| Feature | What the page says it does |
|---|---|
| **PHI Detection & Redaction** | scan tool input and output for PII and PHI, redact or block |
| **Credential Encryption** | shown as always on |
| **Message Bus Encryption** and **Event Log Encryption** | encrypt AMQP payloads, and audit event payloads at rest |
| **Blockchain Audit Trail** | a cryptographic hash chain for operations |
| **Compliance Logging** | long-term retention |
| **Activity Logging** | records tool-call activity to this hub's log; the page marks it fail-open |
| **Rate Limiting** | per-user, per-tool request throttling |
| **IP Allowlist** | restrict hub tool access to CIDRs you list |
| **Compact tool list** | see above |

The page's descriptions are what the switches are meant to do. This page does not verify them.
The **Platform-wide Overrides** block at the bottom is where a platform operator sets the
locked rows. Admins can see it; a hub owner who is not a platform operator cannot write it.

## Activity Logs and Reporting

**Admin → Activity Logs** is the live event stream for the hub: hub created, member invited,
role changed, connection enabled, token created, feature toggled, and tool calls. Filter
by event type; each row names the time, the actor, the target and the details.

![The Activity Logs page: a filter bar and a table of events with time, event, actor, target and details columns](/img/tools-and-governance/activity-logs.png)

**Admin → Reporting** is the same underlying record, organised for review and export:
**Activity**, **Compliance**, **Blockchain** and **Governance** tabs, each filterable, with
**Export CSV**. A brand-new hub shows "no records yet" until activity happens.

![The Reporting page: Activity, Compliance, Blockchain and Governance tabs with an Export CSV control](/img/tools-and-governance/reporting.png)

> Each row names an actor. A call made through your token carries your identity, so an agent
> acting with your token is attributed to you.

## Related

- [Members, groups & sharing](/hub-administration) — who can reach the tools in the first place
- [Connections and credentials](/connections) — where the tools come from
- [The MCP tools your hub exposes](/mcp-tools) — the baseline tools, and doing this over MCP
