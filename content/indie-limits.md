---
title: Indie known limits
nav: Known limits
description: What onedroid does not do, and every claim that is not yet shown.
section: OneDroid Indie
order: 49.5
---

> These pages are made from [`docs/PRODUCT.md`](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.45/docs/PRODUCT.md) in the OneDroid Indie repository (release v0.6.45, commit `578b770`). That file is the source and travels with the code; the pages are regenerated from it on each Indie release.

## 6. Known limits

Each is stated by the product or its docs, not found by this page.

- **Claims are asked for after `onedroid init --claude` unless you turned the ask off.** A home with the ask off, and an
  agent that writes no block, leave nothing for `claims` and `witness` to show (B3).
- **The verdict judges only sentences it can check** (tests pass, a command ran, committed, pushed), and says
  what it cannot see: files changed by shell commands, what a command did beyond its exit code, skipped tests
  (`onedroid verdict`, "WHAT THIS CANNOT SEE").
- **Some changes after a test run are not noticed,** so "all tests pass" stays proven: one made by a script, a formatter, a
  build, `cp`, `mv`, `rm` or a sub-agent, or outside the session (B0).
- **Failed tests inside machine-readable output are not read** when the test run itself exited 0: `go test -json`,
  `jest --json`, JUnit XML. "All tests pass" stays proven then, in the reply and in a submitted claim. After a run that
  exited with an error it is 🔴 as usual, and in the plain output of `go test` the failures are read (B0).
- **The split of a claim into parts reads words, not meaning,** and the cost line printed before a check counts claims
  up to `--max`, not their parts (B10, 3a).
- **Signatures are integrity, not authenticity.** The signing key is a file in `~/.valor`. A pass list is a smoke
  test, not a certificate ([SIGNING.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.45/docs/SIGNING.md), B7, B8).
- **A paused session does not stop a command already running**, or a tool Claude Code runs on its own servers (D3).
- **The hooks are a guard, not a sandbox.** The agent runs as your user, and a program that runs as you can change Indie's
  files, read its key and change Claude Code's settings (SECURITY.md, boundary 1). A script that the agent writes is not
  looked into (D3), and another program put in the place of `go` or of another test runner is not noticed (B0).
- **The hooks fail closed on prompts and tool calls.** If the binary is moved or deleted, Claude Code refuses
  everything until `onedroid uninstall --claude` (SECURITY.md, boundary 1).
- **The dashboard's link is its login.** Whoever has the link `onedroid ui` printed can read the page from this machine
  while that dashboard runs (UI2; SECURITY.md, boundary 3).
- **Opting in shows spend per author** in `git log` to anyone who can read the repository (C1).
- **A commit the agent makes itself does not carry its own spend**; it goes on the next commit, never lost
  ([COST-LINES.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.45/docs/COST-LINES.md), "A commit the agent makes itself").
- **Prices are list prices, not a bill**, and differ from Claude Code's `/cost` in named ways
  ([COST-LINES.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.45/docs/COST-LINES.md), "Known differences").
- **A refused prompt's text stays in Claude Code's own transcript** on disk (D1).
- **`text full` keeps whole prompts on disk**; `claims bundle --with-record` and `evidence push` can send them (P2).
- **Only the latest release is supported** (SECURITY.md).
- **Claude Code only.** Other agents are not recorded.
- **Releases are listed in [CHANGELOG.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.45/CHANGELOG.md)** (the first public one was v0.1.0); this page was written against `0.1.0-dev`.
- **Evidence in this page used replayed hook payloads, not a live Claude Code session** (see "How to read this page").

## Claims cut or not yet shown

| Claim | Status | Why |
|---|---|---|
| UI4, UI5, C4 | fixture, not a live session | two throwaway repositories and replayed transcripts; a stand-in for Claude Code in the `onedroid test` run |
| B8 basic pack and signed pass list | not yet shown | needs real Claude Code sessions and tokens; unit tests only |
| C6 PR comment | not yet shown | needs a GitHub repository |
| P4 Enterprise connect | not yet shown | needs a plane |
| UI3 | tests only | no command shows it; the test does |
| P3 `--purge` | not run | only `uninstall --claude` was run |
| Claude Code actually calling the hooks | not shown | needs a live session; covered indirectly by A0 and D4 |
| B12 witness on releases, pull requests, deploys and documents | tests only | a fake witness on 127.0.0.1 and replayed hook JSON, no live session and no real witness |
