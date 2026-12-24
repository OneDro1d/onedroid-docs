---
title: Support
nav: Support
description: How to get help with OneDroid Synapse, OneDroid Engram, OneDroid Argus, OneDroid Indie and the Dark Factory kits — where to write, who answers, and what to put in a report.
section: Reference
order: 54
---

Support for every OneDroid product is by email and on GitHub. This page says where to write,
what to include, and what to try first.

## Where to write

| What you need | Where | Who answers |
|---|---|---|
| Something is broken, a question the docs did not answer, a feature you need | Email [michal@onedroid.ai](mailto:michal@onedroid.ai?subject=OneDroid%20support) | OneDroid. |
| A problem in the Dark Factory kits (skills, agents, hooks) | [Open an issue](https://github.com/OneDro1d/dark-factory/issues) on the kits repository | The maintainers, in the open |
| A problem with OneDroid Indie, or a mark that you think is wrong | [Open an issue](https://github.com/OneDro1d/onedroid-indie/issues/new) on the Indie repository, or email if the details are private. [What to include](#a-mark-from-onedroid-indie-that-looks-wrong) | The maintainers, in the open |
| A mistake in these docs | [Open an issue](https://github.com/OneDro1d/onedroid-docs/issues) on the docs repository, or email | The docs maintainers |
| A security vulnerability | Email [michal@onedroid.ai](mailto:michal@onedroid.ai?subject=OneDroid%20security%20disclosure) with "security disclosure" in the subject. Do not open a public issue for it. | We aim to read these first |
| Running OneDroid on your own infrastructure, SSO, procurement | See [Enterprise](https://onedroid.ai/enterprise) on onedroid.ai, or email | Same team |

If your mail client does not open from the links, the address is **michal@onedroid.ai**.

## Before you write

Most problems people hit are in [Troubleshooting](/troubleshooting). Two things settle the
majority of them:

1. The curl probe from [the quickstart](/quickstart#4-prove-it-works-before-wiring-anything-else).
   It tells *the token is wrong* apart from *the client is not sending the header*, which look
   identical from inside an agent.
2. The endpoint you are using. `/agent/mcp` takes a personal access token and no hub slug.
   `/hub/<slug>/mcp` is for browser sign-in, and the slug selects the hub. They are not
   interchangeable.

## What to put in a report

Every Synapse response carries an `X-Correlation-Id` header. Quote it, so that we can look up
the exact request.

- **Product**: Synapse, Engram, OneDroid Argus, OneDroid Indie, or a kit, and the version if you have one.
- **The correlation id** from the response, or the time in UTC if you do not have it.
- **The hub slug** (for `/hub/<slug>/mcp`), or that you used `/agent/mcp`.
- **The tool or page**, and what you expected to happen.
- **The exact error**, pasted, not paraphrased. Remove any token first: a personal access
  token or an OAuth bearer token in an email is a token we will have to revoke.
- **The client**: Claude (web, desktop, or Claude Code), ChatGPT, or something else, and how it
  is connected (the directory listing, a custom connector, or a config file).

### A mark from OneDroid Indie that looks wrong

A 🔴 on a sentence of your agent's reply can be a false alarm. If you get one, tell us: each
example helps us correct the rule behind it. Four things are enough:

- **The version**, from `onedroid version`.
- **The sentence** that got the mark.
- **The mark and the reason** that Indie printed with it.
- **What really happened**: the command the agent ran, and whether it passed or failed.

Issues on GitHub are public. Change names, paths and anything private before you paste, or
send it by email instead. Do not attach the session record: it can hold text from your
prompts.

## What we will not ask for

Do not send us your credentials for a connected service. Nothing in a support exchange needs
them.

## Terms and privacy

The [terms of service](https://onedroid.ai/terms) and the [privacy policy](https://onedroid.ai/privacy)
are on onedroid.ai.
