---
title: What you can do with OneDroid Engram
nav: What you can do
description: Problem-and-solution cases by role, each with the exact tool calls or web-app steps that get you the outcome and how to check it worked.
section: Engram
order: 40.2
---

Engram gives your AI agents a memory that lasts beyond one session and one machine. Agents and
people write notes, decisions and runbooks into it, find them again by meaning, see every change
and roll a bad one back. You choose who can read or write each library, and where the data is
stored.

Words used below: a **library** holds a team's or a project's memory. A **namespace** is a subject
area inside a library; the tools call it a `collection`. An **object** is one note, decision or
runbook in a namespace. Search returns **chunks**: the sections of an object.

## Start from your problem

Find your role and your problem, then follow its link. The last column says when another case fits better. The
table for all three products is on the [overview](/#start-from-your-problem).

| You are | What you want | Use this instead when |
|---|---|---|
| **Developer** | [An agent that remembers decisions between sessions](#developer-an-agent-that-remembers-decisions-between-sessions) | Your problem is an agent that says "done" when it is not: [Indie: catch the agent saying done when it is not](/indie-use-cases#developer-catch-the-agent-saying-done-when-it-is-not). |
| **Product owner** | [See who changed agent memory, and undo a bad change](#product-owner-see-who-changed-agent-memory-and-undo-a-bad-change) | You need a record of what agents claimed: [Indie: a record of agent work that someone else can check](/indie-use-cases#product-owner-a-record-of-agent-work-that-someone-else-can-check). |
| **Knowledge worker** | Check an AI report: Engram does not do this. Use the [claim witness](/claim-witness-use-cases#knowledge-worker-check-an-ai-report-against-its-sources). | |
| **Agent builder** | [Answer from today's version of a page](#agent-builder-answer-from-todays-version-of-a-page) | You write the site and want agents to be able to check it: [claim witness: write so agents can check you](/claim-witness-use-cases#content-manager-write-so-agents-can-check-you). |
| **Team lead** | [One shared memory, with permissions per team](#team-lead-one-shared-memory-with-permissions-per-team) | You want the same agent checks for every developer: [Indie: the same checks for every developer on a repository](/indie-use-cases#team-lead-the-same-checks-for-every-developer-on-a-repository). |
| **Security lead** | [Agent memory in a Postgres you own](#security-lead-agent-memory-in-a-postgres-you-own) | You want to stop your own keys reaching the model: [Indie: refuse your own keys before the model sees them](/indie-use-cases#security-lead-refuse-your-own-keys-before-the-model-sees-them). |

Engram does not check whether what an agent says is true: see
[What this page does not cover](#what-this-page-does-not-cover).

## Developer: an agent that remembers decisions between sessions

**The problem.** "Every new session, my coding agent has forgotten what we decided yesterday. I
explain the same choices again, and on my other machine it knows nothing at all."

**What Engram does about it.** The agent writes each decision to Engram once. Any later session,
on any machine and with any MCP client, finds it again with a search by meaning.

**How to do it.**

1. In the web app, create a library and a namespace to write into. Sign in at **https://engram.onedroid.ai**. Open the
   library switcher and choose **Create Library** (a name is enough). Select that library, open
   **Namespaces**, choose **Create** and name it `product-decisions`
   ([Libraries](/engram-web-app#libraries), [Namespaces](/engram-web-app#namespaces)).
2. Open **API Tokens** and create a **library token** for that library. A library token reaches
   one library only. It is shown once, so copy it then. It expires
   after 30 days unless you choose 7, 60 or 90 days ([API tokens](/engram-web-app#api-tokens)).
3. Point your MCP client at `https://engram.onedroid.ai/mcp` and send the token as the header
   `Authorization: Bearer engram_YOUR_TOKEN`. Use the same address and token on every machine.
   To check the token without a client, run the `curl` probe in [Connect](/engram-usage#connect).
   A good token gets **HTTP 200**. A missing, wrong, revoked or expired token gets **HTTP 401**
   with the plain-text body `Unauthorized`.
4. Have the agent write each decision as it is made:
   ```
   engram_write
     collection: "product-decisions"
     title:      "Why we chose Postgres over MongoDB"
     content:    "## Decision\n\nWe store product events in Postgres ...\n\n## Why\n\n..."
     kind:       "decision"
   ```
5. Have the agent search before it decides anything new:
   ```
   engram_search   query: "which database did we pick for events and why"
                   collection: "product-decisions"
   ```
   One way is a line in your agent's instructions file, such as: *"Before a design choice,
   search Engram namespace product-decisions. After a decision, write it there with kind
   decision."*
6. When a decision changes, update the object. Do not write a new one: `engram_write` always
   creates a **new** object.
   ```
   engram_update   object_id: "<the object's id>"   content: "<the whole new content>"
   ```
7. Optional: link a runbook to the decision behind it, so one search returns both. Keep the `id`
   from each `engram_write` response, then:
   ```
   engram_link           from_id: "<runbook id>"   to_id: "<decision id>"   relation: "REFERENCES"
   engram_search_graph   query: "how do I restore the event database"
                         collection: "product-decisions"
   ```

**How you know it worked.**

- The `engram_write` response shows `embedded_count` equal to `chunk_count`. That means every
  part of the object can be found by meaning, straight away.
- In a new session, or on your other machine, step 5 returns the decision. Each result is one
  section (a *chunk*) of the object, with its `heading`, its `document_title` and a `score`.
- An `engram_update` that changes nothing returns `noop: true`, so it is safe to call again.
- `engram_link` answers `"status": "linked"`. Each `engram_search_graph` result says where it came
  from in `source`: `search`, `graph` or `both`. The response shows `graph_contributed: true` when
  the links changed the result.

**Limits.**

- When the token expires, every call fails with **HTTP 401** (see step 3). Create a new library
  token and put it in your client.
- Results are sections, not whole objects, so one object can appear several times.
  Use `engram_read` with the `document_id` to get the whole object.
- An empty result is not an error. `{"results": [], "total_results": 0}` means "nothing matched".
  The same answer comes back when the namespace is empty. A misspelt namespace, by contrast, fails loudly
  with `collection "…" not found`.
- If every result shows `vector_score: 0`, search has fallen back to keywords only, without a
  warning ([Searching it back](/engram-usage#searching-it-back)).
- Engram also links similar objects by itself, marked `relation: "auto_similar"` and
  `created_by: "system:auto_link"`. Those links are expected; you did not make them.
- Text sent with `engram_write` travels through your model provider. For sensitive material, see
  the [security lead case](#security-lead-agent-memory-in-a-postgres-you-own).

## Product owner: see who changed agent memory and undo a bad change

**The problem.** "Our agents edit shared notes. When one writes something wrong, I need to see
what changed, who changed it, and put the old version back. I don't want to lose anything along
the way."

**What Engram does about it.** Each update to an object is saved as a version with an author and
a time. You can compare two versions and restore an old one. A restore is itself a new version,
so the version you restored over stays in the history.

**How to do it.**

1. List the versions, newest first:
   ```
   engram_history   object_id: "<the object's id>"
   ```
   Each entry has a `commit_sha`, an `author`, a `timestamp` and a `message` starting with
   `add:`, `update:`, `restore:` or `baseline:`.
2. See exactly what changed between two versions:
   ```
   engram_diff   object_id: "<the object's id>"   from_sha: "<older sha>"   to_sha: "<newer sha>"
   ```
3. Put the good version back:
   ```
   engram_restore   object_id: "<the object's id>"   commit_sha: "<the good sha>"
   ```

**How you know it worked.**

- `engram_diff` shows the changed lines. Lines starting `-` were removed and lines starting `+`
  were added.
- `engram_restore` returns a `new_commit_sha`. `engram_history` now shows a new top entry,
  `restore: <title> to <short sha>`, and the bad version is still listed below it.
- `engram_read` returns the restored content, and `engram_search` finds the restored text.

**Limits.**

- History covers changes to an object. Deleting an object (`engram_delete`) or a namespace
  (`engram_delete_namespace`) cannot be undone through the tools.
- If an object had no history, Engram first saves its current content as a `baseline:` version,
  so there is always something to go back to.
- For an audit trail of tool calls beside Engram's own history, reach Engram through a
  [Synapse hub](/connections) (OneDroid's gateway to your tools). The hub's activity log can then
  show Engram calls beside your other tools ([Tools & governance](/tools-and-governance)).

## Agent builder: answer from today’s version of a page

**The problem.** "Our agents answer from a copy of our pricing page that someone pasted in months
ago. I want them to use what the page says today."

**What Engram does about it.** Engram fetches a web page into a namespace, converts it to
markdown, and fetches it again on a schedule. Agents search it like any other object.

**How to do it.**

1. In the web app, open the namespace and choose **Register Link**. Enter an `https://` address
   and an interval: 5 minutes, 15 minutes, 1 hour (the default), 6 hours or 24 hours. An agent
   can do the same:
   ```
   engram_register_link   collection: "product-docs"   url: "https://example.com/pricing"
   ```
   `fetch_interval_seconds` defaults to 3600 and must be at least 300.
2. Have your agents search that namespace with `engram_search`.

**How you know it worked.**

- The link's card in the namespace moves from `pending` to `active`. It shows when the page was
  last fetched, the failure count, and whether the fetched object exists yet.

**Limits.**

- Only `https://` addresses. `http://` is refused.
- No tool removes a link. Use the delete (bin) icon on the link card in the web app. Deleting a link also
  deletes the object it created.
- A link in `failed` or `disabled` shows the error and a **Re-enable** button
  ([External links](/engram-web-app#external-links)).
- To make what your own site says checkable by agents, see the
  [claim witness](/claim-witness-use-cases#content-manager-write-so-agents-can-check-you).

## Team lead: one shared memory, with permissions per team

**The problem.** "Five people and a dozen agents each keep their own notes. I want one memory
they all use. Some may only read it, and an agent's key must not reach everything I own."

**What Engram does about it.** A library is shared through an **access group**: a named set of
people, by email. Each group gets `read` or `read-write` on the library. Each agent gets a
**library token**, which reaches that one library and nothing else.

**How to do it.**

1. Create a group. You become its first owner:
   ```
   engram_create_access_group   name: "acme-engineering"
   ```
2. Add people by email:
   ```
   engram_add_access_group_member   group_id: "<group id>"   email: "teammate@example.com"
   ```
3. Grant the group a role on the library:
   ```
   engram_grant_library   library_id: "<library id>"   group_id: "<group id>"   role: "read-write"
   ```
   Use `read` for people who should only read.
4. For each agent or CI pipeline, mint a token bound to the library: **API Tokens → Create
   Library Token**, or
   ```
   engram_create_token   name: "ci-pipeline"   library_id: "<library id>"   role: "read"
   ```
   If you leave out `role`, the token gets the role `owner`, so always set it: `read` for an agent
   that should only read. Keep the token's `id` from the response. You need it to revoke the token. The token
   expires after 30 days unless you set `expires_in_days`.

In the web app the same steps are on **Sharing**: **New Access Group**, add members by email,
then **Share this library → Grant access** ([Sharing](/engram-web-app#sharing)).

**How you know it worked.**

- `engram_list_library_grants   library_id: "<library id>"` lists the group with its role and
  member count. A library shared with nobody returns `[]`.
- Through a library token, `engram_list_libraries` returns only that library. Naming a namespace
  in any other library answers `collection "…" not found`.

**Limits.**

- Engram access groups and Synapse groups (the user groups of OneDroid's gateway) are separate systems. Membership of one grants
  nothing in the other.
- Only the library's owner can change sharing.
- `engram_revoke_library_grant` removes the group's access, and a revoked token is refused.
- `engram_global_search` returns nothing through a library token. Use `engram_search` with a
  `collection`.
- To add another owner with `engram_add_access_group_owner`, that person must already have an
  account. Do not remove yourself as owner until the new owner has confirmed they can manage the
  group.

## Security lead: agent memory in a Postgres you own

**The problem.** "We can't put what our agents know into someone else's database. We need it in
ours, readable with SQL and covered by our backups. Some of it must never pass through our agents'
model."

**What Engram does about it.** With **Bring Your Own Database**, your namespaces, objects,
chunks, embeddings and their history are rows in your Postgres. Content you add in the web app
does not pass through your agent's model. It is still sent to the library's embedding provider,
which turns it into the vectors that search by meaning uses.

**How to do it.**

1. Make sure your Postgres has the **pgvector** extension available. Engram enables it at
   registration, along with `uuid-ossp`. Use Postgres 16 or newer. Postgres 15 works only when
   the role in your connection string is a superuser or has `BYPASSRLS`, as Supabase's `postgres`
   role does.
2. In the web app, open **Settings → Database** and choose **Switch to BYOD**.
3. Get a connection string. On Supabase: your project → **Connect** → **Transaction pooler** →
   type **URI**. Neon or another Postgres that meets step 1 also works.
4. Paste the string, and type the database password separately. It replaces `[YOUR-PASSWORD]`.
5. Choose **Test Connection**. Once it succeeds, register the database with the button that
   appears.
6. For sensitive material, add objects in the web app (namespace → **Add Object**), not with
   `engram_write`.

**How you know it worked.**

- **Test Connection** reports `Connected (pgvector OK)`. `Connected (pgvector missing!)` means
  the extension is not available.
- The **Database** page shows the mode as BYOD (your own database) rather than
  managed (OneDroid's).
- Your namespaces and objects can be read with SQL in your own database.

**Limits.**

- The **library registry** (which libraries exist and who belongs to them) stays in the OneDroid
  platform database, not yours ([Bring your own database](/engram#bring-your-own-database)).
- Engram creates and updates its tables in your database when you register, not afterwards.
  Registering again is safe and brings the tables up to date.
- Embeddings are stored as `vector(1536)`. If you use your own embedding model, it must produce
  1536-dimension vectors. Otherwise search falls back to keywords only, with no error
  ([Embedding and credentials](/engram-web-app#embedding-and-credentials)).
- Objects added in the web app get the kind `document`. To set another kind you need
  `engram_write`, which passes through your agent's model.

## What this page does not cover

Engram stores, finds, versions and shares what agents know. It does not judge whether something
an agent says is true.

- **"My agent says done when it isn't" or "this AI report needs its claims checked":** use the
  [claim witness](/claim-witness-use-cases). Your agent sends a claim with its evidence and gets back a
  signed `SUPPORTED`, `NOT_SUPPORTED` or `CANNOT_WITNESS` record. For Claude Code sessions,
  [OneDroid Indie](/indie-use-cases) records what the agent did and turns what it said into claims you can
  check.

## See also

- [Engram tool reference](/engram-tools): every tool and argument.
- [The Engram web app](/engram-web-app): every screen.
- [Using Engram](/engram-usage): connecting, and known issues.
