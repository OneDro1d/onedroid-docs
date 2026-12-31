---
title: Indie dashboard: sessions and tests on a local page
nav: Dashboard
description: What onedroid ui shows (sessions, alerts, costs and tests), what it refuses, each claim with its check.
section: OneDroid Indie
order: 46
---

> These pages are made from [`docs/PRODUCT.md`](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.47/docs/PRODUCT.md) in the OneDroid Indie repository (release v0.6.47, commit `ebb3fef`). That file is the source and travels with the code; the pages are regenerated from it on each Indie release.

## 1. Local dashboard of sessions and tests (`onedroid ui`)

### UI1. `onedroid ui` serves your sessions, each session's timeline and verdict, credential alerts, worktree checkpoints and the "is it recording?" findings on one local page.

One command, one link: `onedroid ui` starts the dashboard in the background and prints its link; run again,
it prints the same link; `onedroid ui stop` stops it (`--foreground` serves in the terminal until Ctrl-C).
The link carries a key of this run, and opening it signs that browser in (UI2).
Every page reloads itself every 15 seconds, so it can stay open beside Claude Code.

```sh
onedroid ui --port 8791
onedroid ui
link='http://127.0.0.1:8791/?key=<key>'   # as printed
curl -sL -c jar -o /dev/null -w "%{http_code} %{content_type}\n" "$link"
curl -s -b jar http://127.0.0.1:8791/ | grep -o -E "<h2>[^<]*"
```

Output:

```
OneDroid Indie dashboard: http://127.0.0.1:8791/?key=<key>
Running in the background (process 2334933); keep it open, it refreshes itself. Stop it: onedroid ui stop
OneDroid Indie dashboard: http://127.0.0.1:8791/?key=<key>
Already running; it refreshes itself. Stop it: onedroid ui stop
200 text/html; charset=utf-8
<h2>Is it recording?
<h2>Credential alerts
<h2>Sessions
```

The Sessions table has the columns Session, Folder, Started, Last event, Last prompt, Last reply, State,
Events, Gaps, "Claims, last turn" (the marks of its last turn audit, B0, e.g. `1 🔴 3 🟢`) and "Verdict at
the last Stop" (here: `1 prose claim(s), 1 contradicted` for a replayed session whose agent said "all tests
pass" after a failing run).

- **Sort:** click Started or Last event to sort by it, newest first; click again for oldest first
  (`/?sort=started|last&order=desc|asc`). The page runs no script, so these are links.
- **Folder:** the session's working folder, as the last lines of Claude Code's own transcript name it
  (`cwd`). The record does not keep it, so a session whose transcript is gone shows none. Your home
  folder is shown as `~`.
- **Last prompt, Last reply:** the first 80 characters of the last prompt and of the last turn's final
  message, on one line, as the record keeps them: redacted, and with your registered keys hidden.

A session page is `/session?id=<id>`: it names the session's folder, then "Claims, turn by turn" (each turn
end's claims with their marks and reasons). Alerts are `/alerts`: the 500 seen most recently, newest first
(`onedroid alerts` lists all). A session page also lists its worktree checkpoint. Each alert links to its
event in its session's timeline (`/session?id=<id>&seq=<n>#e<n>`), its latest when it was seen more than
once (D2): that row is marked, and in a session longer than the page shows, the window moves to it.

