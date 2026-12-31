---
title: OneDroid documentation
nav: Overview
description: The manuals for the parts inside every OneDroid agent, each a product of its own. How to check what your AI agents claim and build, put the same governed agent on every machine, connect agents to your tools through one gateway, and give them memory that outlives the session.
section: Start here
order: 1
---

OneDroid gives AI agents away as open-source kits you install and run yourself, and
[tests AI agents](https://onedroid.ai/#agent-test) as an independent third party. The parts inside the agents are products of their own.
These docs are the manuals for those parts. Use any of them in your own agents. Each part keeps one of the three
promises every OneDroid agent makes:

| Promise | The parts that keep it |
|---|---|
| **Your data stays yours** | [OneDroid Engram](/engram): memory in a Postgres you control, once you register your own database. [OneDroid Indie](/indie): its record stays on your machine. |
| **Checked before it's called done** | [The claim witness (OneDroid Evidence)](/claim-witness), [OneDroid Indie](/indie-claims), [OneDroid Argus](/argus), and the [Dark Factory](/dark-factory) method. |
| **Answerable to a named person** | [OneDroid Synapse](/synapse): one governed connection to your tools, with an activity log its admins can read. |

[OneDroid Exec](https://onedroid.ai/exec) has no manual here yet: it is not out. What you can install today is
[OneDroid Indie](/indie) and the [Dark Factory kits](/dark-factory-kits).

## Start from your problem

Find your role and your problem, then follow its link. Each link opens a case: the problem, what the product does about it,
the exact steps, how you know it worked, and the limits. The last column says when another case fits better.

| You are | Your problem | Start here | Use this instead when |
|---|---|---|---|
| **Developer** | Claude Code says "done" or "the tests pass" when it is not | [Indie: catch the agent saying done](/indie-use-cases#developer-catch-the-agent-saying-done-when-it-is-not) | Your agent is not Claude Code: [claim witness, one test claim at a time](/claim-witness-use-cases#developer-check-a-test-claim-before-you-believe-it). |
| **Developer** | The agent changed or deleted a file you had not committed | [Indie: get back a file](/indie-use-cases#developer-get-back-a-file-the-agent-changed-or-deleted) | |
| **Developer** | Your agent forgets decisions between sessions and machines | [Engram: an agent that remembers decisions](/engram-use-cases#developer-an-agent-that-remembers-decisions-between-sessions) | |
| **Product owner** | You need a record of agent work that someone else can check | [Indie: a record someone else can check](/indie-use-cases#product-owner-a-record-of-agent-work-that-someone-else-can-check) | Your agents are not Claude Code, or reviewers should read records online: [claim witness: signed records](/claim-witness-use-cases#product-owner-a-signed-record-of-what-each-agent-claimed). |
| **Product owner** | An agent wrote something wrong into shared memory | [Engram: see who changed it, and undo it](/engram-use-cases#product-owner-see-who-changed-agent-memory-and-undo-a-bad-change) | |
| **Knowledge worker** | An AI report must be checked against its sources before you send it | [Claim witness: check a report against its sources](/claim-witness-use-cases#knowledge-worker-check-an-ai-report-against-its-sources) | The report is published as a web page: [Indie: check a report published on the web](/indie-use-cases#knowledge-worker-check-a-report-that-is-published-on-the-web). |
| **Content manager** | You want agents to be able to check what your site says | [Claim witness: write so agents can check you](/claim-witness-use-cases#content-manager-write-so-agents-can-check-you) | Your own agents should answer from today's version of a page: [Engram: answer from today's version of a page](/engram-use-cases#agent-builder-answer-from-todays-version-of-a-page). |
| **Agent builder** | Your agents answer from an old copy of a web page | [Engram: answer from today's version of a page](/engram-use-cases#agent-builder-answer-from-todays-version-of-a-page) | |
| **Team lead** | Every developer on a repository should get the same agent checks | [Indie: the same checks for every developer](/indie-use-cases#team-lead-the-same-checks-for-every-developer-on-a-repository) | The team needs one shared agent memory: [Engram: shared memory with permissions](/engram-use-cases#team-lead-one-shared-memory-with-permissions-per-team). |
| **Engineering manager** | You cannot see what each ticket cost in AI tokens | [Indie: token cost per ticket](/indie-use-cases#engineering-manager-the-ai-token-cost-of-each-ticket) | |
| **Security lead** | Your own keys must not reach the model | [Indie: refuse your own keys](/indie-use-cases#security-lead-refuse-your-own-keys-before-the-model-sees-them) | Agent memory must live in your own database: [Engram: memory in your Postgres](/engram-use-cases#security-lead-agent-memory-in-a-postgres-you-own). |
| **Anyone with a witness record** | You want to check it yourself, without taking anyone's word | [Claim witness: check a record offline](/claim-witness-use-cases#anyone-with-a-witness-record-check-it-yourself-offline) | |

## What these docs are

These are the working manuals for OneDroid's products: **OneDroid Indie**, the **claim witness**,
**OneDroid Argus**, **Dark Factory**, **OneDroid Synapse** and **OneDroid Engram**. Each section says what the product
is for, takes you through setting it up step by step, gives the exact commands, fields and
tool names, and lists the failures people actually hit, with the check that tells them apart.

They are not marketing. If you want the pitch, it is on [onedroid.ai](https://onedroid.ai).
Here you will find what to type, what you should see, and what it means when you see
something else.

## Who they are for

- **Teams building software with AI coding agents**, who need to know whether what an agent
  built actually works, not whether the agent says it does. Start with OneDroid Argus.
- **Whoever looks after the agents themselves**: the person who has to make sure every
  laptop and cloud workspace runs the same skills, hooks and hard stops. Start with Dark
  Factory.
- **Platform and security leads, and hub owners**, who have to answer what agents can reach,
  whose credentials they use, and what they did. Start with OneDroid Synapse.
- **Developers and everyday users** connecting Claude Code, Claude Desktop or claude.ai to
  their tools and to memory that outlives the session. Start with
  [Set up your hub](/setup).
- **AI agents.** Every page is also served as markdown, so an agent can read these docs
  directly ([below](#for-agents-reading-this)).

## OneDroid Argus — end-to-end tests your builder can't see

OneDroid Argus is end-to-end testing for AI-written code. You describe checks as scenario
files, and the runner executes them next to your system: HTTP, database state, message flow,
log lines, load and the web UI. In the builder and tester method, a separate tester writes the
tests, and the builder's credential cannot read them.

[What OneDroid Argus is](/argus) · [Set up a tester and a builder](/argus-session-setup) ·
[Quickstart](/argus-quickstart) · [Tester guide](/argus-tester-guide) ·
[Builder guide](/argus-builder-guide)

## Dark Factory — the same governed agent on every machine

Dark Factory is how the agent itself gets onto a machine: the same skills and hooks, on your
laptop and on a cloud workspace, installed from a record rather than by hand. A lockfile
declares what an install contains, and taking an update is a one-line SHA bump. It is a
method, not a service, and the method is a public repo.

[What a Dark Factory is](/dark-factory) · [Install a kit](/dark-factory-kits) if somebody
has handed you one

## OneDroid Synapse — one governed connection to your tools

OneDroid Synapse is a governed MCP gateway. Your agents connect to one URL instead of holding
a dozen sets of credentials, and the hub keeps an activity log that its admins can read.
Synapse has [its own section](/synapse): setting up a hub,
connecting your agent, giving it your credentials, running a hub for a team, and governing
what agents can do.

[What Synapse is](/synapse) · [Set up your hub](/setup) ·
[Connect Claude Code](/quickstart) · [Claude Desktop & claude.ai](/claude-desktop) ·
[Connections and credentials](/connections)

## OneDroid Engram — memory that outlives the session

OneDroid Engram is versioned, permissioned agent memory, reachable by MCP clients over
streamable HTTP. With your own database registered, it lives in a Postgres you control.
Context written by one agent is there for the next.

[What Engram is](/engram) · [Using Engram](/engram-usage) ·
[The web app](/engram-web-app) · [Tool reference](/engram-tools)

## OneDroid Indie — see what your Claude Code agent did, and what it cost

OneDroid Indie is one free binary, `onedroid`, under the Apache-2.0 licence. It records every
Claude Code session on your machine in a signed record, turns an agent's claims into evidence a
person can check, writes the token cost of each ticket into your commit messages (opt-in per
repository), and raises an alert on credentials it recognises. It checks the claims an agent hands
over at the turn end; `onedroid init --claude` has it asked for them at every turn that changed
something (`onedroid claims ask off` stops that, except for a turn the claim witness will check, if you
turned the witness on). Nothing leaves
your machine unless you run a command that sends it, or turn on the optional claim witness check,
which then sends each turn's claims and their evidence to the claim witness.

**v0.6.44, 30 Dec 2026, for Linux and macOS** (on Windows, use WSL and the Linux build):

```sh
brew install --cask OneDro1d/tap/onedroid
# or, with Go 1.24 or newer:
go install github.com/OneDro1d/onedroid-indie/cmd/onedroid@v0.6.44
```

See it work first, in throwaway folders and without a Claude Code login (it needs git and a POSIX shell):

```sh
onedroid demo
```

Source and releases: [github.com/OneDro1d/onedroid-indie](https://github.com/OneDro1d/onedroid-indie).

[What Indie is](/indie) · [Dashboard](/indie-dashboard) · [Agent claims](/indie-claims) ·
[Token cost](/indie-cost) · [Credentials](/indie-credentials) · [Privacy](/indie-privacy) ·
[Known limits](/indie-limits)

## OneDroid Evidence (claim witness) — check an agent's claim against its evidence, and get a signed record

The claim witness takes one claim and its evidence, runs a fixed method, and answers a signed,
sealed record that anyone can check offline. Agents call it over MCP or a REST API with an API key
and credits; Indie can call it at the end of every turn.

[Overview](/claim-witness) · [Setup](/claim-witness-setup) · [Daily use](/claim-witness-daily-use) ·
[Agent keys](/claim-witness-agent-keys)

## Something broken?

[Troubleshooting](/troubleshooting) covers the failures people actually hit, with the one
probe that tells them apart. If an agent is connected but every call is refused, read
[Connections and credentials](/connections) first: that is almost always the cause.

## These docs are open source

Everything on this site lives as markdown in
**[OneDro1d/onedroid-docs](https://github.com/OneDro1d/onedroid-docs)**, and the site is
built from it. **The repo is the source of truth** — if a page here disagrees with the
markdown, the markdown is right and the page is stale.

That is not a detail about our build. It is the same claim the products make: you should be
able to check what we told you, rather than take it on faith. Found something wrong, or
missing? [Open an issue](https://github.com/OneDro1d/onedroid-docs/issues) or edit the page
directly — every page footer links to the exact file it came from.

## For agents reading this

Every page here is available as markdown: append `.md` to any path, or send an AI-agent
user-agent (or `Accept: text/markdown`) to the canonical URL and you will get the markdown
source rather than rendered HTML. The index is at [`/llms.txt`](/llms.txt).

Synapse and Engram are published to the official MCP registry under the DNS-verified
`ai.onedroid` namespace:

```
ai.onedroid/synapse
ai.onedroid/engram
```
