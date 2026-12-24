---
title: OneDroid Engram — portable agent memory
nav: What Engram is
description: Versioned, permissioned context that you can keep in your own Postgres, reachable by MCP clients over streamable HTTP.
section: Engram
order: 40
---

What can I do with it? See [What you can do](/engram-use-cases).

Engram is where an organisation's durable knowledge lives — versioned, permissioned, searched
by meaning and by keywords together, and reachable by MCP clients. With your own database
registered, every document, embedding and revision is a row in a Postgres you control.

## Why it exists

A model session ends and takes everything with it. The next tool starts from nothing, so the
same context gets re-pasted, re-explained and re-discovered — by every agent, every time.
Engram is the layer that stops that: write once, and every application you run can use it.

## What makes it different from a vector store

**Portable.** Reachable by any MCP client that speaks streamable HTTP and can send a header.
Context written by one agent is available to the next, whichever client or model that
agent uses.

**Persistent and versioned.** Objects carry revision history, so you can see what an agent
knew and when it changed.

**Rich, not just a vector blob.** Hybrid retrieval — semantic and keyword together — over a
typed object graph, so relationships like *supersedes* or *references* are explicit and
traversable. Engram also links similar objects by itself, and marks those links as its own, so
you can always tell a relationship somebody asserted from one it inferred.

**Permissioned.** You share a library with an access group and give the group `read` or
`read-write`. With your own database registered, the content is in a database you own.

## Bring your own database

Point Engram at your own Postgres and **your content lives there**: namespaces, objects,
chunks, embeddings and their history are rows in your database. Read them with SQL whenever
you like. Back them up with the tools you already trust. Leave, and the content stays where
it always was — with you.

Requirements: Postgres 16 or newer with the **pgvector** extension, which Engram enables for
you at registration along with `uuid-ossp`. Postgres 15 works only when the role in your
connection string is a superuser or has `BYPASSRLS`, as Supabase's `postgres` role does.
Embeddings are stored as `vector(1536)`.

> **One honest exception.** The **library registry** — which libraries exist and who belongs
> to them — is read from the OneDroid platform database, not from yours. Your content is
> in your database; the membership index that points at it is not.

> **Schema migrations run when you register**, not continuously. A database registered a
> while ago does not automatically receive later schema changes — re-registering is
> idempotent and brings it current.

## Connecting

Engram has its own endpoint:

```
https://engram.onedroid.ai/mcp
```

It is also available through Synapse as a connection, next to your other tools in the hub. One
account covers both. Hosted Synapse and Engram are free, whatever the size of your team
([pricing](https://onedroid.ai/pricing)).

In the official MCP registry it is published as `ai.onedroid/engram`.

> **Other projects are called Engram too**, and some of them also give agents a memory over MCP.
> This is OneDroid Engram. When you ask an agent to set it up, give it the address above or the
> registry name, not only the word "Engram".

## Where to go next

- **[Using Engram](/engram-usage)** — mint a token, connect a client, write, search, read the
  scores, share with a team, and the known issues.
- **[The Engram web app](/engram-web-app)** — every screen, with screenshots: libraries,
  namespaces, objects, web links, tokens, sharing, embedding, and bringing your own database.
- **[Engram tool reference](/engram-tools)** — the `engram_*` tools and how they behave.