**Speed.** The page reads only what each session file gained since the last request (the files are only
appended to; a file whose first bytes, or the bytes before where the last read stopped, are not what was
read, as when it was deleted and made again, truncated or rewritten, is read again whole), and a saved
verdict again only when its file changed. A file counts as unchanged while its identity, size and
modification time are, so two edits by hand are not seen until the file next grows: one to the same size
that puts the modification time back (`cp -p`, `touch -r`), and one confined to the middle of the file.
The recorder only appends. The "Is it recording?" findings
(`onedroid doctor`'s, which read every session and the newest sessions' transcripts) are checked when
`onedroid ui` starts and again in the background at most every 30 seconds while the page is open; the page
shows the last check and its time, or "Checking" before the first one ends. Measured on a copy of a real
record (283 sessions, 278 MB, 20,096 alerts), main `ef80a4e` against this change: the sessions page 5.5-5.9 s
on every request, now 0.12-0.18 s after the first; the first takes 0.8-1.9 s (reading every session file once,
about 1.3 s on this record, while `onedroid ui` has just started). The alerts page 1.8 s and 11 MB, now 0.13 s
and 0.3 MB.
Source: `SessionCache` (`internal/recorder/sessions.go`); `findings`, `Warm`, `verdictSummary`
(`internal/ui/ui.go`). Tests: `internal/recorder/sessioncache_test.go` (the cache lists exactly what a whole
read does, after appends cut anywhere, a file replaced, shrunk, removed, deleted and made again under the
same inode, truncated and written again, or cut inside a line over the 4 MiB limit, and after random
changes read only every few steps), `internal/ui/doctorcache_test.go`,
`internal/ui/verdictcache_test.go`.

Source: `internal/cli/uicmd.go` (`uiBackground`, `runningUI`: ui.json names the dashboard and its process);
routes `internal/ui/ui.go`; page templates `internal/ui/page.go`; turn audits `internal/ui/audits.go`;
sorting `sortSessions`, folder `folderOf` (`internal/ui/ui.go`) with `transcript.Folder` and
`transcript.Index` (`internal/transcript/folder.go`); last prompt and reply `readSession`
(`internal/recorder/sessions.go`); alert window `timelineWindow` (`internal/ui/ui.go`).
Tests: `TestRunningUI` (`internal/cli/uirunning_test.go`), `TestIndexShowsSessionsVerdictAlertsAndDoctor`
(`internal/ui/ui_test.go:276`), `TestSessionPage` (`:304`), `TestSessionsTableSortsByStartedAndLastEvent`,
`TestSessionsTableShowsFolderPromptAndReply`, `TestAlertLinksToItsTimelineEntry`, `TestTimelineWindow`
(`internal/ui/sessionsctx_test.go`), `TestFolderIsTheLastCwd`, `TestFolderFallsBackToTheStart`
(`internal/transcript/folder_test.go`), `TestSessionKeepsLastPromptAndReply`, `TestReplyOf`
(`internal/recorder/lastturn_test.go`).

### UI2. The page answers only on a loopback address and only to a browser that opened its link, refuses a request that names another host, and writes nothing to the record except a person's Pause or Resume.

```sh
onedroid ui --host 0.0.0.0
curl -s -o /dev/null -w "%{http_code}\n" -H "Host: evil.example" http://127.0.0.1:8791/
curl -s -w "%{http_code}\n" http://127.0.0.1:8791/
```

The second command printed `421`; the third, which has no key, a sentence that says how to open the page, and `403`. The first exited 2 with
`onedroid ui: the page is served on a loopback address only (127.0.0.1, ::1 or localhost): "0.0.0.0"`
(refused before a socket opens).

Other people and programs of the same machine can open the port, so every address of the page needs a sign-in. Each
run of `onedroid ui` makes a key of 32 random bytes. It is in the link the command prints and in `~/.valor/ui.json`,
which only you can read. Opening the link gives the browser a cookie that scripts cannot read and that ends with the
browser session, and leads on to the same page without the key. The Pause and Resume button needs, besides, a token made
fresh for each run, and a request from the page's own address. The link to a session at a turn's end (B0) is without the
key, because Claude Code keeps that text: it opens in a browser that has opened the dashboard's link.

**Limits:** a program that runs as you can read `ui.json`, as it can read the record itself. A browser sends a cookie to
every port of an address, so another web server on this machine's loopback address gets this one too if you open it in
the same browser while the dashboard runs ([SECURITY.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.47/SECURITY.md), boundary 3).

