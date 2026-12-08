---
title: Synapse — one governed connection between your agents and your tools
nav: What Synapse is
description: A governed MCP gateway. Your agents connect to one URL, you choose which services and tools the hub offers and who can use them, and the hub keeps an activity log you can read.
section: Synapse
order: 30
---

OneDroid Synapse is a governed MCP gateway. Your agents connect to **one URL** instead of holding a
dozen sets of credentials. Calls go out under the signed-in user's own role and credentials, and
the hub keeps an activity log that its admins can read.

You can add [OneDroid Argus](/argus-connect) to a hub as a connection. You can also run Synapse on
its own.

## The problem it solves

Agents are being wired to production databases, SaaS accounts and internal APIs one config
file at a time, each with its own token, invisible to whoever has to answer for them. Ask
what your agents did last week and the answer is an investigation. Synapse replaces those
scattered connections with one gateway your team can see and scope.

## How it works

- **Connect.** Agents point at one MCP URL. Any client that speaks MCP over streamable HTTP can
  use it, and these docs cover Claude Code, Claude Desktop and claude.ai. Which URL, and which
  way of signing in, depends on the client: [Endpoints and authentication](/endpoints).
- **Govern.** A **hub** is a workspace with its own members, roles and tool surface. You
  decide which services the hub can reach, and people connect their own accounts to it once.
  An admin can turn any single tool off for everyone on the hub.
- **Review.** **Admin → Activity Logs** lists the hub's events with the time, the actor, the
  target and the details, and **Admin → Reporting** exports them. See
  [Tools & governance](/tools-and-governance).

## Price

Hosted Synapse and Engram are free, whatever the size of your team, the activity log
included. Deployment on your own infrastructure is an annual licence
([pricing](https://onedroid.ai/pricing)).

## Where to start

1. [Set up your hub](/setup) — sign in, choose where your data lives, name it.
2. Connect your agent: [Claude Code and other token clients](/quickstart), or
   [Claude Desktop and claude.ai](/claude-desktop) if you do not work in a terminal.
3. [Connections and credentials](/connections) — the step that catches almost everyone,
   because enabling a service on the hub and giving it *your* login are two different
   actions, and only the second one lets you call anything.
4. Then, as you need them: [Members, groups & sharing](/hub-administration) for a team, and
   [Tools & governance](/tools-and-governance) to narrow or audit what agents can do.

The [Reference](/endpoints) section holds the details: endpoints, tokens, the baseline MCP
tools every hub exposes, and troubleshooting.