Source: `internal/ui/ui.go:47` (`Loopback`), `:59` (listen refuses), `:384-385` (421).
The sign-in: `internal/ui/signin.go` (`signedIn`); tests `TestNothingWithoutTheKey` and `TestTheLinkSignsTheBrowserIn`
(`internal/ui/signin_test.go`).
Tests: `TestListenLoopbackOnly` (`internal/ui/ui_test.go:195`), `TestOtherHostRefused` (`:248`),
`TestPauseNeedsThePageToken` (`:410`), `TestTokenIsPerRun` (`:485`), `TestPagesWriteNothing` (`:502`),
`TestNoExternalAssets` (`:373`).

### UI3. The page never shows a registered key or an escaped script from a recorded session.

Tests only: `TestEscapedAndOwnKeyHidden` (`internal/ui/ui_test.go:334`).

### UI4. A Costs page (`/costs`) shows token burn and list-price cost per day, per session, per repo and per commit, read-only.

Fixture: two git repositories with three `Valor:` commit lines, two recorded sessions with
transcripts (one using a model that is not in the price list), and a third recorded session
whose transcript is gone.

```sh
onedroid ui --port 18765 --repo <scratch>/alpha --repo <scratch>/beta &
curl -sL -c jar -o /dev/null "<the link it printed>"
curl -s -b jar http://127.0.0.1:18765/costs | grep -o -E "<h2>[^<]*"
curl -s -o /dev/null -w "POST /costs -> %{http_code}\n" -b jar -X POST http://127.0.0.1:18765/costs
```

Output (trimmed):

```
<h2>Per day (UTC): ESTIMATE
<h2>Per session: ESTIMATE
<h2>Per repo (from commits' 
POST /costs -> 405
```

The Per day table shows `2026-11-01 ... $5.40`, `2026-11-02 ... $9.20`,
`2026-11-03 ... $0.00 +unpriced`, total `$14.60 +unpriced`, under the banner
"These are list-price estimates, not a bill." The numbers are the same as `onedroid report --by`
(C4). A commit subject such as `fix <b>edge</b> case` is shown as text, not as HTML.

Source: route `internal/ui/ui.go:557`, page `internal/ui/costs.go:50`.
Tests: `TestCostsPageShowsDayAndSessionAsEstimates` (`internal/ui/costs_test.go:92`),
`TestCostsPageShowsRepoAndCommitFromValorLines` (`:106`), `TestCostsPageEscapesCommitSubjectsAndSessionNames` (`:121`),
`TestCostsPageIsReadOnlyAndLoopbackOnly` (`:133`), `TestCostsPageNamesSessionsWithoutATranscript` (`:147`).

Limit: the page re-reads the transcripts on every load (no cache), so it is slow with a very
large `~/.claude`.

### UI5. A Tests page (`/tests`) lists every `onedroid test` pass list with its verdict per scenario and whether its signature verifies, plus the runner's run records.

`onedroid test` now keeps a copy of each pass list under `$VALOR_HOME/passlists/`, wherever
`--out` writes it.

```sh
onedroid test --only B4,B6 --runs 1 --out <scratch>/elsewhere.json
curl -s -b jar http://127.0.0.1:18765/tests | grep -o -E "signature verifies|<td>B[0-9]</td><td>[a-z_]*"
```

Output (a stand-in for Claude Code that records nothing, so each run is a harness error):

```
signature verifies
<td>B4</td><td>harness_error
<td>B6</td><td>harness_error
```

The signature is checked offline on every load. A list changed after signing, or signed by a
key that is not this machine's, is flagged (test below). A valid signature proves only that the
list was not changed after signing, not that the checks ran as written.

Source: route `internal/ui/ui.go:560`, page `internal/ui/tests.go:50`.
Tests: `TestTestsPageListsEachScenarioAndWhetherTheSignatureVerifies` (`internal/ui/tests_test.go:62`),
`TestTestsPageFlagsAChangedListAndAForeignKey` (`:78`), `TestTestsPageEscapesWhatTheListsHold` (`:104`),
`TestTestsPageListsTheRunnersRunRecords` (`:124`), `TestTestsPageIsReadOnly` (`:155`).

Limits: results of `onedroid record run` are written only to its `--out` folder and are not
listed here; run records' signatures are shown, not re-checked.
