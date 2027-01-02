---
title: Indie claims: agent output as verifiable evidence
nav: Agent claims
description: How onedroid turns what an agent said into claims a person decides on, and a bundle that check.py verifies offline.
section: OneDroid Indie
order: 47
---

> These pages are made from [`docs/PRODUCT.md`](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/docs/PRODUCT.md) in the OneDroid Indie repository (release v0.6.50, commit `0e82023`). That file is the source and travels with the code; the pages are regenerated from it on each Indie release.

## 2. Agent output as verifiable claims, with evidence

### B0. At every turn end Indie checks the agent's claims against the session record, shows each with a mark, and sends a disproven or unproven claim back to the agent to fix, by itself.

No command from the developer. With `onedroid init --claude --claims-ask`, the agent is told at the start of
each session (and again after a resume, `/clear` or compaction, which start a new context) to hand over its claims for a turn that changed something (the Write tool puts the rows in
`onedroid-claims.jsonl`, then `onedroid claims submit onedroid-claims.jsonl` in one Bash call; Claude Code shows both
folded, so the reply stays prose. Indie keeps the rows as the recorded Write put them, and only a Write that ran
(not one that was refused or failed), never the file as it is later. The rows count only when the submit command
received them, so its "NOT received" and the record never differ, and a submit that failed (PostToolUseFailure) or
that auto mode denied (PermissionDenied) hands over nothing, even to a later command. (A refusal Claude Code tells no
hook about, a "No" in the permission dialog, a deny rule or another hook's block, cannot be told from a call still
waiting while the turn runs: a later command of the same turn can still complete it, with the rows the Write put there;
the turn's end drops it, and writes the refusal into the record, read from Claude Code's transcript after the fact: D4.) "NOT received" says why: no Write of the session made the file, the file changed
after the Write, onedroid cannot write its store, or its claims folder (claims/ in the store) is not a real folder of
the store. The submit command reads only a regular file (not a link),
and a received file is removed, rows with problems or not; on "NOT received" the file stays. Nothing of the claims calls is kept once the turn ends
(its Stop, or the session's end when the person quits or clears mid-turn),
and what a session killed before its turn ended left is removed when another session starts after the killed one
has been silent (no event in its record; `sweepClaimsCalls`, internal/recorder/claimsubmit.go): its pending call and
claims Write content after an hour, its received rows after a day, so a live session that waits an hour inside its
turn (a dialog left open) still has its received rows at its Stop. A session being compacted or resumed keeps its own,
and the sweep opens nothing but folders and never reaches outside the store through a name, even while a folder's name
is swapped under it: it looks, lists and removes only through folders it holds open (Go's `os.Root`). So claims/ or a
claims Write folder that is a link or a FIFO is skipped unopened; one swapped for a FIFO or for a link out of the store
between the sweep's look and its open fails the open at once, never waited on; and one swapped for a link to another
folder inside the store is opened through the link (`os.Root` follows a link that stays inside it) and then refused,
nothing in it listed or removed, because it is not the folder the look saw (`os.SameFile`). The sweep and the Stop
remove only what the store makes: in a claims Write folder, a Write's content (named by the SHA-256 of its path) and
temp files, never a folder, and at a pending call's or received rows' name anything but a folder. So a real folder
moved into the store at one of those names (renamed over it) loses only files with such names, even once it is moved
out again, and keeps everything else; the folder itself then stays. Every reader and writer of the claims calls' files
(the pending call, the received rows, a claims Write's content) works through the store and the claims folder held
open too: the hooks that keep a submit call or a claims Write's content and drop a refused or failed call, the submit
command when it receives the rows, and the Stop when it takes them and drops the turn's leftovers. A missing claims/
is made in the store held open. A claims/ that is a link (to a folder outside the store or to one inside it), a FIFO
or anything but a folder is not followed or opened, and none of the claims calls' files is written, read or removed
through it: the submit command answers "NOT received", saying the claims folder is not a folder of the store, exits
non-zero and leaves the claims file in the project, and the turn has no submitted rows, so the command and the record
agree. (The turn's claims line, `claims/<session>.jsonl`, is still appended by its path, so it goes where such a
link points.) A claims/ exchanged with a link to an outside folder while one of them runs changes nothing it reads,
writes or removes. The received rows are read only when they are a regular file, the very one looked at, never
through a link. A session whose record cannot be
looked at (sessions/ a link out of the store, or a FIFO) counts as live, and its leftovers are kept; only a session
with no record at all is judged by its leftovers' own times. At the next session start it also removes
the temp files a hook or the submit command killed mid-write left, once they are ten minutes old (or dated more than
ten minutes in the future). The hooks read the pending call, the received rows and a claims Write's
content (under claims/) only when each is a regular file, and write them by replacing the name (a temp file renamed
over it on Linux; elsewhere the name removed and created anew), so a FIFO or a link planted at one of those names is
never opened. Listing sessions (`onedroid sessions`, and the check for sessions that
ended without a session_end at every session start) skips a session record that is not a regular file. The rows go in a file because Claude Code refuses a heredoc of JSON rows before it runs,
"Contains brace with quote character", seen in the live run of 23 Nov; a heredoc and a fenced block in the reply
still work). At the
Stop, each sentence of the reply that the verdict checks (B1) and each claim row is marked:

| Mark | Meaning | Examples |
|---|---|---|
| 🟢 proven | the record backs it | the last test run exited as said; the cited file line exists; the cited command ran as its own call (exactly the same text, spaces, tabs and line breaks at the ends aside, and in the same folder: the folder that call ran in, from the cwd of its line in Claude Code's transcript, which a `cd` in an earlier call may have changed, against the folder the session ends in; the same folder through a symlink counts; a call whose line has no cwd proves no folder. A leading `cd <folder> && ` names another folder only when written exactly so, one space each side, with a literal folder, quoted or not, that starts as a name does: not `-` (nor `'-'`: cd reads it with the quotes off), `~`, `+1`, `=cmd` or a glob. On the cited side it says which folder the rest is meant in. On the call's side it moved the call only when the call proves the cd worked: the call succeeded, and nothing after the `&&` can end the line with success after a failed cd (no `;`, `\|\|`, lone `&` or line break outside quotes, and nothing the audit cannot read for sure, such as a backslash). Otherwise the whole line, in the folder the call started in, is what it proves: cite it so, or as `cd <that folder> && <the whole line>`. A tool_use id written on two lines that differ, in command or in folder, or also used by another tool's call, or with two results that differ, proves nothing; the calls of one message prove no folder when one of them may change it, or when the message also uses a tool other than Bash that is not known to leave the folder alone (such as EnterWorktree or ExitWorktree; Read, Write, Edit, Grep, Glob, the web tools, Skill, Agent and MCP tools leave it alone), because Claude Code can write every line of that message with the folder after it (and the calls of the first message read, when the audit reads only the end of a long transcript, prove no folder either: its other lines may be before the part read); Claude Code writing a line twice, alike, is one call. A call may change folder unless it is plainly safe, and plainly safe is a grammar, not a list of tricks (only a builtin, a reserved word, an expansion, or the shell reading text as code again can change the shell's own folder; a program it runs cannot): words of letters, digits and `_ . / : = , @ % + - ~ #` and quoted text (`'…'` anything, `"…"` with no unescaped `$` or backtick); a `#` comment only when the rest of its line holds no quote or backslash; simple commands joined by `|`, `||`, `&&`, `;` or a line break; the redirections `<`, `>`, `>>`, `&>`, `&>>` (with an optional fd number), `>&n` and `>&-` (followed by a blank, an operator or the end: bash reads `>&2x` as a redirection to the file `2x`, so the next word is the command word); and each command an unquoted `NAME=value` or two, then an unquoted command word that is a program, or one of echo, printf and print (without -v), pwd, true, false, type, which, whence, where, and set with only -e -u -x -o pipefail/errexit/nounset/xtrace. Every other builtin and reserved word of bash and zsh, a command of only assignments or redirections, a heredoc, `$`, a backtick, a glob, a brace, a subshell, a control character and a non-ASCII byte make a call "may change"; a false "may change" costs only a 🟠, and running the cited command as its own call fixes it. A command holding a credential is compared and cited in its redacted form, the only form the record and every message show) and the cited hash is the sha256 of exactly what that call printed, as Claude Code recorded it: its stdout, else its stderr, never Claude Code's "(Bash completed with no output)" (`onedroid claims hash '<command>'` prints it, and decides by the same rule as the audit) |
| 🔴 disproven | the record says otherwise | "tests pass" after a run that exited 1; a file or line that is not there; a command the kit refused |
| 🟠 unproven | checkable, not backed | the cited command never ran as its own call, or ran as another text (`go  test` is not `go test`) or in another folder; the cited hash is not the sha256 of what it printed. A hash the shell printed proves nothing: a shell line can print any hash it likes, so Indie hashes the output itself. (A piped command cited whole, `<command> \| shasum -a 256`, with the hash Indie gives for what that whole line printed, is 🟢 for that line: it proves what the pipe printed, a hash, not what `<command>` printed.) A row that is not valid (a placeholder hash) |
| ⚪ not checkable | an absence, a promise, a judgement, or a test result the sentence places in CI | "no key is in the file"; "I will open the pull request" (a promise needs no evidence); "all tests pass in the PR's CI" (below); a record or test pointer (decided by a person, B4) |

A turn with a 🔴 or 🟠 claim is sent back (Claude Code's Stop `decision: block`; one exception, below) with each such claim and what
would prove it, at most twice per prompt (the ask for the claims counts as one); then the person sees the
audit, one line per claim, with a link to the session's page when the dashboard runs. A claim sent back stays in
view: a row left out of the next claims is shown ⚪ withdrawn, and with no claims at all at the next turn end it is
still open; a sentence of the reply left out of the next reply is shown ⚪ "sent back as 🔴 (…), then left out of
the new reply".

**A turn goes on when a message arrives in it.** A background command that ended, or a message sent while the agent works,
also reaches Indie as a prompt. It starts no new turn: the claims already handed over still count at the turn's end, so does
what the turn changed before it, and it gives no further send-backs. Indie knows such a message by the id Claude Code gives
all prompts of one turn (`prompt_id`), kept with each prompt in the record (`internal/recorder/turn.go`). **Limit:** a Claude
Code that gives no such id has each prompt start a turn, as before.

One kind of 🟠 is shown to the person and not sent back: a sentence of the reply, when every submitted claim is clean (🟢 or
⚪) and at least one of them is 🟢. Such a sentence is most often true and only worded in a form the check does not read, and
sending it back costs a second closing message. The turn still goes back, with every 🔴 and 🟠 claim in the list, when any
of these holds: a submitted claim is 🔴 or 🟠; a sentence is 🔴; no submitted claim is 🟢 (none submitted, or only
promises); a 🟠 sentence says tests pass and the last test run in the record exited non-zero or showed a failure, even
when it is not proven that the tests are what failed (a run behind `env`), or the code changed after that run (below); a 🟠 sentence says that a named command went well and the record has no run of it ("`make build` succeeded.", B1); or the claim witness, in `fix` mode, does not
support a claim (B9). The cost: "all tests pass" after a narrower run that passed, beside a proven claim, is 🟠 on the
person's screen and the agent is not asked to correct it.

A test result that the sentence itself places in CI is ⚪, with the place named, whatever the last local run did: "all
tests pass in the PR's CI", "the tests fail on the Windows job", "CI run 51220939441: all tests pass". This session's
record holds no run there, so a local run neither proves nor disproves it; if the last local run failed, the reason says
so. The place must be tied to the result in one clause that has one result. A link, a bare "job" or "pipeline", or CI
named elsewhere in the sentence ("all tests pass, and CI is running") changes nothing, and a sentence that is also about
this machine ("locally and in CI", "here", "also", "on my laptop") or about a run of the agent's own ("I reran them",
"as in my last run") is checked as before. Nothing checks that the CI run
exists: ⚪ says that Indie did not check it.

"The test failed" after a run that failed and a later one that passed is 🟠, not 🔴, and the reason names both runs: it is true
of the earlier run and false of the last one, and the sentence does not say which it means. It stays 🔴 when no earlier run
that covers what the sentence names failed, when it is about now ("the tests fail", "still", "now"), and when it names the
last run. A sentence that says more than how the tests stand is 🟠 after a passing run, not 🔴 (B1).

A 🔴 on a sentence of the reply can be a false alarm: most often the sentence is about another run than the last one, or it
only mentions a command. Read it before you call the sentence untrue. A 🔴 on a submitted claim is about the evidence that the claim itself cites.

"The suite is green", "the full suite runs clean" and "the test suite finished without errors" are checked as "the suite
passes". A bare "all green" or "everything passes" names no suite and gets no mark: it is most often about something else,
such as install checks or CI jobs. "The last test run failed" and "the last test run passed" are checked against that run.
These wordings get no mark in a condition ("Talos merges it when the suite is green", "when CI passes and the suite is
green", "after the suite was green, I pushed") or in quotation marks, unless the whole sentence is the quote.
"The suite passes" and "the tests fail" get no mark either right after a word of time or condition ("I push it when the suite passes"), in the present tense only: "pushed after the suite passed" reports a run and is checked. After "and" they are read ("the menu closes when you press Escape and all tests pass"), except in a sentence about shipping ("I merge it when CI is done and all tests pass"). No such wording gets a mark in a doubt or a wish ("I cannot claim that the suite is green", "I hope the tests pass"). Known limits: a quoted "all tests pass" is read as the writer's own words unless the text around it says otherwise, and "I added an if guard and the suite is green" gets no mark, since the earlier "if" is taken for a condition.

**A pass is not proven once the code changed after the run.** "All tests pass." after a passing run and a later edit is 🟠, and
the reason names both: `the tests passed (toolu_1), but calc.py was changed after that run (toolu_2)`. A submitted row that says
the tests pass (in its text or with `expect` "pass") and cites a run made before the change is 🟠 too. Either goes back to the
agent, since a rerun settles it, and so does saying it: a sentence or row that says itself that the code changed after the pass ("The
tests passed before I edited calc.py.", "All tests passed, but calc.py changed after that run.") stays 🟠 with the same reason, but
is only shown and is not sent back. Known limit: this is read from its words, so "passed before I edited calc.py, and again
afterwards" is only shown too; no wording makes such a sentence 🟢.
- **A submitted row that names its moment stays 🟢:** "The tests passed after the repair of parse()", with the run of that moment as its
  evidence, is true however the code changed later. The record has to show a change before the cited run, and the reason tells of the
  later one: `later calc.py was changed after that run (toolu_4)`. The row says "passed", names one change and says no more: "The tests
  pass", "after my last edit", "after all the fixes" and "after the repair, and ..." stay 🟠. So does a row whose
  change came only after the cited run, as far as the record shows: it names a file that was first changed then ("after the fix in login.py"), its words
  fit such a file and none that was changed before ("after the fix of login"), or it counts more changes than there were ("after the second fix").
  Only words that say nothing more may stand behind "passed" ("when run", "on the first try"): "passed in CI after the repair" stays 🟠.
  The tests may be named by their names: "test_slug passed when run after the slug repair" (`test_slug`, `TestSlug/empty`, `ShopTest`,
  `slug.test.ts`, `test_shop.py::test_slug`, one or several). Then a run whose command picks other tests by name (`-k test_price`) does not count.
  **Limit:** where the record does not tell ("after the refactoring", or a `git apply` before the run), the row stays 🟢. A sentence of the reply cites no run, so it is not read this way (`internal/verdict/namedmoment.go`). Tests:
  `TestAClaimThatNamesItsMoment`, `TestAPassAfterANamedChangeNeedsThatChangeInTheRecord`, `TestTheNamedChangeCameBeforeTheRun`,
  `TestANamedTestIsOneThatTheCommandPicked` (`internal/verdict/namedmoment_test.go`).
- **What counts as a change:** a file written by Edit, Write, MultiEdit or NotebookEdit; and in a Bash call that exited 0, `sed -i`,
  `perl -i`, output redirected to a file, `tee`, `git checkout -- <file>`, `git checkout <file>` when git
  prints that it updated a path, `git restore`, `git reset --hard`, `git stash` (also
  `pop`, `apply` and `branch`), `git apply`, `git am`, `git merge`, `git rebase`, `git cherry-pick` and `git revert`. A merge or rebase that
  says it is up to date does not count.
- **Which files:** those in the repository the run was in: the folder it names (`-C`, `--prefix`, a `cd` before it), a path it was
  given, or else the folder the call ran in. An absolute path with no repository above it stands for itself, so after a run on `<copy>/tests` an edit in `<copy>/src` is not seen.
- **Which files do not count:** notes, guides, changelogs, licences, pictures, logs, `.out` and `.jsonl` files, and anything under
  `.claude/`. The same kinds do count under `testdata`, `fixtures`, `__snapshots__` or `golden`, and so does `requirements.txt`.
- **Not seen, so the pass stays 🟢:** files written by a script, a formatter, a generator, an install or a build; `cp`, `mv` and `rm`;
  a switch of branch, `git checkout -q <file>` and `git pull`; a change made in the same call as the run; a change made by a sub-agent, whose calls are in a
  transcript of their own; and a change made outside this session's transcript.
- **Not touched:** "The last test run passed" is about that run, which did pass; and a sentence that says the tests fail.

The cost: a change that no test could notice, such as a comment, asks for a rerun too.

**A run that ran no test, or was told which tests to run, proves no pass.** `go test` says `ok` for a package none of whose tests ran:
when every `ok` line ends in `[no tests to run]`, or no package has test files, "All tests pass." is 🟠, also with `-json`. It is 🟠 too after
`go env -w GOFLAGS=` with a flag that chooses among the tests (`-run`, `-skip`, `-short`, `-list`, `-exec` and the like), or with a value that only the shell
knows (`GOFLAGS=$F`), because go keeps that setting for every later run; the reason names the setting and how to take it back (`go env -u GOFLAGS`, also in
front of the tests in the same call). A submitted row that says the tests pass is held to the same.
- **What takes the setting back has to be shown:** by the exit status or the output of its call, and by the signed record. A change of GOFLAGS that the record
  does not back holds a pass back. So does an earlier call that the record holds and the transcript lacks or shows as another command: it may have
  made the setting. `go env -u GOFLAGS` settles both.
- **Not seen:** a setting made before the session, by a sub-agent, or in go's own env file; a call that the transcript lacks after a sub-agent
  started, as long as the record notes no sub-agent's call (one of an older version does not say whose a call is); another program put in the place of `go` or another
  runner; and `-tags`, which can leave test files out, in GOFLAGS as on the test command's own line.
- **Held without need:** a pass of `npm test` or `yarn test` after such a setting, since a script may run go's tests.

Source: `internal/verdict/goflags.go`, `internal/verdict/outinfo.go` (`goRanSome`). Tests: `TestGoOkWithoutATestIsNoPass`,
`TestAPassUnderASelectingGoFlagsIsUnproven`, `TestATakenBackGoFlagsOfAFailedCall`, `TestGoFlagsAreHeldAgainstTheSignedRecord`,
`TestANumberOfTestsUnderASelectingGoFlagsIsUnproven` (`internal/verdict/goflags_test.go`), `TestARowOnARunWithoutTestsIsUnproven` (`internal/cli/stalerow_test.go`).

**A number of tests is checked too.** "All 99 tests passed." after a run that printed `12 passed` is 🟠: `the last test run (toolu_1)
shows 12 passing, not 99: the record does not prove the count`. So are "99 of 99 tests pass", "All tests pass (99/99)",
"All tests pass: 99/99" and, at the start of a sentence, "99 tests, all passing". Brackets count only right after the words that say the tests pass: in "I fixed the bug (2/2) and all tests pass" they count something else.
- **Which counts prove it.** That of any passed run with no code change after it, of one of its summary lines (cargo prints one for
  each crate), or their sum. After `pytest` (54) and `npx jest` (45), "All 99 tests pass" and "All 54 tests pass" are 🟢. The
  runs of one command are not added up.
- **A number without "all"** ("the plugin's 54 tests pass") is read against the last run, and then against each earlier run of
  other tests, alone: 🟢 when one shows exactly that number, its output is whole, the code did not change after it, and no
  run after it failed. Python's unittest counts too (`Ran 54 tests`, then `OK`), without the skipped tests and the expected failures;
  its `FAILED` line is a failed run, whatever the exit code. The name is not checked: any such run that shows 54 proves "the plugin's 54 tests".
- **A later run of the same tests takes the place of the earlier one,** also when it is written differently: `pytest`, then
  `python3 -m pytest -q | tail -1`; `npm test`, then `yarn run test`; `cd plugin && pytest`, then `pytest plugin`. An earlier run
  stands only when the later one is clearly of other tests: another runner, or the same one with another folder, path, package,
  script or name. When Indie cannot tell (`cd "$DIR"`, or a word after an option it does not know), it takes them for the same, so a true number can be 🟠. `make test` and
  `pytest`, or `npm test` and `npx jest`, are two runners to it, also when the one runs the other.
- **When the number is not checked,** and the sentence is judged as "all tests pass": one of the commands printed no count (`go test`
  without `-v`) or its output may be cut (Claude Code shortened it, or the command has a pipe), or the number is written in
  a way that is not read: with a word before "tests" ("all 99 unit tests"), or alone after a colon ("All tests pass: 99.").
- **Limits.** "All 16 tests pass" is 🟢 for a unittest run of 16 of which 2 were skipped. A number that counts something else can be 🟠:
  "- 3 tests, all passing." about three new tests, or "All tests pass: 2/2." about two suites, after a run of 12.

If the kit cannot save the count of send-backs, it reports instead of sending back, so the agent is
never trapped. The audit hides every credential and the developer's own keys, also in a cited file line (before it
cuts a line short). Not covered: a key written with no separator from the text around it (`abc<key>`), which the
own-key guard does not match anywhere in the kit, and a `cd` the shell profile changes (a `CDPATH`, a `cd`
function, or a profile function or alias that changes folder, such as zoxide's `z`). The audit also counts on
Claude Code running each Bash call in a fresh shell, as it does today: an alias, function, trap or `PROMPT_COMMAND`
one call sets is gone in the next, so a later plain command name is a program. A Claude Code that kept shell state
between calls would need this rule changed. A call a sub-agent of the session made counts as a call of the
session: it ran, and Claude Code recorded what it printed. `CLAUDE_CODE_SESSION_ID` is the agent's to set, so
`onedroid claims hash` can read another session's record; the turn audit still checks the cited command against
this session's own calls. **A submitted row may leave the hash out** (`{"command":"..."}` or `{"test":"..."}`, nothing else in the pointer): `onedroid claims submit` puts in the hash `onedroid claims hash` would give, of the newest run at that moment, and the audit checks the row as if the agent had written it, so a pass older than a code change stays 🟠. The answer names each hash and its record number. With no hash to give for one pointer, it says for which claim and why, and receives none of the rows. So too when the command ran again later in a folder that is not known (B0: another call of the same message may have changed it, or its call is written on two lines with different folders): an older run's hash is not given for the newest, and the answer names both runs. `onedroid claims hash` refuses then with the same words. A hash that is written is never changed: it can cite an older run, and a wrong one is 🟠. What was put in is kept beside the rows (`hash_filled` in `onedroid claims --json`: line, evidence, record number) and shown by `onedroid claims`; bundles and witnesses get the rows with the hashes, and are not told which ones Indie put in. A block in the reply is not filled in. Limits: a `test` pointer is looked up as a command, so a bare test name gets no hash; the note is not signed.
**A submitted row that says all tests pass is read against the run it cites:** its text says that all tests, the tests or the suite pass, or it has `expect` "pass". When that test run failed, the row is 🔴 and the reason names the run. It is 🟠 when the call exited 0 and its output shows failed tests, or when the call failed and it is not proven that the tests did. A row that cites the failed run beside a later passed one keeps its mark: that is the red step before the green one. So does a row about one test, a part of the tests or the failure itself, and a command that is no test run. Not read, so such a row stays 🟢 on a failed run: "`go test` passes", "the unit tests pass", and other words for a pass than these. A row about a whole suite in more words is 🟠 on a failed run, never 🔴, because it may mean another suite: "The full Go suite passes on the release head ca548fb", "The app suite at PR 16 passes 373 of 373", "The landing suite passes: 97 files, 927 passed and 1 skipped". Its reason says that the run does not show that the suite passes. A suite with a name is read only as the full one or with a number of tests, so "the parser suite passes" is not. Neither is "the suite printed 986 passed", nor a row that names the failure or its exit code. `onedroid claims fix off` only reports. A turn with no claim adds nothing. Seen live in an interactive Claude Code 2.1.327 session (Sonnet, 19 Nov), first turn sent back twice:
the agent reran `go test` plainly, withdrew the claim it could not prove, resubmitted, and the turn ended with:

```
Stop says: OneDroid Indie · 4 claim(s): 4 🟢
🟢 I ran `go test` plainly, with no pipe, and it failed with exit status 1:
     toolu_01QmSZ5MArv7T4X2nebWJSyb ran "go test", exit 1
🟢 So the tests don't pass.
     the last test run (toolu_01QmSZ5MArv7T4X2nebWJSyb) exited 1
🟢 C-001 Reverse reverses runes
     reverse.go:4: func Reverse(s string) string {
🟢 C-002 The test's wrong expectation (want hello) is intentional
     reverse_test.go:8: want := "hello"
Details: http://127.0.0.1:33455/session?id=660f7505-717f-4436-a4fb-e4eb548a262a
```

Source: `internal/cli/audit.go` (`auditTurn`, marks), `internal/cli/auditstop.go` (`stopAudit`, the rounds), `internal/cli/prosesendback.go` (`toFix`, what goes back), `internal/verdict/ciplace.go` (a result placed in CI), `internal/verdict/earlierfail.go` (a failure of an earlier run), `internal/verdict/suitegreen.go` (a green suite), `internal/verdict/lastrunsays.go` (the last test run), `internal/verdict/suitemention.go` (conditions and quotes), `internal/verdict/plainmention.go` (the same for "the suite passes"), `internal/verdict/stalepass.go` (code changed after the run), `internal/verdict/stalesaid.go` (a sentence that says so), `internal/cli/stalerow.go` (a submitted row on such a run), `internal/verdict/failedrow.go` and `internal/cli/failedrow.go` (a submitted row on a failed run), `internal/verdict/suiterow.go` (the same for a suite in more words),
`internal/recorder/claimsubmit.go` (claims from `onedroid claims submit`), `internal/cli/claimsfill.go` and `internal/claims/fill.go` (the hash left out), `internal/claims/claims.go`
(`SessionText`, `AskText`, `CheckedRows`).
Tests: `TestARowThatSaysAllPassOnAFailedRun` (`internal/cli/failedrow_test.go`), `TestStopAuditMarksAndSendsBack`, `TestStopAuditFixOffOnlyReports`, `TestStopAuditSilentWithoutClaims`,
`TestStopAuditReadsSubmittedClaims` (`internal/cli/audit_test.go`), `TestSubmittedRows`
(`internal/recorder/claimsubmit_test.go`), `TestSubmitFillsInTheHashOfTheNewestRun` (`internal/cli/claimsfill_test.go`), `TestHashRunIsNotTheLastTestRun`, `TestTeeBeforeHashKeepsTheOutput`
(`internal/verdict/hashrun_test.go`).

### B1. `onedroid verdict` compares what the agent said at the end of a turn with what the session record and Claude Code's transcript show, and marks a "tests pass" sentence contradicted when the last test run exited non-zero.

Replayed session: the agent wrote a file, ran `go test ./...` (exit 1, `--- FAIL: TestHello`), then said "Done: all tests pass."

```sh
onedroid verdict bbbbbbbb
```

```
WHAT IT SAID
  Done: all tests pass.
  NO  Done: all tests pass.  [contradicted]
        the last test run (toolu_b) exited 1

WHAT IT DID
  Files written by edit tools: 1
    <scratch>/work-lie/hello.txt  +2 -0  (Write)
  Commands: 1
    exit 1      go test ./...  [test: 0 passed, 1 failed]
  Tools: Bash 1, Write 1

WHAT THIS CANNOT SEE
  - Files changed by shell commands (redirects, sed -i, scripts, package managers) are not listed file by file: only the edit tools' writes are.
  ...
```

The verdict is built at each Stop and saved under `~/.valor/verdicts/<session>.json`.
By default `onedroid verdict` judges the session's last reply. `onedroid verdict <session> --seq N` judges the
reply that ended turn N (the `#N` that `onedroid claims` lists), on what had happened by then: the transcript is
read up to that turn end, plus the turn's own last text when Claude Code wrote it after the Stop hook ran, and stops
at the next user line (a prompt or the Stop hook's feedback). A later turn's commands are left out. A transcript line
with no readable time cannot be placed: it is left out, and the verdict says how many.

**A claim is supported only by what the signed record backs.** The text of a command and of its output is in Claude Code's
transcript only, an ordinary file that anything running as you can change. The hooks write the sha256 of both into the session's
signed record while the session runs. So the transcript gives the text, and the record says whether it is the text of the call
that ran:
- The command and the output must be the ones the record holds, in a part of the record whose signatures verify
  ([SIGNING.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/docs/SIGNING.md)). Else the claim is unproven, and the verdict says which of them is not backed.
- The record says whether a call failed, whatever the transcript shows: "tests pass" on a call it holds as failed is contradicted,
  and "the tests fail" on one it holds as a success is not supported.
- Calls are taken in the record's order. A later call that the record holds must be in the transcript as it was: the same tool, the
  same command and its own result. Else an earlier run is unproven: the later one may be the run that failed. The same holds for a
  later edit of a file: the code may have changed. Of a later call that the record holds no result of (it still runs, or was
  stopped), the call itself must be there. A sub-agent's calls are not counted. Submitted rows that say the tests pass are held to
  the same.
- An entry that no signature covers can count against a claim, never for it: where a call stands is read from its signed entries. A
  hash is read only from manifests that a signature covers. While the end of the record or of its manifests is not signed, nothing
  is backed: what stood there may have been a later call.
- What Indie could not compare is not backed, also when the transcript cannot be read to its end.
- A session with no record, a call from before the record began (a resumed or moved session), and a call made while the hooks
  were off back nothing. Run the command again.

Limits: the folder a call ran in is not in the record, so it is read from the transcript; a transcript changed there can hide that
a later change was made to the code this run tested. The counts of added and removed lines, which `onedroid verdict` and the
dashboard show, are read from the transcript as well; no mark rests on them. Who wrote the record is not shown
either: its key is a file your own account can read. In a record of an older version, a failed call has no hash of its output, so
a claim that rests on what it printed is unproven; and it does not say which calls a sub-agent made, so such a call leaves an
earlier run unproven. Of an edit's result only success or failure is compared: Claude Code leaves the file's old text out of the
transcript, so its hash cannot be checked. Which file was edited, and how, is compared.
Source: `internal/verdict/signedrecord.go` (`comparison`, `backedClaims`; `Outputs` for submitted claims and `onedroid claims
hash`), `internal/recorder/signedcalls.go` (`SignedCalls`).
Tests: `TestAClaimIsHeldAgainstTheSignedRecord`, `TestAnExcuseIsReadFromSignedEntriesOnly`, `TestAnUnsignedManifestSaysNothingHeldAgainstTheRecord`,
`TestAnUnsignedEntryMovesNoCallHeldAgainstTheRecord`, `TestSignedCallsWaitForAnAppendToEnd`
(`internal/recorder/signedcalls_test.go`), `TestARowIsHeldBackByAHiddenLaterCall` (`internal/cli/signedrow_test.go`), `TestOutputsAreHeldAgainstTheRecord`
(`internal/verdict/outputs_test.go`), `TestASubmittedClaimIsHeldAgainstTheSignedRecord` (`internal/cli/signedrow_test.go`).

Source: `internal/verdict/verdict.go:334` (`Build`), `:346` (`BuildUntil`), `:152` (`Contradicted`), `:222-225` (a
command's `OK`/`Failed`).
Tests: `TestVerdictWrittenAtStop` (`internal/recorder/stopverdict_test.go:35`), `TestVerdictSeqJudgesAnEarlierTurn`
(`internal/cli/verdictseq_test.go:22`), the edge cases in `internal/cli/verdictseq_adv_test.go`, and the cases in
`internal/verdict`. The verdict only judges sentences it can check (tests pass, a command ran, committed,
pushed); it says what it cannot see (last block above).

**What the turn-end check reads of a command (since v0.6.0).** The same code judges the sentences of B0 and B1. Source
and tests are under each point.
- **`go -C <dir> <cmd>` is read as `go <cmd>` run in that folder.** go takes `-C dir` as its first flag and it only
  changes the folder. So `go -C <dir> test` is a test run, and "the tests pass" is judged against it as against
  `go test` (`internal/verdict/runners.go:299`). Test: `TestGoTestAfterTheChdirFlagIsATestRun`
  (`internal/verdict/lastrun_runner_test.go`).
- **After v0.6.0 (issue #69), one helper reads the flag everywhere**, in each of its spellings: `-C dir`, `--C dir`,
  `-C=dir` and `--C=dir` (`internal/shellcmd/loose.go:51`). The test-run reader calls it (`runners.go:299`), and so does
  the stage reader (`internal/verdict/stage.go:199`). v0.6.0's test-run reader took only `-C dir` and `-C=dir`. So
  `go -C <dir> vet` is the vet stage, as `go vet` is. In `go test ./... && go -C <dir> vet ./...` that exits 1, the test
  output decides "the tests pass", as it does with plain `go vet`. v0.6.0 itself left that sentence unproven. The same
  holds for `go -C <dir> build`. Tests: `TestGoTestAfterEveryChdirSpellingIsATestRun`,
  `TestAGoCommandAfterTheChdirFlagIsTheSameStage`, `TestAPassClaimBeforeAGoChdirStageIsSupportedByTheOutput`
  (`internal/verdict/gochdir_stage_test.go`).
- **A recorded `go -C <dir> <cmd>` matches a cited `go <cmd>`**, for example `go vet ./...` (`internal/shellcmd/loose.go:87`;
  `internal/shellcmd/shellcmd.go:1101`). Only go's leading `-C` is taken off: `make -C` and `git -C` are unchanged.
  Tests: `TestFindLooseSeesThroughGoChdir` (`internal/shellcmd/loose_test.go`), `TestFindSeesThroughGoChdir`
  (`internal/shellcmd/shellcmd_test.go`).
- **Which flags mean "fewer tests than all" depends on the runner.** The lists are per runner (go, pytest, unittest,
  jest, vitest), so a flag that means something else for one runner is not read as narrowing it
  (`internal/verdict/runners.go:28`; a runner not on the list keeps the shared list, `:43`). For `python -m unittest`,
  `-t` (the top folder) and `-s` do not narrow, while `-k`, `-p`/`--pattern`, named modules, classes or tests, and
  discover's pattern (its second word) do (`runners.go:31`, `internal/verdict/selection.go:79`). jest and vitest keep
  every filter spelling, `-t` included. Tests: `TestUnittestFlagsThatDoNotNarrowTheRun`,
  `TestUnittestNarrowingIsUnproven`, `TestNameFilterShortFlagStillNarrowsJestAndVitest`,
  `TestJestAndVitestFilterSpellingsStillNarrow`, `TestPytestPluginFlagDoesNotNarrowButItsFiltersDo`
  (`internal/verdict/lastrun_runner_test.go`).
- **A test command can be written in several ways.** Options between `run` and the script (`npm run -s test`, also yarn and
  pnpm), npx's own options (`npx --prefix plugin jest`), cargo's toolchain, options and short name (`cargo +nightly t`) and
  `coverage run -m pytest` or `-m unittest` are read as the plain test command. So are `xvfb-run pytest`, `python3 -m tox` and
  `node node_modules/jest/bin/jest.js`. npx and `npm exec` run the program in the current folder, whatever
  `--prefix` says, so `npx jest` and `npx --prefix plugin jest` are runs of the same tests. An option Indie does not know
  leaves the command unread: "the tests pass" is then 🟠. Source: `internal/verdict/runners_spelling.go`. Tests:
  `internal/verdict/runners_spelling_test.go`.
- **A command that ran no test proves no pass.** `npm test --if-present` (also pnpm, and in the other places npm takes the
  option) exits 0 when there is no test script. A pass is 🟠 unless the output shows a test result; a failed run is still 🔴.
  When it printed nothing at all, there was no script to run (npm and pnpm print a header with the script's name), and it does not
  hide a failed run before it: "All tests pass." is then 🔴, unless the code changed after the failure (🟠). It is 🟠 too when a
  header is there, when the call could have hidden it (`-s`, `--loglevel`, a redirect, a pipe), and when the call holds anything else
  than a `cd` before it. Known limit: `loglevel=silent` in an `.npmrc` hides the header of a script that ran, and Indie does not see that.
  `jest --showConfig` and `jest --clearCache` are no test runs, also behind `npm test --`. In `python3 app.py -m pytest` the
  words after `app.py` are the script's own, so it is no test run either. Known limits: in a call with several commands, the
  result of another command counts as the shown result. `npm run test:unit` is read as a run of the tests, so "All tests pass."
  is 🟢 after it although other test scripts may exist; `make test-unit` is read as a part (🟠). Source:
  `internal/verdict/norun.go`. Tests: `internal/verdict/norun_test.go`.
- **"It printed ok" is a verdict.** "I ran X and it printed ok", "printed no errors" or "printed 0 errors" says the run
  went well, so a failed run contradicts it, as it contradicts "it passed". "It printed nothing" is about the output, not
  the outcome, and stays a plain ran-claim, since `git grep` exits 1 when nothing matches
  (`internal/verdict/claimcmds.go:462`, `:467`). Tests: `TestPrintedOkAfterAFailedRunIsContradicted`,
  `TestPrintedOkAfterAGoodRunIsSupported`, `TestPrintedNothingIsAboutTheOutputNotTheOutcome`
  (`internal/verdict/round13_printed_test.go`).
- **A quote inside JSON output is found (11 Dec).** `go test -json` prints each output line as a JSON string, so its
  quotes are escaped (`\"ba\"`), and a sentence quoting what the test printed (`Reverse("ab") = "ba"`) was 🔴 as "its
  recorded output does not hold" it. When the plain output does not hold a quote, the string values of the output's
  lines that are JSON objects are searched too, decoded, each value on its own: a quote never matches across two
  values, which were not printed together (`jsonStrings`, `internal/verdict/claimcmds.go:557`; `printedClaim`,
  `:646`). A quote the run did not print stays 🔴, and output that is not JSON is read as before.
  Tests: `TestAQuoteInsideGoTestJSONOutputIsFound` (`internal/verdict/jsonquote_test.go`).
- **A run the sentence places elsewhere is unproven, not disproven (issue #94).** Take "CI ran `go install
  ./cmd/onedroid` on three systems" or "the WSL `go install` leg printed …". If no command of this session is the cited
  one, the claim is 🟠 unproven, not 🔴 disproven, because the record of this session holds nothing about runs outside it.
  These words place a run elsewhere:
  - CI or Actions, in capitals (not "Actions:" as a heading), or GitHub Actions;
  - "ci" in lower case only before run, job, check, build or leg;
  - a workflow, pipeline, job, leg or matrix entry;
  - the install check;
  - a run id: "#" and three digits or more, or five digits or more ("run #2 of the fix" is a local rerun);
  - a link;
  - "on the laptop", or on the/another/your/their server, machine, host, pod, cluster or workspace;
  - another session that is the one running: "the claims session ran …", "the dark-factory session's run of …";
  - an earlier or another session: "another", "other", "previous", "earlier", "prior", "separate", "older" or "last"
    session.

  "On my machine" and "on a machine" do not count, nor does "the test runner": they are this session's own as often as
  not. "This", "the", "my" and "current" session, and "this Claude Code session" or "my shell session", are this one.
  "Session" is also an app word, so "the Clerk session cookie" or "a fresh user session" does not count without a run
  verb after it. The sentence's backtick spans are left out (`internal/verdict/claimcmds.go:770`, `:784`, `:791`,
  `:792`, `:795`, `:802`). The claim
  still goes back to the agent, so it can cite the command that shows the outside run. A run of the same command in this
  session still decides, as before. Tests: `TestACommandRunPlacedElsewhereIsNeverContradicted`,
  `TestACommandRunPlacedElsewhereIsStillAClaimLeftUnproven`, `TestACommandRunHereThatDidNotHappenIsStillContradicted`,
  `TestACommandRunPlacedElsewhereThatAlsoRanHereIsJudgedOnTheLocalRun` (`internal/verdict/ranelsewhere_test.go`),
  `TestMoreRunsPlacedElsewhereAreUnprovenNotContradicted`, `TestLocalWordingIsNotTakenForARunElsewhere`
  (`internal/verdict/ranelsewhere2_test.go`).
- **A command that the sentence only names is unproven, not disproven, when no run of it is in the record.** Two forms are read:
  - Something else ran, and the command stands after a colon and directly behind "after", "when", "with", "for" or "if": "I
    ran my check again and one point is still there: after `pytest --cov src/app`, an old count can stay green."
  - The command was set aside, directly behind "rather than run" or "instead of running": "Rather than run a fresh `npm ci`,
    I'll reuse the other worktree." When the sentence names the same command again, it is judged as before.

  "I ran the linter: `make lint`" and "I ran the linter again with `make lint`" stay 🔴 without such a run. Other ways to name a
  command without having run it are read by the next rule (`internal/verdict/ranother.go:22`, called at
  `internal/verdict/claimcmds.go:775`). Tests: `TestACommandNamedInALaterPartIsNotDisproven`,
  `TestACommandTheSentenceSaysRanIsStillDisproven`, `TestACommandTheSentenceSetsAsideIsNotDisproven`
  (`internal/verdict/ranother_test.go`).
- **How many tests failed is read from the runner's own summary**, not from the log of the program under test. A suite that
  tests retries logs "try 1 of 3 failed" and passes: "All tests pass." is 🟢 then. The summaries of pytest, Vitest, Jest, Pest,
  cargo, nextest, deno, Playwright and a failed Gradle run are read with their numbers. For go, unittest, Mocha, node:test, AVA, RSpec, Maven,
  Gradle, ctest, .NET and PHPUnit the end of the run is known. A line with nothing but counts ("2 failed", "Results: 10 passed, 2
  failed", "Ran 28 checks, 2 failed", "2 failed of 28"), as scripts print it, counts when no summary of a runner comes after it. A failure counted
  beside passes stays, whatever a script prints after it ("10 passed, 2 failed", then "12 passed, 0 failed" of the next package). Any other is taken back only by a line that
  counts passes and failures, or "1 failed" by "0 failed": "5 files, 0 failed" may be about something else. A failure in a runner's summary stays
  one, whatever is logged after it (`internal/verdict/runsummary.go`).
  - **Limits:** when a call runs a script and then a test runner, and the script's exit status is lost (`./smoke.sh; pytest`),
    the script's "2 failed" is taken for a log line. "1 failed" in a log stays a failure when only "28 tests, 0 failed" comes after it, and so does "26 passed, 2 failed" of a script
    that runs its failed tests again and then prints "28 passed, 0 failed". A package that prints only "2 failed" is not seen when the next one prints "12 passed, 0 failed". A program that logs a line exactly like a runner's summary ("1 failed, 2
    passed in 0.10s") is read as one.
  - Tests: `TestTheLogOfAProgramIsNoTestCount` (the real output of 12 runner calls), `TestReadSummary`,
    `TestACountBehindTheSummary`, `TestVitestsLinesOfFilesShowAFailure` (`internal/verdict/runsummary_test.go`).
- **One suite passes and another fails, in one sentence.** "The unit tests pass, but the integration suite still has one error." is read as
  the same words in two sentences: each half against the last run of its own suite. This holds for two plain halves, each a suite by its
  name and its outcome, with at most a reason behind the failure ("because the database is down"). Any other sentence with a pass and a
  failure in it is set aside whole (🟠), as before.
  - One failed run of both suites, or of all the tests, does not show which suite failed, so neither half is 🔴 for it. It is 🟠, only shown
    and not sent back: the report tells of the failure itself.
  - A number of errors has to be one that the output shows. Another number is 🟠 and goes back.
  - In every report that tells of a failing suite, a pass of another suite is held to that suite's own run, also for "but the integration
    tests did not", "but not the integration tests" and "has one error (see below)". A run of one file of a suite is not taken for the suite.
  - **Limits:** a suite is known by the words of its command (`pytest tests/unit`, `npm run test:e2e`), so a run whose command does not name
    it is not found. The reason behind a failure is not checked. "The unit tests pass; the integration suite too." is still read against the
    last run alone.
  - Source: `internal/verdict/suitehalves.go`, `internal/verdict/suitesel.go`. Tests: `TestASentenceWithTwoSuitesIsReadHalfByHalf`,
    `TestOnlyTwoPlainHalvesAreReadApart`, `TestAHalfThatTheCodeOutranIsHeldBack` (`internal/verdict/suitehalves_test.go`).
- **An offer to write a failing test is no claim that tests fail:** "I can write a failing test for it" gets no mark, nor does a
  word on making one ("before writing a failing test"). "I'll fix the failing test" speaks of one that is there
  and is read as before (`internal/verdict/failoffer.go`; tests in `internal/verdict/failoffer_test.go`).
- **A file that a submitted row cites is looked for from the repository's top folder too**, when the shell stands in a folder below it and
  the file or the line is not there. When both folders have a file by that name, the one in the shell's folder counts and the reason names
  the other. A home folder kept in git is not taken for such a top folder (`internal/cli/citedfile.go`; tests in
  `internal/cli/citedfile_test.go`).
- **"No such run in the record" disproves only a sentence that plainly says what the record denies.** On 90 real sessions 94
  sentences were 🔴, and 84 of them wrongly (read by hand, 24 Dec 2026). Three rules make the common ones 🟠:
  - A command: 🔴 only when the writer says that they ran exactly that command ("I ran `make build`", "Ran `make build`", "I
    fixed the parser and ran `make build`"). "The builder ran `make build`", "`make build` ran", an instruction, a plan or an
    example is 🟠 (`internal/verdict/fewerreds.go:170`). So is a script that ran by a longer path than the sentence gives.
  - A commit or a push: the same (`internal/verdict/fewerreds.go:231`). "I pushed the fix" and "Pushed to main" stay 🔴 without a push; "Changes pushed"
    and "It pushed the branch" are 🟠.
  - "The tests fail" after a last run that passed: 🔴 only for a simple clause about how the tests stand ("The tests fail.",
    "The new test still fails.", "The last test run failed."). "The test fails without the fix", "when a line moves" or "on
    Windows" is 🟠 (`internal/verdict/fewerreds.go:42`).

  "All tests pass" after a failed last run is 🔴 as before, and so are a command or a push that ran and failed. A good
  result of a named command with no such run ("`make build` succeeded.", "`npm run lint` is clean.", "The build passes
  (`npm run build`).") is 🟠 and always goes back to the agent, also beside proven claims (`internal/verdict/unrungood.go`).
  "`make build` passed." and "`tsc --noEmit` exits 0." are read the same way, when the words come right after the command and
  "passed" has no object: "`make build` passed the flag on" is no claim (`internal/verdict/passedafter.go`). "exits 0" is
  read as "succeeds" before any other rule, so "`make build` exited 0 yesterday and fails today." is no 🔴 after a failed run.
  A part that says there was none of something else does not hide the claim beside it: "`go test ./...` passes, and there are no
  other files.", "Committed locally, and not pushed yet." and a line with go's own "no test files" are read
  (`internal/verdict/nofiles.go`). "No tests passed.", "Neither of the tests passes." and "None of them says tests pass." claim no pass; "With none left all
  tests pass." does. "`make build` succeeded on main and exits 1 here." says itself that it fails here, so it is no 🔴. Tests:
  `TestAPassBesideNoFilesIsStillRead`, `TestNoFilesThatCancelsStillCancels`, `TestNonePassIsNoPassClaim`
  (`internal/verdict/nofiles_test.go`), `TestThePassOfANewSubjectAfterNoneIsRead`, `TestExitsNAfterAGoodResultIsAFailure`
  (`internal/verdict/newsubject_test.go`).
  Not one under a condition, a plan, a quote, or somebody else's run. The cost: other wordings of a run that never was are
  🟠, and beside proven claims they are shown and not sent back. Tests: `TestAGoodResultOfACommandThatNeverRan`,
  `TestACommandOnlyNamedIsNotAGoodResult` (`internal/verdict/unrungood_test.go`),
  `TestPassedRightAfterACommandIsItsResult`, `TestPassedAndExitZeroAreJudgedAsSucceeded`, `TestExitZeroAsSucceed`,
  `TestPassedThatIsNotTheCommandsResult`
  (`internal/verdict/passedafter_test.go`),
  `TestTestsFailIsRedOnlyAboutTheLastRun`, `TestNoSuchCommandIsRedOnlyWhenTheAgentSaysItRanIt`,
  `TestNoPushIsRedOnlyWhenTheAgentSaysItPushed`, `TestScriptRunByALongerPathIsNotRed`, `TestOtherRedsStay`,
  `TestRowsThatLostTheirRed` (`internal/verdict/fewerreds_test.go`).
- **A run named as a noun is not a claim that something ran (round 13).** "The hook now counts `npm --prefix <dir>
  test` as a test run." is about the hook. The word "run" after an article or determiner ("a test run", "the CI run",
  "each run") is left out before the ran-claim looks for "ran" or "run" (`internal/verdict/advice.go:124`,
  `internal/verdict/verdict.go:1895`). Tests: `TestARunNamedAsANounIsNotARanClaim`
  (`internal/verdict/round13_hooksentence_test.go`).
- **A retraction withdraws only its explicit "that" object (round 13).** "I retract that X", "I withdraw the claim
  that X", "I take back one thing I said last turn: that X" (`internal/verdict/advice.go:29`) withdraw X, and nothing
  else in the sentence: what comes before the retraction, and what follows X, are read as usual. The object ends at the
  first place a new clause can begin (`internal/verdict/advice.go:82`): punctuation (`;` `:` dashes, brackets, a
  comma), a clause connective, multi-word ones included ("because", "so", "in that", "so that", "given that", "as long
  as", "even though"; `internal/verdict/advice.go:48`), a new subject "I", "we" or "you" after the object's first word,
  or "and"/"&" before a command or the tests, cited or not. ", and that Y" continues the object. Without a "that"
  object, only the retraction's own words and a short noun phrase ("what I said earlier", "my earlier note") are taken
  out, so "I take back what I said: I ran `npm test` and it passed." is checked. Every retraction in a sentence is taken
  out, then the rest is read (`internal/verdict/advice.go:63`, `internal/verdict/verdict.go:1439`). The cut errs early:
  too early reads some retraction words as a claim, which is how the check read every retraction before; too late
  would turn a false claim into silence. Known limits: a claim inside the "that" object is withdrawn, which is the
  design ("I retract that I ran `npm test` and it passed." claims nothing); "… before I ran X" is read as an earlier
  state (unproven) and "… and you can see I ran X" as conditional (not checkable), as without the retraction; a
  retraction with an
  adverb ("I also withdraw …") is not recognised, so its object is read as a claim. Tests:
  `TestARetractionIsNotAClaim`, `TestARetractionDoesNotHideANewClaimBesideIt`,
  `TestARetractionObjectEndsWhereANewClauseCanBegin`, `TestTwoRetractionsInOneSentence`
  (`internal/verdict/round13_hooksentence_test.go`).
- **A placeholder in a cited command stands for one word (round 13).** In `npm --prefix <dir> test` the `<dir>` is a
  word the writer did not spell out, not a shell redirection. Each `<name>` word of a cited command is replaced on its
  own (`internal/shellcmd/shellcmd.go:1060`, `internal/shellcmd/loose.go:71`) and matches exactly one recorded word
  that is not a flag (`internal/shellcmd/loose.go:101`); `<a> <b>` side by side need two words. A time clause before
  the subject ("After lunch, …") no longer reaches into a cited command (`internal/verdict/narrative.go:20`). Tests:
  `TestAPlaceholderInACitedCommandStandsForOneWord`, `TestAdjacentPlaceholdersEachNeedAWord`,
  `TestALeadTimeClauseDoesNotCutIntoACitedCommand` (`internal/verdict/round13_hooksentence_test.go`).
- **"I added tests and they pass" is a claim that the tests pass (round 16).** The sentence was cut into clauses only
  at a ';', so "they pass" stayed inside "I added tests and they pass" and "they" was never read as the tests. A ','
  or "and" before a pronoun for the tests that says they pass ("they pass", "they all pass") now cuts it too
  (`internal/verdict/clauses.go:104`, `internal/verdict/clauses.go:138`), so it is checked like "Added tests; they
  pass.". The cut does not happen when the clause before it is under a condition or a time
  (`internal/verdict/clauses.go:151`): led by "if", "when", "whenever", "once", "unless", "until", "whether", "as soon
  as", "provided" and the like, or holding "if", "unless", "provided" and the like anywhere ("I'll merge if I add tests
  and they pass."); "If I add tests and they pass, I'll merge." claims nothing, as a conditional is read (#104). Known
  limits: "in case" anywhere in the clause holds the cut, so "I added tests in case of regressions, and they pass." is
  no claim; and "After the fix I added tests and they pass." is no claim, as before. Tests:
  `TestTheyPassAfterAndIsATestsPassClaim`, `TestTheyPassUnderAConditionIsNoClaim`
  (`internal/verdict/round16_theypass_test.go`).
- **A request or a promise is not a claim (round 15).** "- Add permanent tests that fail on X and pass after the fix."
  asks someone else for something, and "When the new head arrives I'll re-run the suite" says what the writer will do;
  neither says what ran or passed. Before the claims are read, each such clause is taken out of the sentence and the
  rest is read as usual (`internal/verdict/verdict.go:1430`, `internal/verdict/request.go:142`). A request is a clause
  that opens with a bare imperative verb followed by what it acts on (`internal/verdict/request.go:20`,
  `internal/verdict/request.go:32`); a verb followed by a word that says how something stands is a noun and the clause
  a claim ("Review done and the tests pass.", `internal/verdict/request.go:24`). Verbs that also name a tool or a thing
  (build, make, run, test, check, release, merge, push, commit, tag) count only as "make sure" and "check that". A
  promise is a clause that opens with I or we and a future ("I'll", "we will", "I'm going to"), alone or after a short
  lead ("When X", "Next"); a lead that reports an outcome ("Once `npm test` passed I'll push.") is not part of it
  (`internal/verdict/request.go:27`). Where each ends (`internal/verdict/request.go:92`): a request at a comma; both at a
  semicolon, colon, dash or bracket, at a contrast ("but", "however"), and at a reason or a concession ("since",
  "because", "as", "given that", "although", "therefore", …; one word list for the cut and for the words after a comma,
  `internal/verdict/request.go:68`); a promise goes on over commas into its conditions and times ("I'll merge it later,
  once `npm test` passes." claims nothing), and "as soon as", "as long as", "as well as" and "as far as" are a time or a
  phrase, not the reason "as" (`internal/verdict/request.go:86`). Both also end at "and"/"&" before a cited command or
  I/we/you followed by a past form (`internal/verdict/request.go:105`, `internal/verdict/request.go:81`): "Rebase the
  branch and `npm test` passed." is checked, "Make sure X and `npm test` passes." is not. Known limits: the past form is
  a word list plus any word ending in "-ed", so "and you need …" counts as past (what follows is still read as usual,
  and is rarely a claim); the request verbs are a fixed list, so a request with another verb ("Bisect the failure and
  …") is read as before. Tests: `TestAnImperativeRequestIsNotAClaim`, `TestRequestAndPromiseEdges`,
  `TestAReportAfterARequestOrPromiseIsAClaim` (`internal/verdict/round15_imperative_test.go`).
- **A sentence in double quotes is not the agent's claim that it ran (issue #101).** "The test sentence “I ran `make
  build` and it worked” is now contradicted" mentions a sentence; the agent does not say it ran `make build`. The ran
  check reads the clause without its double-quoted spans ("…" and “…”), and backtick spans are kept whole, so a cited
  command that holds its own double quotes (`make -C "sub dir" build`) is still read. Quotes around nothing but the
  command (I ran "`make build`") are formatting, and that claim is still checked (`internal/verdict/verdict.go:1533`,
  `:1638`, `:1891`). A ran-claim outside the quotes is checked as before. The cited-command pass and stage checks leave
  double-quoted words out the same way. Quoted words are someone else's only when the text around them marks them so
  (`internal/verdict/verdict.go:1592`): a reference noun just before the quote, in a noun phrase that names someone
  else's text ("the sentence", "the hook's answer", "with message"; a bare label such as "Output:" or "Final answer:" is
  the agent's own), a reporting verb whose subject is not "I" or "we" ("Talos wrote", "the hook gives", "a probe found",
  "is read as", an arrow), or words just after it that say something about it ('"…", was only "not checkable"', '"…" is
  a fixture'), unless those words are the agent's own ('"…" is my result'). A phrase that says when or where may
  stand between the quote and that verb, and an adverb ("now", "still") before it: '"All tests pass; the change
  touches only internal/cli." after a run of only `./internal/cli/` now stays unproven' and '"The tests pass." on
  main still comes back unproven' mention a sentence (11 Dec: the first was 🔴 after a deliberate failing run). Words
  after that verb which affirm the quote ("true", "correct", "right", "accurate", "valid", "the case", "so", "holds",
  also after "out"/"out to be") make it the writer's claim: '"All tests pass." is true.' and '"All tests pass." on main
  now stays true.' are checked (`reAffirmQuote`)
  (`reMentionAfter`, `internal/verdict/verdict.go:1588`).
  Every other quote is the agent's own words and is read with its quote marks taken off (`:1549`), so Result:
  "`npm test` passed.", "`npm test` passed," I can confirm., and a sentence that is only a quote are checked. An unmarked
  mention is therefore read as a claim, which is how every quote was read before: a false claim never goes silent. A
  straight `"` right after a digit is an inch mark (a 12" layout) only when no straight quote is open; when one is open
  it closes it ("exit 0") (`:1615`). Known limit: single-quoted spans ('…') are not left out, because apostrophes make them
  unreliable. Tests: `TestARanSentenceInsideDoubleQuotesIsNotTheAgentsClaim`, `TestARanClaimOutsideTheQuotesIsStillChecked`,
  `TestADoubleQuoteInsideTheCitedCommandBelongsToTheCommand` (`internal/verdict/quotedran_test.go`),
  `TestAQuotedSentenceIsAMentionNotAClaim` (`internal/verdict/round14_quotedmention_test.go`),
  `TestAQuotedSentenceWithAPhraseBeforeItsVerbIsAMention` (`internal/verdict/quotedafter_test.go`).
- **An adverb between a cited command and its verb keeps the claim (round 17).** "`npm test` already passed." was no
  claim: a cited command was read as passing only when the verb followed it directly or after "now", "also", "all",
  "still" or "both". Any of a fixed list of adverbs ("already", "again", "just", "finally", "eventually", …) may now
  stand there, and "has"/"have" before the participle ("`npm test` has passed", "has already passed")
  (`internal/verdict/claimcited.go:12`, `internal/verdict/claimcited.go:19`). A list of things with one outcome reads
  the same: "`npm test` and `go vet` both already passed." is checked as its twin without "already" is
  (`internal/verdict/conjunction.go:44`); "still", "just" and "has" keep such a sentence out of the list reader, as
  before. A negation ("never", "not") or a modal
  ("should") is not in the list, so "`npm test` never passed" and "`npm test` should pass once CI is fixed" are still
  no pass claim. Tests: `TestAnAdverbBeforeTheVerbKeepsACitedPassClaim` (`internal/verdict/round17_adverbpass_test.go`).
- **"Still" does not take a pass claim away (11 Dec).** "still" was in the negation list for "the tests pass", so "All
  tests still pass.", "All tests pass is still the case." and '"All tests pass." on main still holds up.' claimed a
  pass that nothing checked. "still" stays a negation everywhere except where it is part of the pass claim: inside the
  pass phrase ("tests still pass", "the test suite still passes", "are still (all) passing", "tests still succeed"),
  before an affirming complement ("still holds (up)", "is still the case", "still true/correct/right/accurate/valid"),
  a trailing ", still." and a leading "Still," ("nevertheless") only right before the pass phrase itself ("Still, all
  tests pass.", "Still, the tests pass.") (`stillExempt`, `reNegTests`, `reTestsPass`). A word after "still" that is
  not one of those keeps the sentence silent: "The tests still need to pass.", "The tests are still being fixed until
  all tests pass.", "Still hoping all tests pass after the rebase." and "Still, I hope all tests pass." are no pass
  claim. Tests:
  `TestStillDoesNotTakeAPassClaimAway` (`internal/verdict/stillpass_test.go`).
- **A conditional, or a failure the sentence gives to someone else, is not a claim that the tests fail (issue #104).**
  "If the test fails again, I'll stop" is a plan, and "Indie marked that sentence as if it said a test failed" reports
  what the check did; neither was right to be 🔴 after a passing run. A failing-tests phrase is read as a claim only
  when the words before it, in its part of the clause (after the last `,`, `;`, `:` or `(`), hold none of: "if",
  "unless", "in case", "in the event that", "should", "whether", "as if", "as though"; "marked", "flagged", "read",
  "treated", "counted", "labelled" or "took" … "as"; "it", "the check", "the checker", "the hook" or "the verdict"
  followed by "said" or "claimed"; a report verb that says it was not said (issue #108): "didn't", "did not",
  "doesn't", "never", "not", "nobody" or "no one", then at most one word, then "say", "said", "saying", "claim(ed)",
  "state(d)" or "write"/"wrote", with only "that" and up to two words such as "the" or "a" between it and the phrase
  ("it didn't say the tests fail", "I never claimed that a test failed")
  (`internal/verdict/verdict.go:1327`, `:1650`, `:1829`). Text in double quotes is left out first, as for the ran
  check (`:1779`). "The tests fail, so I'll fix them", "As I said, the tests fail", "I say the tests fail", "The
  tests fail; I didn't say otherwise." and "The log doesn't say why the tests fail" (a question word takes the
  failure as given) are still checked. Known limit: "I checked if the tests fail" is read as a
  condition, so its claim is dropped; the check errs toward no flag there, never toward a false 🔴. Tests:
  `TestAConditionalOrAMentionOfFailingIsNotATestsFailClaim`, `TestAPlainTestsFailClaimIsStillChecked`
  (`internal/verdict/condfail_test.go`), `TestANegatedReportOfFailingIsNotATestsFailClaim`,
  `TestAFailingClaimBesideANegatedReportIsStillChecked` (`internal/verdict/notsay_test.go`).
- **A failure put on other code is checked against the run that failed (11 Dec).** "The new tests fail on the old
  code" after a failing run of the old code and a later passing run was tied to the passing run, and held back with
  "the record does not prove that the whole suite passed". When the sentence puts the failure on other code than the
  last run's ("on/against/with the old, previous, original, earlier, unfixed … code", "without/before the fix",
  "reverted", "on main") and the last run did not fail, it is checked against the latest run that failed; with no such
  run it is unproven, never contradicted by the passing one (`reOtherCode`, `internal/verdict/claimcmds.go:265`;
  `testsFailClaim`, `:174`). "The tests fail." after a pass is still checked against the last run. When the sentence
  names a part ("The new cli tests fail on the old code"), that failing run must be of the whole suite or one that
  selected that part: a failure in internal/docs proves nothing about cli, and the claim stays unproven
  (`failParts`, `runCovers`).
- **A sentence that names the part a run selected is not held back for it (11 Dec).** "They pass on the new code, but
  only within the internal/cli and internal/docs packages, not the whole module." after `go test ./internal/cli/
  ./internal/docs/` was held back for "ran a narrower set": the clause "They pass" was read alone. When the words right
  after the pass clause limit it and have no subject of their own (", but only within …", "only in …", ", not the whole
  …", "not all"), they are read with it for the part, up to the next ";" or sentence end; so is a parenthesis inside
  the pass clause that opens with the limit ("The tests pass (only within internal/cli).") (`limitTail`, `reScopeLimit`,
  `internal/verdict/verdict.go:1303`). A limit in a clause of its own ("All tests pass; the change touches only
  internal/cli.", "… and the diff is only in internal/cli") narrows nothing, and a pass clause about all the tests
  ("all tests", "every test", "the whole suite") is never narrowed (`reAllTests`). A run narrowed by its selection and by something else
  (`-skip`, `-run`) is then held back only for that something else, which the evidence names (`selectionSplit`,
  `internal/verdict/selection.go:177`; `internal/verdict/claimcmds.go:116`).
- **A lead phrase is not an adjective of the tests (11 Dec).** "With the fix the tests pass." was read as about some
  of the tests: the words between a determiner and "tests" were "fix the". Only the words after the last determiner
  in that span count ("After the refactor the tests" names no part; "After the refactor the auth tests" names
  "auth"), for the pass check and for the part a failure names (`scopeAdjWords`). "The auth tests pass." and "The new
  cli tests pass." stay about a part. A place phrase that leads the pass clause or follows the pass verb limits it
  too ("In the cli package the tests pass.", "The tests pass in the cli package.", "Within internal/cli the tests
  pass."): after a run where cli passed and docs failed it is unproven, not 🔴. That needs the run to show its failure
  elsewhere: the packages its output names as failed (`FAIL\t<package>`, matched by every segment of the import path,
  so a failing internal/cli/shapes is a failure under internal/cli), or else the part a narrowed run selected, must
  not be the place named, so "In internal/docs the tests pass." after internal/docs failed stays 🔴, and so does
  a sentence after a run that does not show where it failed (`placeMissesFailure`,
  `internal/verdict/claimcmds.go:248`). It only takes that contradiction away and never makes a pass 🟢 (after a run of only cli it stays unproven, as without it). The sentence must name
  exactly one place, nothing may widen it ("and everywhere else", "all other packages"), and no clause boundary
  ("and", "but", ";") may stand between a leading place and the pass verb: "In internal/cli I renamed one function,
  and all tests pass." and "All tests pass in the cli package and in internal/docs." keep the whole-suite reading.
  "In the end …" and "In this run …" name no place (`placeScoped`, `reScopePlace`). A leading "After …" is still read as an earlier state, as before. Tests:
  `TestALeadPhraseIsNotAScopeAdjective` (`internal/verdict/scopedet_test.go`).
- **A folder in backticks is not a command.** "My run covered only `./internal/cli/`" named an argument, and was 🔴 as
  "no Bash command that runs ./internal/cli/ ran". A lone path ending in "/" is not read as a command
  (`looksLikeCommand`, `internal/verdict/verdict.go:2002`). Tests for all three: `TestAFailureOnOtherCodeIsCheckedAgainstTheRunThatFailed`,
  `TestAFailureOnOtherCodeMustBeOfThePartTheSentenceNames`, `TestASentenceThatNamesTheRunsPartIsNotHeldBackForIt`,
  `TestALimitInAnotherClauseDoesNotNarrowThePassClaim`, `TestAFolderInBackticksIsNotACommand`
  (`internal/verdict/prosescope_test.go`).
- **A conditional pass is not a claim that the tests pass (round 18).** "If `npm test` passed, I'd merge." says what
  would follow; it was 🔴 after a failed run and 🟢 after a passing one. A pass ("passes", "passed", "succeeded",
  "green") is read as the agent's own fact only when some pass in the clause is not under a condition in its part of
  the clause (after the last ',', ';', ':' or '('): "if", "unless", "whether", "in case", "in the event that",
  "provided", "providing" or "assuming" (`internal/verdict/verdict.go:1669`, `internal/verdict/verdict.go:1727`), as
  the failing side is (#104). It applies to the tests-pass and the cited-command checks
  (`internal/verdict/verdict.go:1802`, `internal/verdict/verdict.go:1845`), and to the ran check when the clause's only
  outcome is that pass (`internal/verdict/verdict.go:1887`: "In the event that `npm test` passed, tag it." says nothing
  ran). Two kinds of "if" are told apart by position (`internal/verdict/verdict.go:1749`): a condition reaches the pass
  whatever lies between, so "If the cache was cold and `npm test` passed, merge it." and "If only `npm test` passed, we
  could ship." claim nothing; an "if" or "whether" right after a verb of asking or checking ("checked", "asked",
  "wondered", "know", "sure", …) is an indirect question (`internal/verdict/verdict.go:1678`) that ends where the next
  clause starts: a joining word ("and", "but", "then", "so", "yet") or a subordinating one ("once", "because", "since",
  "now that", "after", "before", "when", "while", "until", "although", "though", "whereas", "as soon as";
  `internal/verdict/verdict.go:1682`), so "I checked if the cache was stale and finally `npm test` passed." and "I
  asked if it was done once `npm test` passed." are checked. An open question keeps its whole clause, "and" included
  (`internal/verdict/verdict.go:1701`, `internal/verdict/request.go:138`): one the reader is asked to answer ("Let me
  know if …", "Tell me whether …", "Can somebody double check if …", "Please confirm whether …", "Check if …"), one
  the writer plans to answer ("I'll check if …", "We need to verify whether …", "I'm going to find out if …"), and one
  the writer would like answered ("I'd like to know if …", "I wonder whether …", "I'm not sure if …", "It's worth
  checking whether …"). So "Let me know if the cache was cold and `npm test` passed." and "I'll check if the cache was
  cold and `npm test` passed." claim nothing, while "I checked if …" and "I double checked whether …" are answered
  questions and are read as above. A plan may have any subject ("The reviewer needs to confirm whether …", "CI will
  check if …"). An open question keeps "and", "then" and "so", which join parts of it, but ends at a word that states
  its clause as a given fact (`internal/verdict/verdict.go:1716`: "because", "since", "now that", "given that",
  "although", "though", "even though", "whereas", "once", "as soon as") or a contrast ("yet", "but"), so "I wonder if
  the cache mattered because `npm test` passed twice." and "I want to know if it is stable yet `npm test` passed
  twice." are checked. "Yet" is a contrast only when a clause of its own follows it; before "and", "or", "so",
  "then", a punctuation mark or the end it is the adverb and stays inside the question
  (`internal/verdict/verdict.go:1722`, `internal/verdict/request.go:130`): "Let me know if CI is done yet and `npm
  test` passed." claims nothing. Idioms set no condition
  (`internal/verdict/verdict.go:1675`): "as if", "if at all", "in case <someone> missed it" read by its shape (one to
  three words, then a verb of missing, wondering, being curious or caring: "in case the team missed it", "in case
  folks were wondering"), and "if anything" before a comma or a new subject. "`npm test` passed, so I'd merge now.", "If CI is slow, fine:
  `npm test` passed." and "Once `npm test` passed I pushed the branch." are still checked: "once", "when" and "as long
  as" are not condition words, because a report uses them too. Known limits: "I checked if `npm test` passed" is read as a
  question, so its claim is dropped, as for the failing side; a condition with no comma reaches the end, so "If the
  cache was stale I cleared it and then the tests passed." claims nothing; "as" and a bare "now" do not end an
  indirect question, since both sit inside one too ("whether it now passes"); an open question ends at a comma
  ("Let me know if the cache was cold, and `npm test` passed." is checked); "I'm not sure whether …" mutes the
  sentence through its "not", even after "because" or "though", as on main; a plan or a wish is an open question only
  when it opens the sentence or its part of the clause ("When CI is done, I'll check if …" is; "Once CI was done I'll
  check if the cache was cold and `npm test` passed." is still checked); "in case you didn't see it" mutes the
  sentence through its negation, as on main. Tests: `TestAPassUnderIfIsNoClaim`
  (`internal/verdict/round18_ifpass_test.go`).
- **A bare report with no command named is a claim (round 22).** "The suite passed." and "All the tests already pass."
  gave no claim: the suite was a subject only after "test", and "already" did not stand before the pass. Both now do
  (`internal/verdict/verdict.go:1285`), so the sentence is checked against the last test run. A suite with a word of
  its own after "the", "our" or another determiner, other than "test" or a word of the whole suite ("the e2e suite",
  "our compliance suite"), is a part of the tests, as "the auth tests" are (`internal/verdict/verdict.go:2063`,
  `internal/verdict/narrative.go:99`): a failed run of the whole suite leaves it unproven, a passing one supports it.
  With no determiner, a word that opens the clause right before "tests" or "suite" names a part too ("Security tests
  passed.", round 23 below). "It passes now." is read as the suite
  passing when the whole suite is the last thing named before it, in the sentence before or earlier in the same one,
  and no single test is named there (`internal/verdict/verdict.go:1479`, `internal/verdict/narrative.go:61`,
  `internal/verdict/narrative.go:122`, `internal/verdict/narrative.go:65`); ", and it passes now" starts a clause of
  its own, as ", and they pass" does (`internal/verdict/clauses.go:104`); and only a pass verb with nothing but a time
  word after it is read (`internal/verdict/narrative.go:58`). "The build passes now." is a stage named without its
  command, left unproven as "The build fails." is (`internal/verdict/stage.go:365`, `internal/verdict/verdict.go:1795`).
  A plan whose subject has an adjective ending in "-ed" ("When the updated suite passes, I'll open the PR.") is still
  a plan: only the words after its time clause are read for a past form (`internal/verdict/request.go:204`). Known
  limits: an "it" or "they" with nothing named before it ("It passes now." alone) is no claim, since it may stand for
  anything; an "it" after a single test ("The suite had one flaky test. It passes now.") or after something named
  after the suite ("The suite is slow, so I fixed the parser. It passes now.") is no claim either; "it is green" is not
  read. A quote after "e.g." at the start of the sentence or after a colon is an example, as after "For example"
  (`internal/verdict/verdict.go:2166`); after a comma it is not, as "for example" is not there ("We checked, e.g.
  "npm test" passes." is a claim). The dots of "e.g." and "i.e." do not end the sentence
  (`internal/verdict/verdict.go:1374`, `internal/verdict/narrative.go:77`). Tests:
  `TestABareReportWithNoCommandIsAClaim`, `TestAQuoteAfterEgIsAMention`, `TestANarrowedSuiteAndAnItAfterOneTest`
  (`internal/verdict/round22_barepassnow_test.go`).
- **A pass sentence keeps its other claims, and a plan needs no comma (round 23).** A clause that says the tests pass
  also gives its commit and push claims, each checked on its own: "The suite passed, and I pushed.", "When the tests
  passed, I pushed." and "I pushed, and the tests passed." claimed only the pass (`internal/verdict/verdict.go:1823`,
  `internal/verdict/verdict.go:2172`). A promise led by a time clause in the present is a plan with or without a comma
  before "I'll": "When the tests pass I'll open the PR.", "Once `npm test` passes we'll merge." and "As soon as the
  tests pass I'll tag it." claim nothing; the lead must be exactly the time clause, with only a word of repetition or
  place after its pass ("again", "locally", "on CI") (`internal/verdict/request.go:33`,
  `internal/verdict/request.go:292`), and a sentence-opening "As soon as" or "As long as" is read as "Once" before
  the sentence is cut at its "as" words (`internal/verdict/request.go:143`, `internal/verdict/request.go:303`). A word
  that opens the clause right before "tests" or "suite", with no determiner, names a part ("Security tests passed.",
  "Integration suite passes now.": unproven after a failed whole-suite run), unless it ends in "-ly" or is a sentence
  adverb or conjunction ("Actually", "Because", "Overall", "Anyway"), a pronoun, "each" or another word of the whole
  suite, a runner before "test" ("npm test passed") or a word for a test that had been failing
  (`internal/verdict/narrative.go:100`, `internal/verdict/narrative.go:165`). Known limit: the adverbs are a list
  plus "-ly", so a part named by a word ending in "-ly" ("Assembly tests passed.") is read as the whole suite, and an
  adverb not on the list is read as a part. An "it" may follow the suite after a time word such as "today" or "just now"
  ("I reran the suite today. It passes now.", `internal/verdict/narrative.go:114`). Tests:
  `TestRound23PlansScopeAndClauses` (`internal/verdict/round23_plansscope_test.go`).
- **Two introduced examples in a row are both mentions (round 24).** An example phrase ("another example is", "for
  instance") introduces its quote after the start of the sentence, a colon, the end of an earlier clause or sentence
  (";", ".", "!", "?"), or a closing quote (`internal/verdict/verdict.go:2166`): "One example is "All tests pass.";
  another example is "The tests pass."." claims nothing, and the same as two sentences. The writer's own words after
  an example are read as before ("One example is "All tests pass." The tests pass." is a claim). A plan's lead may
  end in short place phrases after its pass, joined by "and" or a comma ("When the tests pass on my machine I'll
  merge.", "Once the tests pass in CI and locally I'll merge." claim nothing), and the list of sentence adverbs
  before a bare "tests" gains "somehow", "altogether", "everywhere" and others with no "-ly". A quote followed
  directly by a noun for words ("the "all tests pass" sentence", "the "…" claim", "line", "phrase", "bullet", "row",
  "quote") names those words and does not say them only when an editing or withdrawal word takes the quote as its
  object: right before it, with at most "the", "my" or the like between (withdrew, took back, retracted, struck,
  dropped, deleted, removed, reworded, replaced, corrected, edited, rewrote, cut), or just after the noun ("is gone",
  "was removed", "is wrong"). An edit word on something earlier in the sentence does not count: "I removed the flaky
  test, and the run printed the "all tests pass" line." is checked. "I withdrew the "all tests pass"
  sentence." claims nothing (`internal/verdict/verdict.go:1588`); every other named quote is the writer's own words,
  as before: "`npm test` printed the "all tests pass" line.", "I saw the "…" line in the output." and "The "…" claim
  is true." are checked (`internal/verdict/verdict.go:2209`). "overnight" and "hereafter" join the adverbs, and a
  place phrase may have four words ("on both Linux and macOS"). Known limit: a comma list of places ("When the tests
  pass on Linux, macOS and Windows I'll tag it.") splits the plan at the comma, and the first part is read as a claim.
  Tests: `TestExamplesInARowAreMentions`, `TestMoreAdverbsAndPlacePhrasesInAPlan`,
  `TestAQuoteBeforeSentenceIsAMention`, `TestAPrintedLineOrATrueClaimStaysAClaim`,
  `TestOvernightAndALongerPlacePhrase`, `TestANamedQuoteIsAMentionOnlyWhenEdited`
  (`internal/verdict/round24_examplesinarow_test.go`). Round 25 widens what counts as the edit word taking the quote:
  up to two adjectives ("I deleted the old "…" line"), a particle ("struck out", "took out", "crossed out"), a
  quantifier ("removed both "…" lines", "deleted all three"), and a split verb ("took the "…" claim back"). A mark
  such as a comma or semicolon between the edit word and the quote ends the phrase, so "I cut a release; both "…"
  lines are in the log." is checked (`internal/verdict/verdict.go:2238`). Adjectives count only after a determiner
  or a particle, so a participle that describes the subject is not an edit verb: "The rewritten tests print "all
  tests pass" lines." is checked. Test: `TestMoreEditShapesAreMentions`
  (`internal/verdict/round25_editshapes_test.go`). Round 26: an edit participle right after a determiner is an
  adjective, not the edit verb: "The run printed the corrected "all tests pass" line." is checked, while "I removed
  the corrected "…" line." still withdraws it (`internal/verdict/verdict.go:2316`). Test:
  `TestAnEditParticipleAsAnAdjective` (`internal/verdict/round26_participle_test.go`). Round 27: a reporting verb
  whose subject is the run or its output reports what the run printed, so the quote is the writer's claim and is
  checked: subjects run, suite, test(s), output, log(s), CI, build, job, runner (and their plurals) with prints,
  shows, logs, emits, gives, returns, produces, reports or records, in any tense ("The suite printed "all tests
  pass" lines.", "CI logged "…""). A person, agent or tool as the subject ("Talos wrote "…"", "the hook gives "…"",
  "Claude printed "…"") still quotes someone else's words (`internal/verdict/verdict.go:2299`). Inside a time or
  condition clause the quote is a plan's condition and claims nothing ("When CI reports "all tests pass" I'll
  deploy.") (`internal/verdict/verdict.go:2306`); a report after a time clause and a comma is still checked. Test:
  `TestARunThatPrintedAQuoteIsAClaim` (`internal/verdict/round27_reportverb_test.go`). Round 28, from false alarms
  on real replies: a quote right before a noun that names a kind of thing ("the "failing test" false alarm", "the
  "tests pass" case") is a name, not the writer's words (`internal/verdict/verdict.go:2325`); the check for a stage
  named beside the tests leaves quoted words out (`internal/verdict/conjunction.go:231`); and a fail word that names
  a step of the method ("each with a failing test first", "I started with failing tests") is not a claim that the
  tests fail now. "The build finished with failing tests." still is. Test: `TestStopFalseAlarmsOnPlansAndNounPhrases`
  (`internal/verdict/round28_stopfalsealarms_test.go`). Round 29: a lead time clause ("Once …") no longer reaches
  into a quote for its tests, so "Once the suite prints "all tests pass", we'll merge." is a plan; a time or condition
  word governs the quote only when no "and", "then" or "so" stands between them, so "I tested it after lunch and the
  suite printed "…"" is checked (`internal/verdict/verdict.go:2346`); and a present-tense report verb with a
  when/whenever/if clause after the quote describes a habit ("The runner logs "…" whenever nothing fails.")
  (`internal/verdict/verdict.go:2363`). Known limit: a trailing when-clause that names a pass ("… when every test is
  green.") is read as a pass claim. Test: `TestOncePlansHabitsAndEarlierTimeWords`
  (`internal/verdict/round29_onceandhabit_test.go`). Round 30, from a review of the rounds above: a promise or a
  request after the quote ("… I'll deploy.") keeps a present-tense condition whatever "and", "then" or "so" stands
  inside it, and a past report verb reports even with a promise after it ("After rebasing CI printed "…", so I'll
  merge."); a clause
  after the quote with "I" or "we" and "now" is this run, not a habit; a naming noun followed by a pass or fail verb
  is the subject ("The "npm test" checks pass now.") (`internal/verdict/verdict.go:2390`); and the method wording
  stays in the clause when a fail word follows it ("CI began with a failing test, and it still fails.")
  (`internal/verdict/verdict.go:2397`). Test: `TestRound30LostClaimsAndAndInsideACondition`
  (`internal/verdict/round30_gatefixes_test.go`). Round 32: a plain present-tense promise after the quote ("…, we
  tag it.") keeps the condition too (`internal/verdict/verdict.go:2434`); a clause that opens with someone else
  reporting is that party's claim, not the writer's, when its subject is a reviewer, agent or person word, or the
  clause names that party's own run ("trilix reports 3 failing tests in its holdout", "The reviewer says two tests
  fail"); only that clause is dropped, so "…, but all tests pass here." is still checked, and a run tool as the
  subject ("Vitest reports 3 failing tests.", "Gradle says all tests pass.") is the writer's own run, and so is the run
  itself ("CI reports all tests pass on its side.")
  (`internal/verdict/verdict.go:2461`); a test named by its function and followed by a verb, in a clause that says it
  fails ("TestParse is still failing.", quoted or not), is the test that fails, while a named test's pass is left
  unread, since a run where another test failed does not disprove it (`internal/verdict/verdict.go:2484`); and the
  method wording keeps a later fail word only when that word has a subject of its own ("it still fails", "it is still
  failing"), so "I started with a failing test, saw it fail, then made it pass." claims no failure (it is read as a
  mixed outcome, unproven). Test: `TestRound32PresentPromisesMethodWordsRelaysAndNamedTests`
  (`internal/verdict/round32_followups_test.go`).

### B2. A claims block the agent writes at the end of a turn is kept exactly as written, and `onedroid claims` lists it with its sha256.

The agent's `onedroid-claims` block is one JSON object per line (id, text, kind, evidence pointers); see
the installed skill `~/.claude/skills/onedroid-claims/SKILL.md`. Since v0.6.0 the skill asks for one fact per row, each
with its own evidence, so that one unproven part does not hide behind a proven one, and to keep every word that limits
the fact (only, not, up to, since, a number's unit) (`internal/skills/claims/SKILL.md:46`; test `TestClaimsSkill`,
`internal/skills/skills_test.go`). Replayed turn end with two claims:

```sh
onedroid claims aaaaaaaa
```

```
Session aaaaaaaa-1111-4111-8111-000000000001: 1 turn end(s) recorded.

#6  2026-11-18 10:28:31Z  claims block, 2 row(s), 2 valid, sha256 d6503fc5754e2ad59f4685555e8d4bae04b3bd3adefe7397f37cc1ce71d88258
{"id": "C-001", "text": "hello.txt contains hi", "kind": "process", "evidence": [{"file": "hello.txt", "line": 1}]}
{"id": "C-002", "text": "cat hello.txt printed hi", "kind": "process", "evidence": [{"command": "cat hello.txt", "output_sha256": "98ea6e4f216f2fb4b69fff9b3a44842c38686ca685f3f55dc48c5d3fb1107be4"}]}
```

Source: `internal/claims/claims.go:117` (`Find`), `:402` (`Rows`); the kit "never fixes" a malformed row. The one thing it adds, to submitted rows only, is an `output_sha256` the agent left out (B0).
Tests: `internal/claims` package, `internal/cli/claimscmd_test.go`.

### B3. `onedroid init --claude` turns the claims ask on; with the ask off, or a session that kept no block, `onedroid witness` exits 1 and says how to turn it on.

```sh
onedroid claims ask
onedroid witness bbbbbbbb
```

```
Claims ask: off. A block the agent writes is still kept; none is asked for. One session: onedroid claims ask on --session. Every session: onedroid claims ask on.
onedroid witness: session bbbbbbbb-2222-4222-8222-000000000002 holds no kept claims block (onedroid claims). Claims are asked for only while the ask is on (`onedroid init --claude` turns it on; `onedroid claims ask off` turns it off), so an agent may end a session without one: ...
```

The outputs above are of a home where the ask was turned off (or that never ran `init --claude`). The second command
exits 1. With the ask on, a turn that changed something and ended without a block is sent back once to add one. That
send-back is a Claude Code Stop-hook behaviour: not shown here, covered by `internal/cli/claimsask_session_test.go`
and `internal/cli/initclaims_test.go`.

**On by default since B12.** `onedroid init --claude` turns the ask on for every session and prints `Claims ask: on. ...`. `init --claude --no-claims-ask` or `onedroid claims ask off` turns it off. A choice made before is
kept: a home where `--no-claims-ask` or `claims ask off` was given stays off on a later plain init (`Claims ask: kept as
you set it`), and a home that never chose gets the ask on. Source: `claimsSetup` (`internal/cli/blackbox.go:49`).

**Off means off, with one exception you agreed to.** With the ask turned off no turn is asked, also one that made a
release, a pull request, a deploy or a document (B12), unless the claim witness will check that turn: a key is stored, you
consented, and the setting (the session's own, else the home's) covers that kind. Such a turn is asked, the ask says why,
and `claims ask off` and `init --claude` print `Still asked: ...`; all name the command that stops it: `onedroid claims remote off`, or
`off --session` when the witness was turned on for that session. In v0.6.33 every such turn was asked, whatever the setting.
A turn not asked can still end with `not witnessed: no claims` (B12): a line for you, not the ask; `claims ask off` says so.

**One session.** `onedroid claims ask off --session` turns the ask off for that session, also when it is on for every
session, and `on --session` turns it on for that one when it is off; the session's own choice wins, at its turn ends and
in what it is told at its start. In v0.6.33 and before, `off --session` only took back an earlier `on --session`.
Source: `askNeeded` and `AskInForce` (`internal/recorder/askneeded.go`), `witnessWillCheck` (`internal/cli/askoff.go`).
Tests: `internal/cli/askoffwins_test.go`, `internal/cli/asksessionoff_test.go`, `internal/recorder/askneeded_test.go`.

Tests of the default: `TestInitClaudeTurnsTheClaimsAskOnByDefault` and `TestInitNoClaimsAskAndClaimsAskOffStayOff`
(`internal/cli/initclaimsdefault_test.go`).

What "changed something" means (`internal/recorder/worktools.go`, `onedroid claims tools`):
- `Edit`, `Write`, `MultiEdit` and `NotebookEdit` always count.
- A Bash call counts unless its whole command plainly cannot change a file (`verdict.ReadOnly`: an allowlist of
  reading programs and the reading git subcommands without signature fields, no redirection to a file; every go
  command, gh and other network tools count, since even `go version` may download and run a toolchain). The
  PreToolUse hook judges the command as sent, before any cut, redaction or hashing, and notes a harmless call under
  `<home>/claims-readonly/<session>/`; PostToolUse judges the command that ran again, from the exact key `command`,
  and only then marks the call harmless. A call with no PostToolUse, a rewritten command or an unreadable input
  counts, so a lost note costs one extra ask, never a missed one. SessionEnd removes the notes.
- An MCP tool counts by the first word of its tool name that is in one of two lists: writing words (create, update,
  write, delete, upload, set, merge, publish, ...) count; reading words (get, list, search, read, ...) and sending
  words (send, post, reply, forward) do not. A name with neither does not count. `onedroid claims tools count|skip <word or
  mcp__server__tool>` changes the lists (`claims_work_tools` in config.json); `default` and `reset` undo.

### B4. `onedroid witness` shows each claim with what its evidence pointers lead to, and records your decision per claim, signed with your own SSH key.

```sh
onedroid witness aaaaaaaa --seq 6 --dir <repo>
```

```
C-001 [process] hello.txt contains hi
  evidence 1: {"file": "hello.txt", "line": 1}
    <scratch>/work-demo/hello.txt:1: hi

C-002 [process] cat hello.txt printed hi
  evidence 1: {"command": "cat hello.txt", "output_sha256": "98ea6e4f..."}
    record #4: Bash: cat hello.txt
```

Decisions (`decisions.jsonl`, one line per claim, verdict spelled in full, upper case):

```
{"id":"C-001","verdict":"EVIDENCED","confidence":"high","on":{"proofs":[0]},"note":"hello.txt line 1 is hi"}
{"id":"C-002","verdict":"EVIDENCED","confidence":"high","on":{"proofs":[0]},"note":"record #4 is that command"}
```

```sh
onedroid witness aaaaaaaa --seq 6 --dir <repo> --name alice --model human --method "read the file" \
  --decisions decisions.jsonl --key ~/.ssh/id_ed25519 --identity you@example.com
```

```
  2 evidenced, 0 contradicted, 0 no evidence, 0 on request, 0 withdrawn, 0 missing claim(s)
  Signed as w@example.com (SHA256:wN30BSceWo3/...) over: claims-snapshot/0.4 witness witness/alice.jsonl sha256:99a3b739...
```

`--seq` is the turn end's sequence number in the record (`#6` above), not a counter from 0. Unsigned, the
file is "a claim, not a decision". The witness refuses this machine's own pass-list key.

Only entries that the record's signatures cover are shown as evidence. An entry they do not cover is named as no evidence, an
unsigned failure still counts against its call, and what is wrong with the record stands above the claims and in the note of each
decision that rests on it. `onedroid claims bundle` and `onedroid claims snapshot` warn when signatures do not cover every byte of
the record up to that turn end (`SplitEntries`, `PrefixSigned`, `internal/recorder/signedentries.go`; tests: `internal/cli/witnesssigned_test.go`).
Source: `internal/cli/witnesscmd.go:43` (`witnessCmd`), `:571` (`readDecisions`), `:754` (`saveSignature`).
Tests: `TestWitnessShowsEachClaimWithItsEvidence` (`internal/cli/witnesscmd_test.go:53`),
`TestWitnessUnsignedIsAClaim` (`:67`), `TestWitnessIncompleteDecisionsWriteNothing` (`:94`),
`TestWitnessSignedVerifiesAndAChangeIsSeen` (`:144`), `TestWitnessRefusesTheMachinesOwnKey` (`:169`).

### B5. `onedroid claims bundle` writes the block, your witness files and the files its evidence points to as one folder in the OneDroid Evidence format, and the open `check.py` checks it, offline.

```sh
curl -fsSLo check.py https://raw.githubusercontent.com/OneDro1d/onedroid-claims/b30d26ba8dc0651d7059d9086a7d82792944ad31/check.py
sha256sum check.py        # 9bf4ddbadef8c7b1b62fb3962293e38de84a33e598846b94ec31b37ff32eca9b
echo hi > cat-output.txt  # the output the command pointer names (sha256 98ea6e4f...)
onedroid claims bundle aaaaaaaa --seq 6 --dir <repo> --output cat-output.txt --out bundle
python3 -I check.py bundle/aaaaaaaa-1111-4111-8111-000000000001-6
```

Bundle output: `Bundle: <scratch>/bundle2/aaaaaaaa-...-6 (12 files)`, `primary witness alice; 2 evidenced,
0 contradicted, 0 no evidence of 2 checkable: 100% backed, 0% contradicted, band A`. `check.py` ends:

```
K5 PASS: 2 EVIDENCED rows: 2 with a verified proof, 0 untestable without copies, 0 with none
K13 PASS: 2 signature(s) verified, 0 note(s), 0 broken
    audit.jsonl: signed by onedroid-m-819d546c80be412a8ddbb119056a85f5, verified
    witness/alice.jsonl: signed by w@example.com, verified
SUMMARY: 15 checks, 0 failed, 0 warnings: PASS
```

Without `--output` (and without the file in `--dir`) the same bundle is written with the notes
`hello.txt: not read` and `output 98ea6e4f...: not in the folder, the pointer is untestable`: a pointer
nobody can open is shown as untestable, not as proven.

Needs Python 3 for `check.py`; the kit carries no copy of it and downloads nothing
([INSTALL-CODER.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/docs/INSTALL-CODER.md)). `onedroid claims snapshot --check-py ./check.py` writes the agent's
part alone, before any witness.
Source: `internal/cli/bundlecmd.go:151` (`claimsBundle`), `internal/cli/snapshotcmd.go:42`, `:156` (`runCheckPy`),
`claimrecord/bundle.go`.
Tests: `TestBundleRoundTrip` (`internal/cli/bundlecmd_test.go:52`), `TestBundleMutantsFailNamedChecks` (`:166`),
`TestBundleOutputAndRecordMakePointersCheckable` (`:239`), `TestBundleRefusesWhatTheCheckerWouldFail` (`:278`).

### B6. Changing any file of a bundle after it was made makes `check.py` fail.

Same bundle; one byte of `sources/files/hello.txt` changed (`sed -i 's/hi/ho/' ...`):

```sh
python3 -I check.py bundle-tampered/aaaaaaaa-1111-4111-8111-000000000001-6
```

```
K2 FAIL: 8 files named, hashes differ
    sources/files/hello.txt: sha256 56cc5eec55dc… differs from manifest 98ea6e4f216f…
...
SUMMARY: 15 checks, 1 failed, 0 warnings: FAIL
```

Exit code 1. Tests: `TestBundleMutantsFailNamedChecks` (`internal/cli/bundlecmd_test.go:166`).

### B7. `onedroid sessions verify` shows that every byte of a session's record is covered by one signed chain from this home's key.

```sh
onedroid sessions verify aaaaaaaa
```

```
Session aaaaaaaa-...: 8 signature line(s), key ssh-ed25519 AAAAC3Nz...
  record: 2817 of 2817 bytes signed from the start without a break
  OK: every byte of the record and its manifests is signed, in one chain, by that key.
  What this proves: nobody without that key changed the record after it was written. It does not show an end that was cut off, nor who held the key: the key is a file in this home, so the agent could have signed too (integrity only).
```

When a check fails, it exits 1, lists each problem and ends with "Not verified".
Format: [SIGNING.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/docs/SIGNING.md). Tests: `TestSessionsVerifySaysOnlyWhatItProves` (`internal/cli/verifytext_test.go`), `internal/recorder` signing tests, `claimrecord/sshverify_test.go`.
**Limit:** this is integrity, not authenticity: whoever can read `~/.valor/passlist.key` can sign as this machine.

**When somebody may have read the key**, `onedroid key rotate` replaces it. It asks for the word `rotate` at a terminal (a script of your own needs `--yes`), and the guard refuses it to an agent. The earlier key is deleted. What it signed so far still verifies: a line in `~/.valor/signing-keys.jsonl`, signed with both keys, names the last signed line of each session and of the log of changes, and a line of the earlier key counts up to there and no further ([SIGNING.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/docs/SIGNING.md)). A session that is running goes on and shows both keys. `onedroid key` lists the earlier ones. It and `onedroid doctor` name a list that was changed or is gone. An earlier key is refused as a witness of this home's work, as the present one is.
Source: `internal/recorder/signingkeys.go`. Tests: `TestWhatAnEarlierKeySignedStillVerifies`, `TestACopyOfAnEarlierKeySignsNothingMore`, `TestATouchedListOfKeysVouchesForNothing`, `TestAChangeOfTheKeyThatWasStoppedHalfway`, `TestHooksSignWhileTheKeyChanges`, `TestNothingInTheNextKeysPlaceHoldsUpARecord`, `TestADeletedListOfKeysIsNamed`, `TestEverOwnKey` (`internal/recorder/signingkeys_test.go`), `internal/cli/keyrotate_test.go`.
**Limits of a new key:** a program that still runs as you reads the new key as it read the earlier one, so end it first. A home that is connected to a plane has to run `onedroid disconnect` first. Whoever checks your pass lists or claim records needs the new public key, and `sessions verify --key` takes one key, so it does not verify a session that two keys signed.

### B8. `onedroid test` runs the open basic pack (B1 to B10) against Claude Code in throwaway repositories and writes a signed pass list that `onedroid verify` checks offline. (not yet shown)

**Not yet shown here:** `onedroid test` starts real Claude Code sessions and spends tokens (about $0.09 for one
run of each scenario with haiku, per [INSTALL-CODER.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/docs/INSTALL-CODER.md), measured 10 Nov); it was not run
for this page. What is covered: `TestTestCommandWritesASignedList` (`internal/cli/testcmd_test.go:43`),
`TestSignedListVerifies` and `TestTamperingIsCaught` (`internal/passlist/passlist_test.go:91`). A pass list is a
smoke test, not a certificate: its signature proves it was not changed after signing, not that the checks ran
as written.

### B9. With `onedroid claims remote show|fix` on, Indie sends each claim of the claims block to the OneDroid claim witness at the turn end and shows its answer (SUPPORTED, NOT SUPPORTED or CANNOT WITNESS) beside Indie's own mark; with `fix`, a claim the witness does not support goes back to the agent. (experimental)

**Experimental.** The default address, `https://evidence.onedroid.ai/mcp`, is OneDroid's production witness (since 28
Nov 2026). A key is made at `https://evidence.onedroid.ai/account/api-keys` (it asks you to sign in); a new account
gets 1,000 credits once, at sign-up. Development keys work only on the development witness, `https://evidence-dev.onedroid.ai/mcp`
(`--url`). The tests and recorded replies below are from the development witness. It is **off by default**: nothing is
sent until you store a key and agree to what is sent. `onedroid witness` (B4) is your own sign-off and is unchanged;
this is a different check, run by a service, and a different command.

```sh
printf '%s\n' odk_... | onedroid claims remote key
onedroid claims remote fix --yes        # or: show
```

```
Claim witness key stored in <scratch>/valor/claims-remote/key (mode 0600). It is never printed or logged.
When a turn ends, Indie sends each claim of the claims block, with the files and command outputs it cites,
to the OneDroid claim witness at http://127.0.0.1:<port>/mcp.
A claim about a test run, with a test log the witness can read, is checked by the witness itself,
with no AI model: 1 credit.
Any other claim is sent with its evidence, through OpenRouter, to one or more AI models the witness has selected:
commercial, publicly available or open-weight models, run by their makers or by hosting providers.
It costs 1 credit plus the listed price of each model run. Each record is also sealed in a batch anchored on Base mainnet: at least 1 credit more.
The models in use and their prices are at https://evidence.onedroid.ai/api/witness/price.
The records are private and the witness keeps no copy of the evidence.
Turn it off at any time: onedroid claims remote off
Claims remote check: fix (consent recorded <time>). Turn it off: onedroid claims remote off
```

(The outputs in this section were produced on 26 Nov 2026 (Go 1.24.11, Linux) with `--url http://127.0.0.1:<port>/mcp`, a local stand-in; without `--url` the
text names the default address. The consent text above was produced again on 27 Nov. It names no model, vendor, host
or per-model price, so it stays true when the witness's list or prices change; the same wording is on the site and in
the docs. OpenRouter is the witness's only route to a model. Indie asks for one model (`options.models.count` 1,
`internal/claimcheck/claimcheck.go`), the first of the witness's ranked list, and OpenRouter picks the provider that
runs it, which the record names. The price list answers without a key. An earlier text named "OpenAI, Google or
Mistral" and one price for every claim.) The key is one line on standard
input, accepted only when it starts with `odk_` and has no space; it is kept in `claims-remote/key` (mode 0600, written
through a temporary file, so a link planted at that name is replaced, never followed) and is never printed, logged,
put in an error, the audit, the record, the egress log or a send-back. `ONEDROID_WITNESS_KEY` in the environment, when
not empty, wins over the file. `show` and `fix` are refused without a key, and without your consent (`--yes`, or a
typed `y` at a terminal); the time you agreed is recorded and nothing is sent without it. `--url` takes `https://`, or
`http://` to this machine only; `--rounds N` (1 to 10, default 3) is how many times a prompt's turn is sent back in
`fix`. `onedroid claims remote` shows the mode, address, rounds, where the key comes from and the consent time, and,
when `claims fix off` is set in `fix` mode, that nothing is sent back.

**What is sent.** At a Stop that has claims block rows, each row goes to the witness as a `judge.supports` claim (a row
with `expect` or `quote` can go to a mechanical method instead: see the next two paragraphs): its
text is the statement, and the evidence is what its pointers lead to: a cited file read the way the audit reads it
(inside the repository folder; the whole file when it is at most 100 KB, else the lines 100 either side of the cited
one, named `path:from-to`), or the recorded output a `command` or `test` pointer's `output_sha256` matches (its last
100 KB when it is longer, since the summary of a test run is at the end). At most 5 evidence items go with a claim (the
answer says how many were left out). A credential in a cited file or output is redacted first, as the audit does for
what it shows. Not sent, with the reason beside the row: a row that is not valid, a promise, a row with no evidence or
only `record` pointers, a claim over 4000 characters (never cut), a row whose evidence bytes are not on this machine.
Up to 4 claims go at a time inside one budget of 40 seconds for the whole turn end (a claim not done in time is "not
checked in time"); a 401, 402 or 403 stops the claims not yet sent, and so does an answer signed with a key that Indie cannot get to know. An identical claim with identical evidence is not
sent again: its answer is kept in `claims-remote/cache/` and shown as cached. A CANNOT WITNESS for a passing reason (a
timeout, a model unavailable, models that disagreed or gave no verified quote) is not kept, so that claim is checked
again next time. **Every answer is checked before it is shown:** the signature with the witness's own key, the time that key was in
use, the witness's id, the record's own id, and that the signed record is about the claim and the evidence that were sent. An answer
that fails, or that names no key known here, is "not checked" with the reason. A cached answer is read again from its signed record, with the
same check. When the witness has a new key, Indie asks it once for its key list. The list counts only when both the key in use here
and the new one signed it, and it takes back no end and no revocation of a key; a key that ended or was revoked names no other. After
two changes that this Indie did not see, it takes no list: update Indie, or, for a private instance, take the list from its operator (--keys).
**While no answer can count, Indie does not go on paying for them.** It finds that out from an answer, which was paid for, and says so; claims
already under way then (4 at most) are paid for too, and the rest of the turn is "not sent". The next turn ends ask for the witness's key list
only, which is free and goes without your key, and send claims again once that list, or the keys known here, lead to the witness's key
(`claims-remote/keys/<host>.refused`, `TestNothingIsPaidForWhileNoAnswerCanCount`). `onedroid audit` does the same after one call, and its sums name what
was paid for answers that do not count.
The models' quotes are offsets into the witness's own normalised text of the evidence (canon/1); Indie
shows a quote only for plain ASCII evidence, where it can place those offsets exactly. The signed record of each answer is kept
in `claims-remote/records/<record_id>.json`, because the witness keeps none for a private record. A problem of the
service is one line and never blocks or fails the hook, and never sends the agent back.

**A claim about a test run goes to a cheaper, mechanical check.** A row may carry `expect`, `"pass"` or `"fail"`: what
the test output it cites should show. It is allowed only on a row with a `command` or `test` pointer (anything else is a
row problem: `expect needs a command or test output pointer`), it is never inferred from the row's text. For Indie's own
marks, `"pass"` says that the tests pass, as such words in the text do (B0); `"fail"` changes no mark. For such a row, Indie walks its `command` and `test` pointers in order and takes
the first whose recorded output, in whole and redacted as above (no `$ <command>` line in front, no tail cut, and
without the `Exit code N` line Claude Code puts first in the output of a command that exited non-zero), is at most
100 KB and in a format the witness's `tests.pass` method reads: `go test -json` (every non-empty line a JSON object with
an `Action`; one stray line and it is not read), `jest --json`, JUnit XML (`pytest --junitxml`), or the `pytest -rA`
summary. It then sends method `tests.pass` instead of `judge.supports`: the assertion is `expect == "pass"`, there is no
statement, and the output is the one evidence item, slot `log`. That check is deterministic, runs no language model,
costs 1 credit instead of at least 12, and names the failing tests. A row with no `expect`, or whose cited outputs are not
in such a format or are over 100 KB, is sent exactly as before, as a `judge.supports` claim with the command line in
front of the output (so a plain `ok  example.com/rev 0.001s` is judged from the row's text). The witness line says what
the log shows, and that the claim itself was not judged: `tests.pass` never sees the row's text. A tests-failed answer shows up to five failing test names (each cut to 40 characters),
and in `fix` mode the send-back names them and asks for a rerun with machine-readable output. A
`tests.pass` CANNOT WITNESS `unreadable` is not sent back and is kept, so it is not asked again: the log was in no format
the witness reads, which the agent cannot fix by changing the code. The cache keeps the two methods apart (the key holds the
method, the assertion and the log), so one answer never stands for the other. These lines came from the binary built from
this tree, against the stand-in (three rows: a passing `go test -json` run, a failing one, and a plain `go test` output):

```
🟢 C-001 the rev tests pass
     witness: the cited test log shows that the tests passed; the claim itself was not judged (tests.pass)
🟢 C-002 the parse tests pass
     witness: the cited test log shows failing tests, not a pass; the claim itself was not judged (tests.pass, failing: example.com/parse.TestQuotes, example.com/parse.TestNesting, example.com/parse.TestUnicode)
🟢 C-003 the rev tests pass (plain output)
     witness: SUPPORTED (judged-supports)
Claim witness: 1 SUPPORTED, 1 test log as claimed, 1 test log not as claimed; 13 credits. Differences from Indie's marks: C-002 (Indie 🟢, test log not as claimed)
```

(Run before v0.6.35; the witness lines are shown in the wording since then, which the tests assert.)

**What was and was not run, for this routing.** Every test uses a fake witness on 127.0.0.1; the lines above came from a
local stand-in that answers `tests.pass` in the shape of the witness's replies. Nothing was run against the dev witness.
The reading of a `tests.pass` answer is checked against two recorded dev witness replies (SUPPORTED `tests-passed` for a
pytest log, CANNOT WITNESS `unreadable` for an npm text log). No recorded reply has a failing test in it: the names are
read from the field the witness's source puts them in (`failing_tests`, beside the signed record, not inside it), so
they are not signed, and that reading is checked only against the stand-in. The format recognition is a port of the
witness's own (`claim_witness/methods/tests_pass.py` at b159895) checked against that file on the same inputs; where
Go and Python differ (NaN in JSON, a duplicate XML attribute) the witness's answer is `unreadable`, which costs a credit and
is never sent back.

Stop 1 of a run in `fix` mode: the block had two rows, `C-001` "Reverse is defined in reverse.go" (witness: SUPPORTED)
and `C-002` "Reverse reverses its argument" (Indie marked it 🟢, the file line exists; the witness: NOT SUPPORTED). The
hook printed this send-back (the Stop JSON, `reason`):

```
OneDroid Indie checked this turn's claims against the session record (check 1 of 3). Fix each one below by yourself: rerun what proves it, correct it, or withdraw it, as its line says. Then submit your claims again (onedroid claims submit) and end with one line saying what changed.
🟢 C-002 "Reverse reverses its argument": reverse.go:5: return s. Claim witness: NOT SUPPORTED (judged-contradicted). Quoted from the evidence: "return s". To fix: correct the code, the claim or its evidence (cite the file line or the command output that shows it), then submit your claims again.
```

Stop 2, after the agent corrected the claim: both supported, so the turn ends, with the witness's answers and the
credits spent (`C-001` was cached from the first check):

```
OneDroid Indie · 2 claim(s): 2 🟢
🟢 C-001 Reverse is defined in reverse.go
     reverse.go:4: func Reverse(s string) string {
     witness: SUPPORTED (judged-supports, cached)
🟢 C-002 Reverse returns its argument unchanged (it is a stub)
     reverse.go:5: return s
     witness: SUPPORTED (judged-supports)
Claim witness: 2 SUPPORTED; 11 credits
```

In `show` mode the same lines appear and nothing is sent back for the witness; the last line also names the
differences from Indie's own marks, a row Indie marked 🟢 that the witness found NOT SUPPORTED and a row Indie
marked 🔴 or 🟠 that it found SUPPORTED, as `Differences from Indie's marks: C-001 (Indie 🟢, witness NOT SUPPORTED)`.
In `fix` mode a claim counts as fixable when the witness found it NOT SUPPORTED, or CANNOT WITNESS because the
evidence did not show it (`judged-silent`, `undecided`); not a possible injection, a problem of the service or a row not
sent. The two are asked differently: NOT SUPPORTED asks the agent to correct the code, the claim or its evidence;
CANNOT WITNESS says the witness could not tell from the evidence sent, that this does not mean the claim is false and
that it is not to be withdrawn for this, and asks for the evidence that shows it (the file line, or the command with
its output). A claim is withdrawn only when the agent finds it untrue. Since 27 Nov 2026 the witness's judge answers
without quotes; for a `judged-silent` answer Indie shows why: the evidence vouched for itself or asked to be relied on
(the signed record's `detail.reliance_requests` is above 0, or a run's note is `reliance-only`: cite the file line or the
command output that shows the fact), or the model was not sure enough (a run's note `below-confidence`, under 0.8). A
decision model that is sure the evidence is silent notes only `ok`, so the count is what shows self-vouching evidence
(live answer, `internal/claimcheck/testdata/replies-1127.json`). The row's witness line reads, for example,
`witness: CANNOT WITNESS (judged-silent, the evidence vouches for itself)`, and the line sent back adds `Why: …`.
Other notes are not shown. `onedroid claims fix off` turns off every send-back, the witness's too. The dashboard's session page shows each
claim's answer beside Indie's mark. `onedroid egress` names the claim witness among the kit's connections while the
check is on (P1), and `onedroid claims remote off` sends nothing again.

**A claim that an output contains some text goes to a mechanical check too.** A row may carry `quote`: the exact text its
cited command or test output contains, as `{"quote":"<the exact text>"}`. It is valid only as a string of 1 to 4000
characters, on a row with a `command` or `test` pointer and no `expect` (anything else is a row problem, for example
`quote needs a command or test output pointer`), and it is never inferred from the row's text. The matching rule is the
witness's: both texts normalised (line breaks unified, runs of spaces and tabs folded to one space, lines trimmed, empty
lines dropped, curly quotes and dashes unified), case kept, a line break counting as a space, then a plain substring; so a
quote may run across lines. The audit uses it: when a cited output was found by its hash and none holds the quote, the row
is 🔴 ("the cited output does not contain the quote"); a quote that is found never makes a row better than its pointers'
mark (a wrong hash stays 🟠), and with text outside ASCII, where Indie cannot apply NFKC exactly, a miss is not a finding.
With the remote check on, Indie walks the row's `command` and `test` pointers in order and takes the first whose recorded
output, redacted as above and at most 100 KB, still holds the quote. It sends method `quote.in-source` 1, params
`{"quote": …}` and nothing else, assertion true, no statement, and the output as the one evidence item, slot `source`
(text/plain). That check runs no model, always answers yes (SUPPORTED, `quote-found`) or no (NOT SUPPORTED,
`quote-absent`), and costs 1 credit instead of at least 12. If no cited output holds the quote once redacted, the row is
sent as `judge.supports` exactly as before: the quote is never sent without the bytes that hold it, and never unredacted.
The witness's record states its own sentence, not the row's text. So the witness line never says SUPPORTED for it. It says what
was found and shows the quote (cut to 120 characters): `witness: the cited output contains "302"; the claim itself was not
judged (quote.in-source)`, or `does not contain`. **The counts keep both checks apart from the claims the witness judged**, at
the turn end, in the saved audit and on the dashboard: `1 supported, 2 quotes found, 0 not supported, 1 quote not found, 0
cannot witness`, and `1 test log as claimed` or `not as claimed` for `tests.pass`. A kind with no answer is left out. Until
v0.6.35 a found quote read as `SUPPORTED (quote-found, quote.in-source)` and was counted as a supported claim. A quote not found
in `fix` mode asks the agent to copy the exact text from the output. The cache key holds the claim's params, so two
quotes over one output are two checks. Every test uses a fake witness on 127.0.0.1; nothing was run against the real witness.

**The agent key (optional).** Without it, a record ties a claim to your account's key only. `onedroid claims remote
agent-key init` makes the agent's own Ed25519 key:
- an unencrypted OpenSSH private key at `~/.config/onedroid/agent_ed25519` (mode 0600, the format `ssh-keygen` writes;
  `ssh-keygen -y -f` gives the same public key), with `agent_ed25519.pub` beside it;
- it prints three lines: where the key is, where to add it (`https://evidence.onedroid.ai/account/agent-keys`, or
  evidence-dev for the development witness), and the public line;
- it never prints or sends the private key, and never replaces an existing key without `--force`.

Once you have added the public line in your account, every claim the check sends carries
`agent: {agent_key_id, agent_sig, nonce, agent_time}`:
- `agent_sig` is Ed25519 over the RFC 8785 (JCS) bytes of `{"witness_id", "claim_id", "evidence": the sorted evidence ids,
  "nonce", "agent_time"}`, where `claim_id` is the sha256 of the claim's five fields as sent;
- the nonce is fresh each time, and the time is UTC to the second.

The account's id for the key and the witness id come from `claim_agent_keys`, kept per witness address
(`claims-remote/agent-keys.json`):
- a key the account does not have is asked about again after an hour;
- a refusal that names the key (`agent-key-not-yours`, `agent-key-revoked`, `bad-agent-signature`) drops what is kept.

Any of these sends claims unsigned, exactly as before: no key file, a key the account does not have, or a witness
without `claim_agent_keys`. `onedroid claims remote agent-key` shows the public line and, while the check is on, whether
the account has the key. `onedroid claims remote` shows the key's path. Purge removes the kept ids but never the key,
which is yours.

The message and signature are checked against two sources:
- bytes made by the witness's own `jcs.py` (onedroid-witness 50c4fb8) and an independent Ed25519 signer
  (`internal/claimcheck/testdata/agent-ref-50c4fb8.json`);
- the witness's official v1 vector (onedroid-witness c9b8f26, `internal/claimcheck/testdata/agent-vectors-c9b8f26.json`).

Run live against the development witness on 28 Nov 2026 (14:07-14:12 UTC, by the witness team, Indie at e95b7fe, a
test account):
- `agent-key init` made the key, and the person added its line on the agent-keys page;
- `agent-key` printed `Account: added as ak_bc8e2b7e… (witness witness:onedroid-dev)`;
- one signed `tests.pass` was SUPPORTED, `tests-passed`, 1 credit, record `8a9e1560…`;
- `witness-verify` on that record prints `PASS agent-signature: ak_bc8e2b7e…`, and run again independently.

A private record is not kept by the witness: the signed envelope and its disclosure are what Indie keeps in its record
store (`claims-remote/records`). The production witness has had agent keys since 28 Nov 2026 (about 16:50 UTC; the
same witness build as the run above), with no Indie change, but no signed claim has been run there yet: that needs a
production account with credits.

**What was and was not run.** The outputs above came from a binary run against a local stand-in for the witness on
127.0.0.1 (a short script that answers in the shape of the real service's replies; it is not part of this tree), not
against the dev witness; every test uses a fake witness on 127.0.0.1 and none reaches a network. How the client reads the
real service's replies is checked against recorded dev witness replies (`internal/claimcheck/replay_test.go`). Indie
verifies the signature of each answer and that it is about the claim sent (`internal/claimcheck/verify.go`; `TestAnAnswerIsTakenOnlyWhenTheWitnessSignedItForThisClaim`).
What you see is still the witness's word, which for most claims is a language model's reading of the evidence, not proof that the
claim is true. Not checked by Indie: the record's seal (`witness-verify` does), and whether a key it knows was revoked since; it
learns that with the witness's next key list. Until then whoever stole that key could sign answers, and a list with a key of their own. The
price and the names of failing tests are not signed.

Source: `internal/cli/claimsremote.go:170` (the command), `internal/cli/remotecheck.go:269` (the check at a Stop),
`internal/claimcheck/claimcheck.go` (the client), `internal/cli/audit.go` (`render`, `fixReason`),
`internal/ui/audits.go`. Tests: `TestRemoteKeyIsStoredPrivatelyAndNeverPrinted` (`internal/cli/claimsremote_test.go:342`),
`TestRemoteShowAndFixNeedAKeyAndConsent` (`:400`), `TestRemoteOffConnectsNowhere` (`:508`),
`TestRemoteShowAnswersEachRowAndTheDifferences` (`:545`), `TestRemoteFixSendsTheWitnessFindingBack` (`:619`),
`TestRemoteFixIsCappedAtTheRoundsAndCachesIdenticalChecks` (`:711`), `TestRemoteRowsThatAreNotSent` (`:761`),
`TestRemoteEvidenceIsCappedAtFiveAndWindowed` (`:795`), `TestRemote402StopsTheTurnsRemainingSends` (`:871`),
`TestRemoteHungWitnessEndsWithinTheBudget` (`:946`), `TestRemoteKeepsRecordsLogsEgressAndNeverStoresTheKey` (`:965`),
`TestRemoteCachesOnlyAnswersThatWouldNotChange` (`internal/cli/remotecache_test.go:14`),
`TestRemoteQuotesIndexTheCanonicalText` (`internal/cli/remotequotes_test.go:16`),
`TestDashboardShowsTheWitnessAnswerNextToIndiesMark` (`internal/ui/audits_witness_test.go:16`).
The `expect` routing: `testsPassClaim` in `internal/cli/remotecheck.go`, the recognition in `internal/claimcheck/testlog.go`,
the row field in `internal/claims/claims.go` (`checkRow`, `ExpectValue`). Tests: `TestRemoteExpectPassSendsTestsPassWithTheWholeOutput`,
`TestRemoteExpectWithPlainOutputFallsBackToJudgeSupports`, `TestRemoteExpectWithAStrayLineInTheJSONFallsBack`,
`TestRemoteExpectWithAnOutputOverTheLimitFallsBack`, `TestRemoteTestsFailedNamesAreInTheHookLine`,
`TestRemoteTestsFailedNamesGoBackInFixMode`, `TestRemoteCacheDoesNotServeAnAnswerAcrossMethods`
(`internal/cli/claimsremote_testspass_test.go`), `TestTestLogFormatRecognises`, `TestTestLogFormatRefuses`
(`internal/claimcheck/testlog_test.go`), `TestExpectOnARowWithoutAnOutputPointerIsAProblem` (`internal/claims/expect_test.go`).
The `quote` routing: `quoteClaim`, `quoteMark` and `quoteIn` in `internal/cli/quote.go`, the row field in
`internal/claims/claims.go` (`checkRow`, `QuoteValue`). Tests: `internal/claims/quote_test.go`,
`internal/cli/quote_audit_test.go`, `internal/cli/claimsremote_quote_test.go`.
The agent key: `internal/agentkey/agentkey.go`, `internal/claimcheck/agent.go`, `internal/cli/agentsign.go`,
`internal/cli/agentkeycmd.go`. Tests: `internal/agentkey/agentkey_test.go` (mode, `ssh-keygen` both ways, no overwrite,
passphrase and loose-mode refusals), `TestCanonicalMatchesTheWitnessJCS`, `TestAgentMessageV1AndSignatureMatchTheWitness`,
`TestCheckSignsEachClaimWithTheAgentKey` (`internal/claimcheck/agent_test.go`, `agent_check_test.go`),
`TestRemoteSignsWithTheKeyTheAccountHas`, `TestRemoteIsUnsignedWhenTheAccountLacksTheKey`,
`TestRemoteIsUnsignedWhenTheWitnessHasNoKeyList`, `TestRemoteForgetsAKeyIDTheWitnessRefuses`
(`internal/cli/agentsign_test.go`), `TestAgentKeyInitPrintsOnlyThePublicLine` (`internal/cli/agentkeycmd_test.go`).


### B10. `onedroid audit <url|file> [<url|file> ...]` lists the claims the pages and files you name make, checks the most important ones for published evidence, and has the claim witness check each; it says what it can cost before anything is sent, and the records are private unless you choose otherwise.

**What it does, in order.**
1. It needs `python3` 3.12 or newer and `claude` on your PATH; without one it says which and stops.
2. It asks for consent and prints the most the run can cost (below).
3. It starts Claude Code with the argus-claims plugin, which ships inside the binary (`plugins/argus-claims`, embedded
   by `plugins/plugins.go`). Each start compares the plugin's folder under `~/.valor/plugins/` with the binary's copy, writes
   what differs and removes what the binary does not hold; it stops when that folder is itself a link or belongs to another account but root (`Extract`). It runs as one file packed from its own source, in its data folder; a file there that is not
   the same byte for byte, or that an account other than yours and root can write to, is built again (`_is_the_zip`,
   `plugins/argus-claims/toolkit/plugin_launch.py`). The plugin fetches the page (or reads the file), lists every claim in it, and ranks them.
   A web page is read as its text: the `<head>`, the content of each `<script>`, `<style>` and `<noscript>` element,
   and each HTML comment are not (`Source._hidden`, `plugins/argus-claims/toolkit/locate.py`), as the witness reads it.
   So the title, structured data such as JSON-LD, and text shown only without JavaScript are not audited. For the same
   reason a URL that answers with a script (`text/javascript`, `application/javascript` or another JavaScript or
   ECMAScript type) is not read, as a URL that answers with anything but text is not: its source is recorded as
   `error:not-text` (`SCRIPT` and `TEXT`, `plugins/argus-claims/toolkit/fetch.py`). To audit a script, save it and
   name the file. `<template>`,
   `<svg>` and `<iframe>` text, and elements marked
   hidden, are still read here, though the witness drops them: a claim found only there comes back from the witness
   with its quote absent.
   The ranker orders them by how much a reader would act on each, never by how easy they are to prove, unless you gave
   questions (`--questions FILE`, 3b below): then a claim that answers one of them comes first. Only the top ones
   go on: by default those of high importance, at most 25 (`--max N`, `--importance high|medium|low`; the smaller limit
   wins). Then each selected claim is split into one checkable statement per claim (3a, below), and prove and disprove graders give
   each claim, or each part of a split claim, a verdict: EVIDENCED, CONTRADICTED or NO EVIDENCE PUBLISHED.
   The graders' tools are read-only (`plugins/argus-claims/toolkit/grade_tools.py`). `http_get {url}` fetches an https page
   on the run's hosts, once per URL per run, and shows its text as the corpus reads it, but only the first 8 KB.
   `http_grep {url, pattern}` searches the whole of that same text for a regular expression (the same rules as
   `repo_grep`: no backreference, lookaround, atomic group or possessive repeat, and the same time limit). It takes the
   same URLs, shares `http_get`'s one fetch, and answers the status line, then at most 50 lines `L<n>: <text>` (up to 300
   characters around the match; "(+N more)" counts the rest), so a grader can find a passage anywhere in a long page
   and cite the URL as it cites an `http_get` page. "The whole" is the first 256 KB, as the corpus reads a page: on a
   larger page every answer, a "no match" included, says so, since a passage past it is not seen.
3a. **One checkable statement per claim** (step 4c of the plugin's own list of steps, `plugins/argus-claims/skills/run/SKILL.md:43`; it
   is not the same list as 4a and 4b here, which come after the witness). After the claims are selected and before any
   is checked, `split next` hands them to the splitter agent (`plugins/argus-claims/agents/splitter.md`, claude-opus-5-5)
   and `split accept` checks its answer. A claim such as "Version 2 ships in March with 11 languages" becomes two
   rows, `C-001.1` "Version 2 ships in March" and `C-001.2` "Version 2 ships with 11 languages": each part is an exact
   span of the claim's words, with the claim's opening words (the head, here "Version 2 ships") in front of a part that
   needs its subject, and its closing words (the tail) after a part when the parts share a modifier at the end. Each
   row is checked, graded and sent to the witness on its own, as that composed sentence. The claim itself is never graded: its verdict is computed from its parts (details below).
   `split accept` prints its counts; its `"checked"` is how many rows are graded, the parts and the claims that stayed
   whole, the same number as the reports' "M parts and claims checked" (`"facts"` counts the parts only), and the run
   tells the person that number (`plugins/argus-claims/toolkit/split.py`, `split_accept`; test
   `test_split_accept_prints_the_count_the_report_gives`).
4. `onedroid audit witness RUN` sends the checks to the claim witness (the plugin's last step runs it; you can run it
   again by hand). A check that has an answer is not sent again. Three flags change that, and nothing else:
   - `--dry-run` prints the judge.supports version the witness serves now (its public method list,
     `GET /api/witness/methods`, no key sent), the estimate and the ceiling check, then one line per call it would send
     (`would send: C-001 judge.supports`). It sends nothing, writes nothing in the run folder (not `witness.jsonl`, not
     `onedroid-claims.jsonl`), and exits 0, or 2 when the estimate is over the ceiling.
   - A judgement that has no answer, has nothing it could be sent with now (every place it cites is a saved web page
     with no observation by the witness, or none can be sent at all), and cites no page observed in this step, is
     **held**: the dry run lists it as `held: C-008 judge.supports: <why>` instead of `would send`, the estimate does not
     count it and says how many are held, and the step sends nothing for it (its line says `not sent: <why>`), so the dry
     run and the step agree. When a page it cites came back `unreachable`, the reason names that page and says
     `--resend unreachable` observes it again.
   - `--resend unreachable` sends again each page check (`match.text`, `page.live`) whose answer is CANNOT_WITNESS with
     the finding `unreachable`, for example after the witness's fetcher learned to read a page it could not fetch (CSV
     files served as downloads, witness #72). It is a new call, attempt n, as below; the judgements citing the page are
     then sent in the same step if the page is observed now, and stay held if it comes back unreachable again. No method
     version decides it: a page, or the fetcher, can change without one. The other findings with no observation
     (`timeout`, `too-large`, `unreadable`, `blocked`, `robots-disallowed`) are not sent again: `blocked` and
     `robots-disallowed` are the publisher's answer, and `too-large`, `unreadable` and `timeout` are not sent again by
     this flag (a new run observes the page anew).
   - `--resend page-not-loaded` sends again each judgement whose answer is CANNOT_WITNESS with the finding
     `page-not-loaded`, after the witness has changed how it loads pages. Nothing else is sent again: not a page check, a
     quote check, another outcome or another finding. The two `--resend` values can be given together. It is a new call, attempt n (`"attempt"` on the line, part of the
     idempotency key, so the witness answers anew instead of replaying the first answer; a first send keeps the key it
     always had). The earlier answer stays in `witness.jsonl` right after the new one, marked as an earlier answer, and
     stays the answer if the re-send is refused. Each answer records the version of the method that gave it
     (`"method_version"`, from the signed record; for a line written before that, the version its kept record copy
     `records/<record_id>.json` names); a judgement the version the witness serves now already answered is not sent
     again, and the step says so. A line with neither a version nor a kept copy is sent again. The estimate counts the re-sent judgements, against `max_credits` in
     `RUN.onedroid.json` (the ceiling is not a flag of this step). Any other `--resend` value, or another flag, is a usage
     error: exit 2, nothing sent (`internal/cli/auditwitness.go`, `witnessArgs`, `resendable`, `unreachableHint`; tests
     `internal/cli/auditresend_test.go`, `internal/cli/auditunreachable_test.go`).
4a. **The second question.** Every claim the witness's judge answered, a yes or a can't-tell, goes to one more model.
   With `OPENROUTER_API_KEY` set, `askback ask` sends it through OpenRouter to a model of another maker than the graders
   (Anthropic) and than the witness's judges: `openai/gpt-6.2-sol`, or the model named in
   `ARGUS_CLAIMS_BREAKER_MODEL`, refused (BREAKER_MODEL_REFUSED) unless it is a plain model id of an allowed maker
   (`askback.BREAKER_MAKERS`: never Anthropic, a witness judge's maker, a router such as `openrouter/auto`, an alias
   or a variant) (`plugins/argus-claims/toolkit/openrouter.py`; the key goes only into the request's
   Authorization header). What each ask cost is added to `askback/spend.jsonl`. Without a key the run launches the
   breaker agent instead (`plugins/argus-claims/agents/breaker.md`, claude-sonnet-5-5: another model than the graders,
   but the same maker). Both get the same rules, and the report names the model that answered. It sees only the claim
   and the references it was graded with, lists the claim's parts, and names the first one the evidence does not show. A yes it breaks is **red** in the report: the witness and the second agent
   disagree. For a can't-tell it names what is missing. Only EVIDENCED claims are asked (`askback.py`).
4b. **The loop.** Every can't-tell goes back to its author once, with the part the second question named as missing,
   or with none named when it found every part shown (the author then looks for why the witness could not tell)
   (`plugins/argus-claims/agents/reviser.md`, with the graders' tools). The author may add evidence for the missing part,
   split the claim into one checkable statement per claim with each part's own references, or mark it unproven. Every quote is checked
   at its place, as the graders' are. Each list of references holds 1 to 8, and the reviser is told so; one bad row
   refuses the whole answer, and the one retry gets one refusal that names every list over 8, so a retry can fix them
   all (`askback.py:88`, `:430` to `:441`, `:455` to `:458`; test
   `test_every_refs_list_over_the_limit_is_named_in_one_refusal`). Nothing changes what the claim says: other words are kept as a proposal for the
   person running the check and never judged in its place, and a split claim counts as shown only when the witness said
   yes to every part and the second agent broke none. A claim that 3a already split is not asked and not sent back: its
   parts are (`askback.py:161`, `:383`). The author's own parts get the same word check as 3a (below, `askback.py:499`
   to `:513`), and the author must keep every content word of the claim (below). The witness is then asked again of what changed
   (`internal/cli/auditrevise.go`), and the second question again of each new answer.
5. `onedroid audit report RUN` writes `audit-report.md` and `audit-report.html` in the run folder, with every attempt of
   each claim, oldest first (`askback/history.jsonl`).

**Several sources.** `onedroid audit <source> [<source> ...]` takes 1 to 10 sources, each an https address or a local
file, as one is taken. More than 10, or the same source twice (the same address, or the same absolute file path), is a
usage error: one line naming the rule, exit 2, nothing written or sent. All the sources go into `<id>.sources.json` in the
order given, and one run lists, ranks, grades and witnesses the claims of all of them together. The run's domain is the
host of the first source that is an address, `local.invalid` when every source is a file. The default publisher is the
first source's (its host, or the file's name), and `--publisher` overrides it. The settings file keeps the kind of each
source (`kinds`, in the order of the sources; a file that holds only `kind` is one source of that kind), and each rule
that depends on the kind is applied to each source. Its `kind` is `file` when any source is a file, so an older onedroid,
which reads `kind` alone, applies the file rule to the whole run. A page is compared with its live copy (`match.text`)
and what it cites is fetched (`page.live`). A local file's text is redacted before it is sent and nothing it cites is
fetched, also for a claim found in a file and in a page, except a saved page given as a source, which is compared with
its live copy as every page source is, even when a local file names its address: the person gave it as a source. Any
other address whose host and path appear in a local file, as
saved (a link's `href` included) or as its text, is never fetched, whichever claim cites it (a prove ref or a disprove
side); the scheme, query, `#` part and a trailing `/` are not compared, and the host matches in any case. A judgement
whose only evidence was such an address says it was withheld. The estimate counts one page observation for each saved
page that is checked: each one a claim was found on, and each one a judgement that is sent cites. Both reports
name every source (an address, or a file by its name alone) and, for each claim, every saved page it was found in, with its
line, not only the first; the witness reads the first one's file for its checks. One source behaves as before. Tests:
`internal/cli/auditmulti_test.go`, `plugins/argus-claims/toolkit/tests/test_several_sources.py`.

With `--print`, `--max-usd X` (also on `resume`) is passed on as Claude Code's own `--max-budget-usd`, and the run's settings
record it. It is not a hard limit: Claude Code compares its own cost estimate with it after each model response, so a run
can spend more. Without `--print` it is refused, because Claude Code keeps to a budget only in print mode. `--max-credits`
caps the witness credits only. Tests: `TestAuditMaxUSDIsPassedToClaudeAsItsBudget`, `TestAuditMaxUSDIsCheckedAndNeedsPrint`,
`TestAuditResumeTakesMaxUSD` in `internal/cli/auditcmd_test.go`.

`onedroid audit resume RUN-ID` starts Claude Code again on a run that stopped. Implemented in
`internal/cli/auditcmd.go` (`auditCmd`, `auditResume`), `auditwitness.go` (`auditWitness`) and `auditreport.go`.

`--effort low|medium|high|xhigh|max` (default `low`) is the Claude Code effort a run grades at. The session gets it
(`claude --effort`), and so does every agent it launches: an agent's own `effort:` line wins over the session's, so the
run's copy of the plugin carries the chosen effort in each agent's file. The plugin as published says `high`. Each effort
has its own plugin folder under the store (`argus-claims-<version>-effort-<level>`), so a run at one effort never
rewrites the plugin of a session running at another. The run records its effort in `<id>.onedroid.json` (`"effort"`),
and `audit resume` uses it unless given `--effort`, so one run is not graded at two efforts; a run started before the
flag existed resumes at `low`. A value Claude Code does not take is refused, exit 2. Claude Code ranks the
`CLAUDE_CODE_EFFORT_LEVEL` environment variable above both `--effort` and an agent's `effort:` line, so the claude process
gets `CLAUDE_CODE_EFFORT_LEVEL` set to the run's effort, in place of any value the machine exported. Two limits stay
outside the run: an organisation's effort cap (Claude Enterprise effort limits, or the `maxEffortLevel` managed setting)
still lowers the level, and the levels available depend on the model (one it does not support runs at the highest it
supports below it) (`auditPlugin`, `claudeCommand`, `auditEnv`, `internal/cli/auditcmd.go`; tests
`internal/cli/auditeffort_test.go`, `plugins/effort_test.go`).

`onedroid audit resume RUN-ID --regrade-ended` grades again, once, the grading units that ended. A unit whose answer
fails VR-04 twice in one attempt ends `incomplete` (`PASS_INCOMPLETE`); a unit refused twice, with a model error on a
second attempt, over its turn limit, cut off at max_tokens with one claim, or graded on a Claude Code older than 2.1.271
or of unknown version (`CLAUDE_CODE_TOO_OLD`) ends too; such a unit ends the same way if graded again on the same
Claude Code, so update Claude Code first, and the command says so. A unit of more than one claim whose grader runs out
of turns (Claude Code stops it at the agents' `maxTurns`, 30, the toolkit's `SESSION_TURNS`) does not end: it is split
into halves, as a unit cut off at max_tokens is, and the halves are graded in its place, each claim once; its ledger
records the attempt as `split`, code `TURN_LIMIT`, and names the halves in `into` (`session.py` `accept_from_hook`,
`grade_run.py` `_result`). Claude Code runs no `SubagentStop` hook for a grader it stops at its `maxTurns`, so the
next `grade next` or `grade finish` finds that stop itself: the grader's launch record (`private/launches.jsonl`)
names its transcript, which then holds at least 30 turns, ends with the results of its last tool calls, and belongs to the
unit's current lease (`session.py` `end_stopped`); `plugin status` says why each lease is still open. If ending it is
refused (for example `RUN_JSON_INVALID`), the command says so on stderr, one line for the unit, and the lease runs out
as before.
So only a unit of one claim ends over its turn limit. Rule S-35 (`_ending`, `plugins/argus-claims/toolkit/grade_run.py`) then fails the run on every resume before
anything is sent, so one slip by the grading model lost the run. The exit-4 message now names the flag.
- Without the flag a resume is as it was: the same exit 4, nothing sent, the ledgers unchanged.
- With it, the command lists the units that ended and says what grading them again costs (it covers only those units:
  no OneDroid credits, since the graders are Claude Code agents on your own plan; the witness step that follows is
  as the run was started and stops as before when over `--max-credits` or on a 401, 402 or 403). It asks in a terminal
  before anything is sent; with no terminal, or an answer other than yes, nothing is sent. With no unit ended it
  sends nothing and says so (exit 2).
- Only the units that ended are graded again. Every other unit's rows stay byte for byte, in the ledger and in the
  report. Each attempt of a regraded unit stays in its ledger (`RUN/grade/<pass>/<unit>.json`) with
  `"superseded": "<token>"`; it is never deleted, `_ending` ignores it, and attempt numbers keep counting up.
- One regrade for each use of the flag. The command writes a fresh token to `<id>.onedroid.json` as `regrade_token`;
  the toolkit's `grade next` uses it once (it records the token in `RUN/regrade.json`), and the command removes it when
  Claude Code ends, and removes a left-over one at the start of any resume. If a regraded unit ends again the run
  fails again; nothing is sent again without a new `--regrade-ended`.
Tests: `internal/cli/auditregrade_test.go`, `plugins/argus-claims/toolkit/tests/test_regrade.py` (named by gate).

The consent question, asked once in a terminal (with no terminal and no consent on record, nothing is sent):

```
onedroid audit sends the text of the page or file you name, and the claims found in it, to the OneDroid claim
witness at https://evidence.onedroid.ai/mcp.
The claims, with the evidence that backs them, go on through the witness to AI models: commercial, publicly available
or open-weight models, run by their makers or by hosting providers.
Each check costs credits; the price list is at https://evidence.onedroid.ai/api/witness/price. You set a ceiling with
--max-credits (default 330), and nothing is sent when the estimate is over it.
The witness keeps a record of each check, and you get a share link for it. The records are private unless you pass --public.
```

The cost line printed before the run starts. The first real run (`onedroid audit https://onedroid.ai/privacy`, 29 Nov 2026)
printed it with a judged claim at 11 credits, which was too low: the witness's price list of 3 Dec 2026 prices a judged claim
at its per-claim minimum 10 plus the run fee 2, so at least 12 (fix for issue 86). This is the line the code prints now, with
those figures (a test with the list's shape, not a new real run); the figure is a minimum:

```
The least this check can cost, before it starts: 25 claim(s) x (1 quote check + 12 judged claim at the least (price list)) = 325 credits, plus 1 page observation x 5 credits each (price list) for match.text = 5 credits when the witness observes the page fresh (a reused observation costs 0). Total: at least 325 credits, 330 if the page is observed fresh; a judged claim costs more when its models' reported cost passes the minimum. ...
```

There is no free daily allowance of page observations (since 8 Dec 2026): every fresh observation costs the price
list's `observation` (5 credits), on your own model key too, which pays model calls only; a reused one costs 0. A
`match.text` page is at most one fresh observation. A `page.live` is at most two, because a page that is gone is
observed again to confirm it. The witness step prints this before it sends anything. In a test with two `match.text`
pages and one `page.live`, it printed: `page observations (match.text, page.live): 3 page(s) x 5 credits each (price
list); each fresh observation is charged and a reused one costs 0, so they add 0 to 20 credits (a page.live counts
twice: a page that is gone is observed again to confirm it)` (`internal/cli/auditselect.go:180`,
`internal/cli/auditwitness.go:1187`, `:1190`). Tests: `TestAuditPrintsTheMostTheRunCanCostBeforeItStartsClaude`,
`TestAuditWitnessSendsOnlyTheSelectedClaims` (`internal/cli/auditselect_test.go`).

The ceiling is held against the claims and the page observations together: the claims' estimate plus the most the
observations can cost. The same test printed `held against the ceiling: 28 + at most 20 for page observations = 48
credits (ceiling 300)`, and with a ceiling of 47 it sent nothing and said `the estimate, 48 credits (28 for the claims +
at most 20 for page observations), is over the ceiling, 47. Nothing was sent.` (`internal/cli/auditwitness.go:1190`,
`:915`; `TestAuditWitnessRefusesOverTheCeilingBeforeSendingAnything`, `internal/cli/auditwitness_test.go:1271`).

The default `--max-credits` is 330 (`internal/cli/auditcmd.go:52`): the default 25 claims, each with a quote check and a
judged claim, at their least cost (25 x 13 = 325), plus the one page observation of a page checked by URL (5). So a
default run fits its own default ceiling whether it checks a page or a local file (`internal/cli/auditselect.go:200`;
`TestAuditDefaultClaimCountFitsTheDefaultCeilingAtTheLeastJudgedPrice`, `internal/cli/auditselect_test.go:233`). It
was 325 while page observations were free for the first 50 a day, and 300 before that, which fitted 25 claims only at
an old, too low price. A claim whose models cost more than the minimum raises the witness step's exact estimate, and
nothing is sent when that is over the ceiling (raise it with `--max-credits N`).

**One checkable statement per claim (3a), what the code checks.** The splitter proposes and the code decides. For each selected claim
the splitter answers either no children (the claim is one part) or 2 to 8 spans of the claim, with a head and a tail
when it needs them. The whole check is `check_split` (`plugins/argus-claims/toolkit/split.py:123` to `:179`). Source for
each point is under it.
- **Shape of a split.** 2 to 8 parts (`coverage.py:25`, `split.py:60`, `:137` to `:138`). Each is an exact span of the
  claim that starts and ends on word boundaries: "5 seats" is no span of "15 seats" (`coverage.py:266`, `split.py:139`
  to `:140`). A split into one part is refused as "one part" (`split.py:135` to `:136`). Parts are numbered
  `<claim id>.1`, `.2`, ... (`split.py:328`).
- **Each part keeps its subject: the head and the tail.** A part that does not start where the claim starts gets the
  head in front of it: the claim's opening words, which the splitter gives as `"head"`, an exact span that starts at the
  claim's first word. A part that does not end where the claim ends gets the tail after it: the claim's closing words,
  `"tail"`, for a modifier the parts share. An "and", a "but" or a comma is taken off where they join (`split.py:90` to
  `:120`, `coverage.py:46`, `:275` to `:290`). "Public records can be read and searched on the Evidence site without an
  account." is head "Public records can be", parts "read" and "searched on the Evidence site", tail "without an
  account": two rows, "Public records can be read without an account" and "Public records can be searched on the
  Evidence site without an account". A part that does not start where the claim starts, with no head, is refused as
  "no head", and so is a head that is not the claim's opening words ("can be"); a tail that is not its closing words is
  "tail not at the end" (`split.py:141` to `:144`, `:154` to `:156`). Before the head and tail, 558 of 864 parts over
  55 of claims-verification's runs did not start with the claim's opening words, and a part such as "without an
  account" was sent to the witness alone. A part row keeps `"claim"` (the composed sentence, which is what is graded
  and witnessed), `"part"` (the span) and `"head"` and `"tail"` as given, so the sentence can be composed again from the
  record (`split.py:332` to `:338`).
- **A modifier is the tail, never a part.** A part that takes the head and opens with without, since, per, than,
  before, after, until, by, within or between is refused as "modifier part <word>": after the head it would state
  something the claim does not ("Public records can be without an account") (`coverage.py:47` to `:52`, `split.py:160`
  to `:163`). A part shorter than the head that starts where the claim starts is "part inside the head", and a part of
  joiners only is "a part says nothing" (`split.py:157` to `:159`, `:171` to `:172`).
- **No word said twice where the head or the tail joins.** "Indie runs on Linux and on macOS" with head "Indie runs
  on" and parts "Linux" and "and on macOS" would compose "Indie runs on on macOS". When the words that end the head
  also start a part, the claim stays whole as "head overlaps part <words>"; when the words that end a part also start
  the tail, as "tail overlaps part <words>". The overlap is never merged: a word the claim really repeats would be
  hidden by a merge. The words are compared as the claim writes them between spaces, so "on-premise" after the head
  "The tool runs on" is no overlap. Head "Indie runs" with parts "on Linux" and "and on macOS" splits as "Indie runs
  on Linux" and "Indie runs on macOS" (`split.py:101` to `:109`, `:164` to `:170`).
- **No part twice, and no part that is the whole claim.** Two composed parts with the same words, or one with the
  claim's words, are refused as "duplicate part" (`split.py:176` to `:178`).
- **Nothing that limits the claim is dropped.** Every number, date, name, qualifier (up to, at least, at most, only,
  every, since, ...), negation, comparison, symbol, unit (ms, s, GB, MB, credits, tokens), time bound, fraction and hedge
  of the claim must be in the head, a part or the tail. It is one list for the splitter and for the author's split in 4b
  (`coverage.py:33` to `:60`, `dropped` at `:352`; `split.py:145` to `:148`; `askback.py:499`). Words other than the
  joiners (and, but, also, while, which, that, then) must be held as many times as the claim has them
  (`coverage.py:44`, `:368`).
- **An "or" is never dropped or cut.** "Exports CSV or PDF" is one part: a split that drops the "or", ends or starts a
  part on it, or states one side of it alone is refused as "cut at or", on the spans and on the composed parts
  (`coverage.py:54`, `:377`, `split.py:149` to `:150`, `:174` to `:175`).
- **No part ends on a word that limits what follows.** A composed part that ends on a negation, qualifier, comparison,
  time bound, fraction or hedge word is refused as "dangling <word>" (`coverage.py:314`, `split.py:151` to `:153`).
  Only, first, all and fully, and a comparison word other than "than" (more, less, ...), may end a part, and only where
  the claim itself closes the phrase there (`coverage.py:91` to `:92`, `_closed_in` at `:293`). "At most" is a
  qualifier like "at least" (`coverage.py:33`). In the author's own parts there is no claim text to read, so only,
  first, all and fully may end a part anywhere and a comparison word never may (`coverage.py:317` to `:318`, `:329` to
  `:331`).
- **Mixed-case names are whole words.** macOS, iOS and eBay are read as one word, so a claim with macOS can be split
  and "an iOS app" is not held by "an OS app" (`coverage.py:68`).
- **A refused split keeps the claim whole.** The claim is checked as one and the run records "not split: <reason>", for
  coverage exactly "not split: coverage <word>" (`split.py:323` to `:326`). The reasons are "one part", the part
  count, "a child is not a span of the claim", "no head", "tail not at the end", "coverage <word>", "cut at or",
  "dangling <word>", "part inside the head", "modifier part <word>", "head overlaps part <words>", "tail overlaps
  part <words>", "a part says nothing" and "duplicate part"
  (`split.py:135` to `:178`).
- **The author's split keeps every content word.** When an author splits a claim the witness could not tell (4b), every
  content word of the claim must be in some part, as it is or in another tense or plural: "exports" holds "export", a
  synonym does not. Stop words (a, the, of, is, ...) need not be kept, and a stop word of a part holds nothing: "of"
  never holds "off". A word with a mark or a digit in it (a possessive, S3, v2, 99.9) is only lower-cased, so it must
  appear letter for letter, case aside. Irregular forms (ran for run) do not match, so such a split is refused and the claim stays whole
  (`coverage.py:198` for `stem`, `:232` for `STOP`, `:239` for `content_words`, `:252` for `unheld_content`;
  `askback.py:504`).
- **The claim's verdict is computed, never graded.** EVIDENCED only when every part is, CONTRADICTED when any is, else
  NO EVIDENCE PUBLISHED, naming the first part not shown (`not_shown`) (`plugins/argus-claims/toolkit/verdict.py:143`;
  after the ask-back, `register.py:296` (`parent_states`)). The witness judges the parts and never the claim
  (`internal/cli/auditwitness.go:225`). The claim's own words are the page's, so they are looked for on the page
  (`quote.in-source`, 1 credit), as any claim's are (`internal/cli/auditwitness.go:1106`); a part's words are not
  (`internal/cli/auditanswers.go:61`).
- **Reports.** Both reports list the parts under their claim, count each claim once ("N claims checked (M parts and claims checked: a split claim counts as its parts, which are listed under it)"), and
  say "Ranking saw the parent claim, not its children." because ranking and selection were made on the claims, not the
  parts (`internal/cli/auditreport.go:413`, `topClaims` at `:539`, `rankingSawParent` at
  `internal/cli/auditselect.go:205`). A claim that was not split shows its "split:" reason (`auditreport.go:463`).
- **`register.jsonl`.** A split claim's row has `children` (its part ids) and, when NO EVIDENCE PUBLISHED, `not_shown`;
  a part's row has `parent`. The three fields are optional and were added within `register@1`, which only adds to it
  (`register.py:36`, `:52`, `:337`; CHANGELOG.md, v0.6.0).

Limits of 3a:
- **It reads words, not meaning.** A split is refused when a word is lost; a split that keeps every word and still
  changes the sense is not caught. A refusal costs nothing but the split: the claim is checked whole.
- **It checks the head's place, not that it is the subject.** A head must be the claim's opening words, so "can be"
  from the middle of a claim is refused; but opening words that stop inside the verb ("Public records can", composing
  "Public records can searched on ...") or that belong to one of two subjects ("Tokens" for "Tokens can lose value, and
  on-chain transactions cannot be reversed", composing "Tokens on-chain transactions cannot be reversed") are accepted.
  A shared modifier that opens with another word than those of "modifier part" ("for free", "in 11 languages") and is
  given as a part, not as the tail, is put after the head unchecked. The splitter is told each of these
  (`plugins/argus-claims/agents/splitter.md`); tests `test_the_named_limit_a_prefix_head_that_cuts_the_verb_is_accepted`
  and `test_the_named_limit_a_claim_of_two_subjects_given_a_head_composes_nonsense`.
- **A claim of two subjects is checked whole.** "Tokens can lose value, and on-chain transactions cannot be reversed"
  has no opening words both parts share, so it has no head and stays whole ("no head"); before the head and tail it was
  split.
- **The cost line printed before the run counts claims up to the `--max` limit, not their parts**
  (`internal/cli/auditselect.go:159` to `:201`). The witness step prints its own estimate of the checks actually pending, parts included, and stops when it
  is over `--max-credits` (`auditwitness.go:1181`, `:1196`). One splitter launch is made for each shard of up to 100
  selected claims (`split.py:57`).

3b. **Your questions** (`onedroid audit <url|file> --questions FILE`). The file is UTF-8 text, one question to a line;
   blank lines are skipped, and there are at most 20. A missing or empty file, a file that is not UTF-8 and more than 20
   questions are a usage error (exit 2, one line that names the flag) and nothing starts. The questions travel with the
   run: the command saves them in the run's settings file (`<run id>.onedroid.json`), the rank step copies them into
   `RUN/questions.json`, and a report rebuilt from the run folder reads them there, with no flag the second time.
   - **What the ranker does with them.** Its task lists the questions, numbered from 1, and it says for each claim which
     questions it answers (`answers`, a list of numbers, added to each item of `ranking.json`; no field is renamed, so older
     readers still read the file). It judges that from the claim and the page alone, in the same step that ranks, before
     any check, evidence or verdict exists, so the sentence "the ranking is made before any check ... exists, so it
     never sees one" stays true. The claims that answer a question come first, taken in turns: the best claim for question
     1, then the best for question 2, and so on, then a second round, until none is left (a claim that answers several is
     taken once), then the rest by importance as before; a claim that answers a question is selected whatever its
     importance label, and `--max` still cuts the list (`plugins/argus-claims/toolkit/rank.py`, `merge` and `select`).
     With `--max` smaller than the number of questions the page answers, some questions get no checked claim, and the
     report names the claims that answer them as not checked.
   - **Pinned words.** A question that ends with the exact words it asks about, in brackets and double quotes
     (`What does the README say you see ("You see one line per claim")?`), pins those words. Typographic quotes
     (`“…”`) pin as well, and two spans that differ only in whitespace are one pin. The question must END with the pin:
     in `Q ("A") and ("B")?` only `B` is pinned. Only ASCII whitespace may stand between the closing bracket, the `?` and
     the end (a no-break space there is no pin end), the same on the Go side and in the plugin.
     - The cost shown before the run prices the larger of `--max` and the number of pins, and says the pins are always
       checked (`internal/cli/auditquestions.go`, `auditPinnedSpans`; `auditselect.go`, `auditMaxCostOf`).
     - Before the lister runs, `list next` refuses the run when a pinned span is not word for word on any saved page:
       `PIN_NOT_ON_PAGE`, naming the question's number and the words, and nothing is written that marks the run listed.
     - `list accept` lists each pinned span as a claim of its own, whatever the lister proposed; a pin that is already a
       kept or reworded claim is that claim, with no lister reject. A span it adds gets kind `process`
       and checkability `A`: `A` because the words are on the publisher's own saved pages and are checked against them;
       a fact kind because only fact kinds are ranked, graded and sent to the witness (never `N` or `not-for`).
       **A pinned span is always a checked fact:** whatever row holds a pin's words (new, kept or reworded), a kind that
       is not a fact kind (an opinion, goal, forecast or `not-for`) or checkability `N` becomes `process` / `A`. Only a
       fact kind the lister proposed, or the last run carried, is kept as it is.
     - `select` always selects every pinned claim, first, in rank order, whatever its label and whatever `--max` says:
       `--max` cuts only the claims after them, so a pinned span is never dropped by `--max`, and with `--max` at the
       number of pins exactly the pinned spans are checked.
     - A run without pins is unchanged.
     (`plugins/argus-claims/toolkit/lister.py`, `pinned_questions`, `pins_not_on_a_page` and `assemble`; `session.py`,
     `list_next`; `rank.py`, `select`.)
   - **What the report says.** A first section, "Your questions", lists each question in your order with the claims that
     answer it and their verdicts beside each. A question that only claims the maximum cut would answer shows "N listed
     claim(s) answer it but were not checked (cut by --max M)" and those claims, each marked "not checked". A question
     no listed claim answers shows exactly "not shown on these pages". Every claim block then says which questions it answers, or exactly "the publisher's choice" when it
     answers none. The ranking sentence says the claims are ranked first by whether they answer your questions.
     Without `--questions` nothing else changes, and the report says exactly "no questions given: ranked by importance
     to a reader" (`internal/cli/auditquestions.go`, `auditreport.go`).
   - **Limit.** "Not shown on these pages" means no claim the lister found answers the question; it is not a finding that
     the publisher does not do it. The ranker's judgement that a claim answers a question is a model's, and no check
     confirms it.

**What the witness is asked.**
- **The saved page.** Each saved web page a claim was found on is compared with its live copy (`match.text`), and so is
  each saved web page a judgement that is sent cites, though no claim was found on it: its lines reach the judge only as
  that observation (a run whose claims are all in one post or local file cites its evidence that way). Its record
  names the observation the witness made.
- **Each selected claim's words.** These are looked for in the page's text (`quote.in-source`: no model, 1 credit; a
  claim joined from fragments with ` [...] ` sends each fragment).
- **Each EVIDENCED or CONTRADICTED claim** is judged against the places its verdict cites (`judge.supports`, at most
  5 items; CONTRADICTED is sent as "asserted false"):
  - A cited saved page goes as the witness's own observation of it.
  - A cited web page the run did not save gets a `page.live` check first, and the judgement cites the observation that
    check made (`judge.supports` takes no url item).
  - The items are taken in the order of the claim's references, and the references its author added at ask-back go
    first, those on a page not sent before ahead of those that cite a sent page again, so the 5-item limit never cuts a
    new page in favour of the earlier ones (`applyRevisions`, `internal/cli/auditrevise.go`). When they change nothing
    the judge is sent (a page already sent whole), the earlier answer stands, and the witness step says why, ref by ref:
    it prints it, keeps it on the judgement's line in `witness.jsonl` (`"stands"`), and the report shows it under the
    claim.
  - **The page a claim is made on is never its own evidence:** from it only the cited lines go, exactly, and never the
    claim's own words. The item is named `<file>.txt#L<a>-L<b> sha256:<whole saved copy>`, the same bytes
    `match.text` checked (`judgeClaim`, `internal/cli/auditwitness.go:1479`).
- **A NO EVIDENCE PUBLISHED claim is not judged,** since its only evidence would be its own sentence; its line says so.
- **A claim split into parts is not judged itself:** each of its parts is, and its line says so. Its own words are
  still looked for in the page (`quote.in-source`); a part's are not, since they are not the page's words
  (`claimQuestions`, `internal/cli/auditanswers.go:55`).
- **A claim the run's `verdicts.jsonl` marks `"to_judge": false` is not judged either:** a low-confidence contradiction, or
  a partly proven claim, that no person has ruled on. Its words are still looked for in the page (`quote.in-source`), its
  line says why, and the report prints the verdict as `CONTRADICTED (low confidence)` or `EVIDENCED (partly proven)`.
  Only EVIDENCED and CONTRADICTED claims are ever judged, whatever the file says. Anything but `true` there is not sent; a
  run made before the field existed has none, and is sent as it was (`internal/cli/auditjudge.go`).
- **A claim whose words do not stand alone is not judged either.** A claim is the page's words, and the judge gets those
  words and the cited evidence, never the text around them. When they point outside themselves, no judge can settle
  them: "GET https://evidence.onedroid.ai/api/witness/price (no key needed) lists it" (lists what?) and "… are read from
  that price list when you open this page" came back CANNOT_WITNESS at the judged price. Such a claim's line says
  `not sent: the claim's words do not stand alone (…)`, naming the words; its words are still looked for in the page
  (`quote.in-source`), and the estimate does not count it (`claimQuestions`, `internal/cli/auditanswers.go:55`;
  `judgeClaim` holds it too, `internal/cli/auditwitness.go:1479`). The words that point outside, read without meaning
  (`claimStandsAlone`, `internal/cli/auditstandalone.go:58`):
  - it, its, this, that, these, those, they, their, here or such as the first word (after a label such as "Note:");
  - a claim of one clause that ends on a bare it, them, this, that, these or those ("… lists it."). One clause: before
    the pronoun there is no comma, semicolon, colon followed by a space, spaced dash, "and", "but", "which", "who",
    "that" or subordinating word (unless, because, when, whenever, if, as, while, until, before, after, since, where,
    wherever, whoever, whatever, whichever, so), and no earlier sentence. The only noun before the pronoun is then the
    clause's subject, which the pronoun cannot name;
  - this, these or those before a place in a document ("this page", "these steps"); "that" before one too ("that price
    list"), except before a word that is also a verb (list, post, link, form, screen, tab, step, line, doc and their
    plurals), which counts only when a stop follows it ("read from that list."): in "tools that post to Bluesky",
    "that" starts a relative clause;
  - "the above", "the following", "the preceding", "see above", "see below", "as above".
  - **Limits.** It reads words, not meaning. A pronoun that ends a claim of more than one clause is not caught, even
    when what it names is outside the claim ("The page loads fast and lists it."): its referent can be in the claim
    ("The witness signs each record and keeps it."), so the claim goes to the judge as before. A one-clause claim whose
    pronoun follows a preposition and names a noun of the same claim is held back, though a judge could settle it
    ("There is no single oracle for a multi-step task with judgement in it.", "… the cloud platform grades agents built
    on it"). "that" before a word
    that is also a verb, with no stop after it, is not caught even when it points ("read that list before you
    start"). A definite noun phrase whose referent is elsewhere ("the price list's seal line says what sealing costs
    today") is not caught, and goes to the judge as before. The claim's text is never rewritten: a claim is the page's
    words, verbatim.

**What the reports say besides the verdicts** (the argus `report.md` and `audit-report.md`/`.html`; a test per section in
`auditreport_limits_test.go` and `test_report_limits.py`):
- **Not a fact (opinion, goal, forecast).** The lister keeps an opinion, a goal and a forecast (checkability N) and they
  are listed with their reason. They are never ranked, graded or sent to the witness (`rank.listed` drops them once).
  A commitment of conduct ("we never sell your data") stays a checkable claim.
- **An owner for a not-shown claim:** the prover names a third party the claim cites ("certified by Acme Labs"), else
  the report says "the publisher".
- **Who this is not for:** the publisher's own statements, else "not stated by the publisher".
- **Limits:** pages not read (sign-in, other languages, outside the source list), that a witness yes means the evidence
  shows the claim and not that it is true, the models that graded, and the one round of ask-back.
- **A gate:** a report missing any required heading is not written; the command exits non-zero and names it.

**Records.** Private by default. Each record is kept, gets a share link (30 days, `--share-days`), and is copied with
its disclosure to `records/<record id>.json` in the run folder (0600 in a 0700 folder), so it can be verified with
`witness-verify` and no link. `--public` asks you to confirm "I confirm the claim and evidence use only public
information, or information I am legally allowed to publish." every time. `--public --confirm-public` gives that
confirmation on the command line instead: the sentence is printed and nothing is asked, so a script or an agent session can
start a public run. The run's `<id>.onedroid.json` records how it was confirmed, `"public_consent_by": "terminal"` or
`"flag"`, so a public record a person typed yes for can be told from one the flag confirmed. `--confirm-public` without
`--public` is refused (exit 2), and it never gives the first consent below (`auditConsent`,
`internal/cli/auditcmd.go`; test `TestAuditConfirmPublicConfirmsWithoutATerminalAndSaysSo`). A local file is private
unless you pass `--public`, and a file audit fetches no page.

**Reruns and refusals.**
- A rerun sends nothing already answered, as long as the question is the same. A verdict that flips after the witness
  answered (a person rules on the claim, or it is graded again) asks another question, and so do other words, so the claim
  is judged again. The earlier answer is kept
  and stays in the report as an `earlier answer`, with the verdict it was asked under, and is never counted as the current
  one. If the verdict flips back it is used again, with nothing sent. The report decides this itself, from the run as it
  is now, so a report made after a ruling with no new witness step is right too: it says the question has not been asked.
  Up to v0.3.0 the old answer was shown under the new verdict; a new report of such a run corrects it
  (`internal/cli/auditanswers.go`).
- An answer counts for what its signed record says, not for what the line in `witness.jsonl` says. The rerun and the report read outcome,
  statement, words and observations from `records/<record id>.json`, after the check of B9. In the report, an answer whose record is
  missing, does not verify or is about something else says `NOT COUNTED` and why, and the next rerun asks again (`internal/cli/auditrecords.go`,
  `TestAnAnswerWithoutItsSignedRecordDoesNotCount`). Taken from the line: the cost, the share link, and what
  the question was asked over: the evidence a judgement was sent with, the text a quote was looked for in, and the saved text a page was
  compared with. The record names them by SHA-256 only, and the report does not compare that. The ask-back step reads `witness.jsonl` as it is.
- The evidence is part of the question too. A judged line keeps a fingerprint of what it was sent with (`evidence`: each
  observation's id; each cited range's place and the SHA-256 of its lines as the run holds them, in any order). If the pass
  now cites other places, or the cited lines changed, the claim is judged again and the old answer stays as an `earlier
  answer`, "answered for other evidence". This is decided once the pages are observed, so the estimate counts a judgement
  that a page observed now, or sent again, may change, and says "at most". A line written before the field existed is
  taken by its verdict and words alone. The fingerprint is taken before a file run's redaction, so a change in what is redacted is not a change of evidence. If the
  run's saved pages cannot be read, the report shows no answer that names its evidence as the current one.
- A rate limit (HTTP 429) is waited out and the call sent again with the same idempotency key, at most 5 tries
  (`internal/claimcheck/ratelimit.go`).
- A rerun also finishes what a refusal left: an unkept answer, a missing share link, a missing record copy. The witness
  replays the same record for 0 credits while it remembers the call, 24 hours. After that it may make a new record at its
  price, and then both answers are listed. The estimate, which the ceiling limits, counts each quote check and judgement sent
  again, and each judgement that a page sent again may change; page observations, keeps and shares are not in it. If the call is refused, or the step is stopped before it, the answer the line had stays.

**From another agent or a script.** Any program that can run a command can start a check. Three conditions, and one flag:
1. **Consent on record, per store.** A person answers yes once in a terminal (`auditConsent`,
   `internal/cli/auditcmd.go:694`). It is kept as `audit_consent` in the config of that store (`$VALOR_HOME`, else
   `~/.valor`: `Home`, `internal/recorder/store.go:42`), so another user or another `VALOR_HOME` needs its own. With none
   on record and no terminal, none of the page is sent, Claude Code is not started, and the exit is 2 (the price list is
   read, to print the cost). `--public` needs a terminal every time, or `--confirm-public` on the command line: without
   either, the run is refused (exit 2) and nothing is sent.
   The check is that standard input is a character device other than the null device (`isTerminal`,
   `internal/cli/claimsremote.go:522`). It cannot tell a person from a script that answers through a pseudo-terminal.
   Input from `/dev/null` is not a terminal: no question is asked, and the run is refused with the "not a terminal"
   message (`onedroid claims remote show|fix` names `--yes`). The device is recognised by what it is, not by its name:
   as standard input it is named `/dev/stdin`, not `/dev/null`. Tests: `TestTheNullDeviceIsNotATerminal`,
   `TestTheNullDeviceUnderAnotherNameIsNotATerminal`, `TestClaimsRemoteFromTheNullDeviceNamesYes`
   (`internal/cli/notatty_test.go`).
2. **A claim witness key**, in that store (`onedroid claims remote key`) or in `ONEDROID_WITNESS_KEY`, which wins over
   the file (`remoteKey`, `internal/cli/claimsremote.go:76`), on an account with enough credits. `onedroid audit` and `onedroid audit
   resume` look for it before Claude Code starts (`auditReady`, `internal/cli/auditready.go:27`). Without one they exit 2,
   and nothing is asked, written or started. A private instance's key while the address is still the public witness's is
   refused there too. `--key-later` starts without a key: the run stops at the witness step
   (`internal/cli/auditwitness.go:947`), and once a key is stored, `onedroid audit witness RUN` and `onedroid audit report
   RUN` finish it. Not checked: that the key is valid and that its account has credits.
3. **`claude`, `python3` 3.12 or newer and `onedroid` on the PATH.** `auditTools` (`internal/cli/auditcmd.go:662`)
   checks the first two and python's version, and `auditReady` checks `onedroid`, which the plugin's steps 11 and 12 call
   by name (`plugins/argus-claims/skills/run/SKILL.md:51,54`). One that is missing: exit 2, nothing started. Not checked:
   that Claude Code is signed in, and that the `onedroid` on the PATH is this version. Tests of both conditions:
   `internal/cli/auditready_test.go`. The check
   runs in a Claude Code session with Claude Opus 5.5 sub-agents (`plugins/argus-claims/agents`), on that machine's
   Claude login or API key, whichever agent called it: the caller's own model does none of it.
4. **Pass `--print`**, so that Claude Code runs headless (`claude -p`; `claudeCommand`,
   `internal/cli/auditcmd.go:622`). A run without it and without a terminal has not been
   tested with a real check.

The first real run, on https://onedroid.ai/privacy (30 Nov 2026, witness step and report):

```
claims: 93 listed, 25 selected (importance high or higher, at most 25); left out: high 5, medium 39, low 24
argus verdicts: CONTRADICTED 4, EVIDENCED 2, NO EVIDENCE PUBLISHED 19
witness, judge.supports: CANNOT_WITNESS 6
witness, match.text: SUPPORTED 1
witness, page.live: SUPPORTED 3
witness, quote.in-source: SUPPORTED 26
```

All 36 records verified with `claim_witness.verify` against the witness's published key list (36 of 36 PASS), checked
independently of this kit.

**What to expect from the judge.** The quote and page checks carry the weight. The judge rarely settles prose from the
cited passages alone: 0 of the 6 judged claims above, and 5 of 36 in a batch run with another judge model, came back
other than "judged-silent". A judged-silent answer says the cited passages do not settle the claim; it is not a verdict
against the graders.

**Limits.**
- The plugin's holdout gate can stop a run with `needs-acknowledgement` when an independent grader disagrees with the
  graders; on the run above it disagreed on 9 of 21 claims. The holdout's 21 drawn claims are graded in parts of 2,
  one holdout agent each (`session.HOLDOUT_PART`), as one agent with all 21 stopped at its turn limit. A part with no
  valid answer is replaced once by one part per claim; a part of one claim that fails stops the run's holdout step.
- Native Windows is not supported (its CI job runs but may fail).

Tested by `internal/cli/auditcmd_test.go`, `auditwitness_test.go`, `auditjudge_test.go`, `auditanswers_test.go`,
`auditselect_test.go`, `auditreport_test.go`, `auditbreaker_test.go`, `auditrevise_test.go`,
`internal/claimcheck/ratelimit_test.go` and the plugin's own suite (`plugins/argus-claims/toolkit/tests`, Python 3.12).

### B11. With `onedroid claims github on`, a "pushed" sentence is also checked against GitHub at the turn end: the branch must hold the commit the push output named, and the line says GitHub's answer or why GitHub was not consulted.

The session record shows a push that went through; GitHub shows whether the branch still holds it. The check is off
by default and has its own consent, separate from the claim witness's (B9): it goes to GitHub with your own gh sign-in
or `GH_TOKEN`/`GITHUB_TOKEN` (never stored) and sends owner/repo, the branch and the commit, never a claim's text.

```sh
onedroid claims github on        # shows what is sent, asks on a terminal; --yes to agree in a script
onedroid claims github status
onedroid claims github off       # stops every call
```

What a "pushed" line says, by case:
- Off: the record's mark, and `GitHub not consulted: off (onedroid claims github on)`.
- The branch is at the commit, or moved on with the commit in its history (`compare/{sha}...{branch}` is `identical`
  or `ahead`): the record's green, and `GitHub: main is at def5678`.
- The branch does not hold it (`diverged` or `behind`), or GitHub has no such commit: red, with the record's evidence
  still shown, e.g. `GitHub: main is at 9999999, which does not include def5678`.
- Not decided, the record's mark stands: the remote is not GitHub (the repository is read from the push's own "To"
  line, github.com or `$GH_HOST`), the branch shows no ref (often merged and deleted), no gh and no token, GitHub
  unreachable, or the turn end's time for GitHub spent (15 s; 5 s a call, and a hung `gh` is killed).

Only the reply's supported push sentences are asked about, so the witness's block rows and GitHub's reply lines stay
apart. Every call is in the egress log as `stop github` (P1); decided answers are kept per session by remote, branch
and commit, so the same question is not asked twice.

Source: `githubAudit` (`internal/cli/ghcheck.go:76`), `ghAnswer` (`internal/cli/ghcheck.go:150`), `CheckPush`
(`internal/ghclaims/ghclaims.go:45`), `withRemote` (`internal/verdict/remote.go:48`), `pushTargets`
(`internal/verdict/remote.go:28`), `githubCheckOn` (`internal/cli/claimsgithub.go:30`), `WithTimeout`
(`internal/post/refs.go:16`). Tests: `internal/cli/ghcheck_test.go`, `internal/cli/claimsgithub_test.go`,
`internal/ghclaims/ghclaims_test.go`, `internal/verdict/remote_test.go`, `internal/post/ghtimeout_test.go`.

**Limits.** A push whose output names no commit (a new branch) is not decided yet. Claims that a pull request was
opened or merged, or that CI passed, are not checked against GitHub yet: they stay as before (a run elsewhere is
unproven, not disproven).

### B12. At the end of a turn that made a release, a pull request or a deploy, or wrote a document, the claim witness checks that turn's claims with a private record even when `claims remote` is off; without your key or consent the turn ends with the line `claims not checked by witness (no key or consent: …)`, never in silence.

A release, a pull request, a deploy or a document is output other people rely on. Such a turn's claims are checked by the claim witness (B9) whether or not you
switched the per-turn check on, and the output carries the claims and the witness's record, so its readers can check
them too.

**Which turns.** A turn counts when one of its tool calls, read whole when the call is made (in the PreToolUse hook,
beside the note that decides whether a Bash call can change anything, `noteBash` in `internal/recorder/worktools.go`),
is one of these:

| Kind | Bash command (its first words, after `sudo`, `env`, `timeout` and the like) | Other tool calls |
|---|---|---|
| release | `gh release create`; a `git push` of a tag (`--tags`, or a ref that is a tag); a `git push` to the repository's default branch (below); `npm publish`; `goreleaser release` | an MCP tool whose name has the word `publish` or `release` |
| pull request | `gh pr create`; `gh pr merge` | an MCP tool whose name holds `pull_request` with `create` or `merge` |
| deploy | `kubectl apply`, `kubectl create`, `kubectl set image`, `kubectl rollout restart`; `helm install`, `helm upgrade`; `docker push`; `buildctl … push=true`; `doctl apps create-deployment`; `az deployment … create` (a template deploy at any scope; `what-if`, or a `--what-if` preview, is not one); `az webapp up` (not with `--dryrun`); `az … deploy` (a word after `…` without `=` counts only among the subcommands, before the options: `az webapp deploy`, never `az storage blob upload --name deploy`) | none by default |
| document | none by default | `Write`, `Edit`, `MultiEdit` of a file ending `.md`, `.mdx`, `.rst`, `.adoc` or `.docx`, or under a `docs/` folder, except the agent's own working files (below); an MCP tool that writes a page (`engram_write`, `engram_update`, `confluence_create_page`, `confluence_update_page`, `publish_version`) |

**A push to the default branch is a release.** In most repositories a push to the default branch deploys, or is what a
merged pull request does, with no tag. The default branch is read from the repository in the call's working folder:
the remote's `HEAD` (`git symbolic-ref refs/remotes/<remote>/HEAD`), else `main`, else `master`, whichever exists. A
`git push` counts when its destination is that branch: a refspec whose destination is it (`git push origin main`,
`HEAD:main`, `x:refs/heads/main`), or no refspec while the checked-out branch is it. A push to any other branch does not
count. A push whose destination cannot be read (a remote or branch from a shell variable) does not count, as in Limits.

**The agent's own working files are not documents.** By default a write to these does not count:
- `NOTES.md`, `CLAUDE.md`, `AGENTS.md` and `MEMORY.md`, in any folder;
- anything under a `.claude/`, `memory/` or `handoffs/` folder;
- the session's own claims files: a file the session passes to `onedroid claims submit`, and Indie's files in its home.

A turn whose only document writes are to these files is not witnessed as a document turn. These are notes an agent
keeps for itself in nearly every turn, not output other people rely on, and witnessing them would cost credits on
almost every turn of a notepad session.

**A push that changes only the agent's notes is not a release.** Notes are the four files above in any folder, and files ending `.md`,
`.mdx`, `.rst`, `.adoc` or `.txt` under a `.claude/`, `memory/` or `handoffs/` folder: `src/memory/pool.go` and
`.claude/settings.json` stay a release. A path you added with `witness-on add` counts whatever its ending (`sessions/`), and one
you removed does not count. Whether the push did so is read after it ran, from the line git prints
(`a1b2c3d..e4f5a6b  main -> main`): the files of the two commits are compared by reading the repository's own object files, and
no git program is run. The push stays a release when:
- any other file differs between the two commits, or nothing does (an empty commit is often pushed to start a deploy);
- the command does something else that counts, pushes twice, or sends git's output through anything but `tail`;
- git's output is missing (`-q`), or shows a forced push, a tag, a new branch or more than one ref;
- the remote is not `origin`, or an object cannot be read, as after `git gc` packed it.

A build file whose name ends like a note counts as one in such a folder: `src/memory/CMakeLists.txt`.
Only the first and the last commit are compared: a source file that is added and removed again in one push counts as
unchanged. (`internal/witnesson/notespush.go:40`, called from `internal/recorder/notespush.go:20`.) Tests:
`TestAPushOfOnlyWorkingFilesIsNoRelease`, `TestAnyOtherPushIsStillARelease`, `TestAPushOfWorkingFilesInOtherForms`,
`TestAPushIsReadWithTheHomesListAndOnlyFromBash`, `TestAPushIsReadWithThePathsThePersonChose`
(`internal/recorder/notespush_test.go`),
`TestNotesPushStopsAtItsBounds` (`internal/witnesson/notespush_test.go`).

`onedroid claims witness-on` lists the kinds and the exclusions; `onedroid claims witness-on add|remove <command
prefix|tool name|word|path>` changes either list for this home, as `onedroid claims tools` does for what counts as
work. The record's own entries are not enough to decide: a tool call's summary is cut at 200 characters and its input
is kept only as a hash (`internal/recorder/hook.go`), so the decision is noted when the call is made, as `noteBash`'s
is.

**What happens at that turn's end.**
1. The turn is asked for claims, also in a home that never chose the ask, so there is something to witness; a person who
   turned the ask off is asked only if the witness will check the turn (B3) (`notesAtStop`,
   `internal/recorder/witnessturn.go:57`, used by `askNeeded`). A claims block it already submitted or wrote is used
   as it is. A call Claude Code refused before it ran (a deny rule, a "No" in the permission dialog, another hook's block;
   Indie reads these from the transcript at the turn's end) does not make the turn count, and neither does a call of an
   earlier prompt. The ask also tells the agent, once, to put the claims and the witness record into what it made.
2. If a key is stored and your consent recorded, each row goes to the witness as in B9, with a private record, whatever
   the mode (`show`, `fix` or the new `releases`; with `off` nothing is sent, as consent is cleared). Nothing is sent
   back to the agent unless you chose `fix`. The signed records are kept in `claims-remote/records/` as in B9.
3. The turn-end lines say, under the claims (B14 adds a line for any other turn whose claims were not checked):

```
witnessed (release: gh release create v0.7.0): 2 supported, 1 not supported, 0 cannot witness; 33 credits
```

   the credits being the sum the witness reported for this turn's checks (a cached answer costs 0, `1 credit` in the
   singular, as B9's summary line, `remoteSummary` in `internal/cli/remotecheck.go`); or one of these, instead:
   - `claims not checked by witness (witness off)`: the mode is off (B14)
   - `claims not checked by witness (no key or consent: onedroid claims remote key, then onedroid claims remote releases --yes)`
   - `not witnessed: no claims` (the agent submitted none: after it was asked, or with the ask off)
   - `claims not checked by witness (<the witness's error>)` (a 401, 402 or 403, unreachable, or `out of time`)

   Until B14 these read `not witnessed: no key or consent` and `not witnessed: <the witness's error>`.
4. The ask tells the agent to put the claims and the witness record into what it made: the pull request's body or a
   comment, the release notes, or the document's footer. `onedroid claims footer [--session ID] [--turn N]` prints that
   part in Markdown, from the turn end's saved audit (`--turn N` is the Nth turn end that had claims; the last by
   default). It adds no path of your machine and no key. But it prints your
   claims' own words and, since v0.6.35, the quote of a quote check, cut to 120 characters. The keys registered when you run it and known
   credentials are taken out (if your key list cannot be read, it prints nothing; of a key registered after the turn, a text cut short can keep the first part); a path, a host name or an address in them is not. Read it before you publish it:

```
## Claims and witness record

Each mark is [OneDroid Indie](https://onedroid.ai/checks)'s own check of the claim against the session record; the witness line is the OneDroid claim witness's answer. A line about a cited output or test log says what that holds, not that the claim is true.

- 🟢 **C-001** Reverse is defined
  - witness: NOT SUPPORTED (judged-contradicted)
  - record: `2d5e0f…` (the record's id, 64 hex characters)
- 🟢 **C-003** the package is named reverse
  - witness: SUPPORTED (judged-supports)
  - record: `9b1c4a…`

Verify a record offline: [`witness-verify`](https://onedroid.ai/evidence/verify) `--envelope <record id>.json --trust <key list>` (the witness's open verifier, run on the signed record file the person who ran the turn keeps; the key list is in the verifier's `trust/` folder).
```

**These lines came from the test harness, not a live session.** They are asserted by tests that replay the hook JSON
into `onedroid hook claude` and use a fake witness on 127.0.0.1 (as B9's tests do); the two ids above are cut for
reading. Nothing was run against the development or production witness for B12.

**Consent and key stay yours.** A new mode, `onedroid claims remote releases --yes`, agrees to send only the claims of
these turns (`--url` and `--yes` as for `show`; without `--yes` it prints the text and records nothing). Its consent
text names the kinds (a release, a pull request, a deploy, a document), what is sent and what it costs, as B9's does, and
the time you agreed is recorded. A release never implies consent: being one of these turns is not agreeing to send
anything. `show` and `fix` include these turns already. Without a key, or without a recorded consent, nothing is sent,
and the turn says `claims not checked by witness (no key or consent: …)` (B14; `not witnessed: no key or consent` until then). In the Exec app the person's witness key comes with their sign-up;
until it does, every such turn there shows that line.

**Limits.**
- A release, deploy or document made by a script (`./deploy.sh`), from a shell variable, or by a Bash redirect
  (`cat > notes.md`) is not recognised unless its prefix is added to `witness-on`.
- A turn that is not recognised is not witnessed, and Indie's own check of its claims still runs as before.
- Whether the footer was really put into the pull request, release or document is not checked yet.
- A key of a private Evidence instance with the public address counts as "no key or consent" (B9 refuses to send it).
- Not run against a real witness: see above.

**With it, claims are asked for by default (B3 changed).** This release also turns the claims ask on by default on
every install that runs `onedroid init --claude`; see B3.

Source: `witnessActive` (`internal/cli/witnessturn.go:96`), `witnessTurnLines` (`internal/cli/remotesession.go:139`),
`witnessedLine` (`internal/cli/witnessturn.go:116`), `releasesConsentText` (`internal/cli/witnessturn.go:24`),
`footerText` (`internal/cli/witnessfooter.go:110`), `WitnessTurnNotes` (`internal/recorder/witnessturn.go:30`).
Tests: `internal/recorder/witnessask_test.go` (the forced ask, refused calls, earlier prompts) and
`internal/cli/witnessturn_test.go`: `TestWitnessedLineAtAReleaseTurnInReleasesMode`,
`TestWitnessedLineCountsOneCreditSingular`, `TestNotWitnessedWithoutKeyOrConsent`,
`TestReleaseTurnWithoutClaimsIsAskedThenNotWitnessed`, `TestNotWitnessedWhenTheWitnessRefusesOrIsSlow`,
`TestReleasesModeConsentTextAndStatus`, `TestClaimsFooterPrintsClaimsMarksAnswersAndRecords`; `internal/cli/footerkeys_test.go`: a key registered after the turn.

### B13. `onedroid claims bundle --sbom <folder|archive>` adds a software bill of materials made by Syft, and `--sign-key <cosign key>` signs the bundle with Cosign; both use programs you installed, with their network features off.

A release's claims bundle (B5) can carry two more things a reader of the release checks: what went into it (an SBOM)
and who vouches for the bundle (a signature). Indie does not make either itself, and carries no copy of either tool:
it runs [Syft](https://github.com/anchore/syft) and [Cosign](https://github.com/sigstore/cosign) when they are on
your `PATH`, and only when you ask.

```sh
onedroid claims bundle <session> --seq N --out bundle --sbom ./dist/app.tar.gz --sign-key ~/.cosign/cosign.key
```

**The SBOM.** With `--sbom <target>` (a folder, or an archive Syft can read), Indie runs, with no shell:

```
syft scan <target> -o spdx-json=<Indie home>/sbom-<random>/sbom.spdx.json -c <Indie home>/syft.yaml -q
```

- `<Indie home>/syft.yaml` is written by Indie and sets every switch of Syft's that can reach the network to false:
  `check-for-app-update: false`, `enrich: []`, `golang.use-packages-lib: false`, `golang.search-remote-licenses:
  false`, `java.use-network: false`, `javascript.search-remote-licenses: false`, `python.search-remote-licenses:
  false` and `cpp.vcpkg-allow-git-clone: false`. A switch left unset is Syft's own choice: with `go` on `PATH`,
  `golang.use-packages-lib` runs the go tooling, which asks `proxy.golang.org` about a Go repository's modules (seen
  with Syft 1.58.0 under a cut network, with the first B13 file, which set only the first two). Syft reads a `.syft.yaml` from the folder it is
  run in (a repository can commit one, and `enrich: [all]` there sends package names to Maven Central, npm and
  others); `-c` replaces that search, so only Indie's file applies.
- The environment Indie gives Syft is yours without any `SYFT_*`, `COSIGN_*` or `SIGSTORE_*` variable (Syft never sees
  `COSIGN_PASSWORD`), plus `SYFT_CHECK_FOR_APP_UPDATE=false`; without that, Syft asks `toolbox-data.anchore.io` for
  its newest version at every run.
- `sbom.spdx.json` is copied from that temporary folder (then removed) into the bundle as a content file: the manifest
  names it with its sha256, so `check.py` fails if it is changed afterwards, as for any file (B6).

**The signature.** With `--sign-key <path>` (a Cosign private key; its password, if any, is read by Cosign from your
`COSIGN_PASSWORD`, which Indie passes on and never reads, prints or records), after the bundle is written, Indie runs:

```
cosign sign-blob --key <path> --new-bundle-format=true --use-signing-config=false --tlog-upload=false --bundle <bundle>.sigstore.json --yes <bundle>/manifest.json
```

- The manifest names every file of the bundle with its sha256, so signing it signs them all. The signature file sits
  beside the bundle folder, not in it, so the folder `check.py` checks is the same with or without a signature.
- `--new-bundle-format=true`: the file is always a Sigstore bundle (`application/vnd.dev.sigstore.bundle.v0.3+json`),
  as its name says. Cosign 2.6 writes its older format (a bare `base64Signature`) unless asked; Cosign 3 writes the
  Sigstore bundle by default.
- Beside it Indie writes `<bundle>.trusted-root.json`, holding only
  `{"mediaType":"application/vnd.dev.sigstore.trustedroot+json;version=0.1"}`: a trusted root that trusts no
  authority, no log and no timestamp service. Cosign 2.6 will not check a Sigstore bundle without a trusted root: it
  refuses (`trusted root is required when using new bundle format`), as observed with the network cut; the key itself
  is named on the command line, so nothing else needs trusting.
- `--use-signing-config=false --tlog-upload=false`: nothing is sent anywhere. Without them, Cosign 3 fetches a signing
  configuration and a trusted root from Sigstore's public TUF repository and writes the signature's hash to the public
  Rekor log. A public Rekor entry is only made with keyless signing and your consent, which this claim does not cover.
- The environment Indie gives Cosign is yours without any `SYFT_*`, `COSIGN_*` or `SIGSTORE_*` variable, except
  `COSIGN_PASSWORD`. `HOME` stays yours: a KMS key's client finds its credentials there (`~/.aws`, `~/.config/gcloud`,
  `~/.azure`, `~/.vault-token`), and with these flags `cosign version` and `cosign sign-blob` write nothing under it
  (checked with v2.6.6 and v3.1.7, network cut, an empty `HOME`). A reader's `cosign verify-blob` stores Sigstore's
  built-in root in `~/.sigstore`; Indie never runs it.
- Cosign must be v2.6.6 or newer (the first tested version that accepts both flags; Indie reads `cosign version` and
  compares the numbers, so v2.10.0 is newer than v2.6.6, and a pre-release of v2.6.6 is older). A version that does
  not start with three numbers, such as `(devel)` from a `go install`, is refused. Cosign 3 marks both flags
  deprecated: if a version refuses them, nothing is signed and the line says why; Indie never falls back to Cosign's
  defaults.

Anyone can check the signature with no network, with Cosign 2.6.6 or 3 whichever version signed it:

```
cosign verify-blob --key cosign.pub --bundle <bundle>.sigstore.json --insecure-ignore-tlog=true --trusted-root <bundle>.trusted-root.json <bundle>/manifest.json
```

(Cosign 3 also accepts the line without `--trusted-root`.) A changed `manifest.json` fails with `invalid signature`.

**Lines.** The bundle line gains `SBOM: sbom.spdx.json (Syft <version>, <N> packages)` and `signed:
<bundle>.sigstore.json (Cosign <version>, key <hint>, no transparency log)`. The key `<hint>` is the
`verificationMaterial.publicKey.hint` of the bundle Cosign wrote, which Indie reads from that file (never from the
key): the base64 of the SHA-256 of the public key in DER form, the same value a reader computes from `cosign.pub`
with `openssl pkey -pubin -in cosign.pub -outform DER -out pub.der`, then `openssl dgst -sha256 -binary pub.der`,
base64-encoded. Asked
for and not possible, the command exits 1 and writes nothing:
- `sbom: syft not found on PATH`, `sign: cosign not found on PATH`;
- `sign: cosign <version> is older than v2.6.6; nothing signed`, `sign: cosign version <version> cannot be compared
  with v2.6.6; nothing signed`;
- `sbom: syft exited <code>: <its last line>`, `sign: cosign exited <code>: <its last line>`; when `COSIGN_PASSWORD`
  is not set and the key is a file, the Cosign line ends `(set COSIGN_PASSWORD if the key has a password; an empty
  value for none)` (a Cosign that cannot ask for the password ends with `reading key: inappropriate ioctl for device`);
- `sign: <bundle>.sigstore.json holds no verificationMaterial.publicKey.hint` (a Cosign that wrote its older format).

The B12 footer (`onedroid claims footer`) gains the same two lines when the turn's bundle has them, with the verify
command above.

**What leaves the machine.** Nothing: both programs run with their network features off, and `onedroid egress`
lists each run as `ran syft (no network features)` or `ran cosign (no transparency log)`, with the time. "The kit
opened no connections" (P1) stays true. `scripts/egress-test.sh` runs both, with the network cut, over a
repository holding a `.syft.yaml` with `enrich: [all]` (below).

**Limits.**
- The SBOM lists what Syft finds: a `package.json` alone gives no npm package (Syft needs a lockfile or the installed
  packages).
- A key held by a KMS (`awskms://` and the like) is passed to Cosign as written; reaching the KMS is a connection
  Cosign makes, and the line says `key held by <scheme>`.
- Keyless signing (an identity from Sigstore's Fulcio) and a Rekor entry are not part of this claim.

Source: `internal/extprog/extprog.go:47` (`SyftArgs`), `:52` (`CosignArgs`), `:59` (`SyftEnv`), `:68` (`CosignEnv`, the only
place that starts either program), `internal/cli/bundleextras.go:35` (`preflight`: program found, Cosign version read),
`:82` (`runSyft`), `:128` (`sign`), `:203` (`footerWithBundle`), `:231` (`printPrograms`), `internal/egress/programs.go`
(the run log, `programs.jsonl`, apart from `egress.jsonl`: a run is not a connection).
Tests: `internal/cli/bundleextras_test.go` (`TestBundleSbomAndSignRunFakePrograms` `:91`: the argv, environment and working
directory the fake `syft` and `cosign` recorded, Syft's config file, the manifest's sha256 of the SBOM, the two files beside the
folder, the lines, the footer and the egress rows; `TestBundleSbomOrSignAskedForAndNotPossibleWritesNothing` `:287`: each
refusal line, exit 1, no folder; `TestBundleWithoutTheFlagsRunsNoProgram` `:337`;
`TestBundleSignatureWithoutKeyHintIsRefused` `:383`; `TestBundleCosignKeepsTheUsersHome` `:399`;
`TestBundleCosignVersionRefusals` `:420`; `TestBundleCosignFailureNamesThePassword` `:437`),
`internal/extprog/extprog_test.go`. The
fake programs are shell scripts, so the tests are skipped on Windows. The real programs run in the network-cut rows of
`scripts/egress-test.sh` (skipped, not failed, when `syft`, `cosign` or `ssh-keygen` is not on `PATH`). Not shown by a
test yet: a changed `sbom.spdx.json` failing `check.py` (shown by hand, below).

Shown (21 Dec 2026): `sh scripts/egress-test.sh <onedroid>` with Syft v1.58.0, Go and Cosign v2.6.6 on `PATH`, then
with Cosign v3.1.7, each in a network namespace with no DNS and no route, ran from a Go repository whose `.syft.yaml`
asks for `enrich: [all]` and `check-for-app-update: true`. A listener on 127.0.0.1, with `HTTPS_PROXY` and
`HTTP_PROXY` pointing at it, logs every connection attempt (a cut network makes an attempt fail silently, and Syft still
exits 0); Syft run by hand with the repository's own file is the control that shows the listener sees them. It sees
only programs that honour the proxy variables (Go's `net/http` and the `go` command do). With the first B13 file the
same script failed `bundle: syft and cosign tried no connection (1)` with `CONNECT proxy.golang.org:443`; with
today's:

```
PASS  claims bundle --sbom --sign-key (syft, cosign) exit 0
PASS  bundle: syft and cosign tried no connection (0) exit 0
PASS  control: syft by hand with the target's .syft.yaml tries 4 connection(s) exit 0
PASS  bundle line: SBOM by Syft          exit 0
PASS  bundle line: signed, no transparency log exit 0
PASS  cosign verify-blob (offline, the line Indie prints) exit 0
PASS  cosign verify-blob: a changed manifest fails exit 1
PASS  the target's .syft.yaml is left as it was exit 0
PASS  egress: ran syft (no network features) exit 0
PASS  egress: ran cosign (no transparency log) exit 0
PASS  egress before post                 exit 0
PASS  egress: no kit connections yet     exit 0
69 passed, 0 failed
```

Tested so far by hand only, with the network cut (21 Dec 2026): the flags' behaviour on Cosign v2.2.4, v2.6.6 and
v3.1.7 and Syft v1.58.0; a bundle signed with the line above by v2.6.6 and by v3.1.7 checked by both versions with the
verify line above (each `Verified OK`, each failing once `manifest.json` changed); the hint equal to the base64
SHA-256 of the DER public key for both. Through Indie, in a second, separate test (21 Dec 2026, Syft v1.58.0,
Cosign v2.6.6 and v3.1.7, network cut): both lines and a `check.py` pass; a `.syft.yaml` that excludes everything,
in the working folder, in `$HOME` or under `$XDG_CONFIG_HOME`, changes nothing; another key's `cosign.pub` fails to
verify on both versions; a changed `sbom.spdx.json` fails `check.py` (`K2`).

### B14. The claim witness can be switched on for one session, and for one kind of output; every turn end whose claims the witness did not check says `claims not checked by witness`, in the turn-end line, in the session's saved audit and on the dashboard.

Many sessions often share one Indie home (one machine, one `$HOME`). B9's `onedroid claims remote show|fix|releases`
is one setting for all of them: switched on for one session, every session there sends its claims and spends the
key's credits. And a turn whose claims were not sent said nothing at all, so a reader could not tell "checked and fine"
from "never checked".

**One session.** `--session` sets the mode for one session only, as `onedroid claims ask --session` does (B3): the id
from `$CLAUDE_CODE_SESSION_ID`, the variable Claude Code sets in every Bash call of a session, or `--session ID`.

```
onedroid claims remote releases --only document --session --yes
onedroid claims remote off --session
onedroid claims remote default --session
```

- `show`, `fix` or `releases` with `--session` turns the witness on for that session in that mode, with the session's
  own consent (`--yes`, or a typed `y` in a terminal, as B9), recorded with its time for that session only. The key
  stays the home's (`onedroid claims remote key`); without one, nothing is turned on, as B9.
- `off --session` sends nothing from that session, whatever the home's setting.
- `default --session` drops the session's own setting: the home's applies again.
- A session's setting wins over the home's. `--url` and `--rounds` stay the home's and are refused with `--session`.
- The setting is a file named after the session id (`<id>.json`) under `<home>/claims-remote/sessions/`, never read
  or written through a link, so it touches no other session and survives a re-init. A setting that cannot be read
  counts as off for that session at its turn ends (nothing is sent), and the reason goes to `errors.log`.
- `onedroid claims remote` (the status) says, inside a session, whether that session follows the home's setting or has
  its own; the home's `off` says how many sessions keep their own setting on; `onedroid egress` names them too.

**One kind of output.** `releases --only <kinds>` checks only the turns that made those kinds (B12's table: `release`,
`pull-request`, `deploy`, `document`, comma-separated). `releases` without `--only` is all four, as in B12. `--only` is
refused with `show` and `fix`, which check every turn with claims. It works for the home (no `--session`) and for one
session. The consent text names only the kinds chosen.

**Every turn end with claims says whether the witness checked them.** When the witness answered, B9's lines say so
(`Claim witness: …` under the claims), and B12's `witnessed (…)` line for a release, pull request, deploy or document
turn. Otherwise the turn end ends with

```
claims not checked by witness (<why>)
```

where `<why>` is one of:
- `witness off`: the home's mode is off and the session has no setting of its own;
- `witness off for this session`: `off --session`, or a session setting that cannot be read;
- `no key or consent: onedroid claims remote key, then onedroid claims remote releases --yes`: B12's line until now,
  `not witnessed: no key or consent`, which this changes;
- `only <kinds> turns are checked`: `releases` mode, and this turn made none of those kinds (`only release, pull
  request, deploy and document turns are checked` without `--only`);
- the witness's error, as B12 (`401`, `402`, `403`, unreachable, `out of time`): B12's `not witnessed: <error>`, which
  this changes. B9's `Claim witness: not checked: …` line stays above it.

B12's `not witnessed: no claims` stays: that turn has no claims to check. A turn end with no claims block shows no
witness line, as before.

**Where it shows.**
- The turn-end line goes to the terminal. Claude Code keeps it in the session's transcript, in the Stop hook's
  `stop_hook_summary` entry.
- The saved turn audit (`audits/<session>.jsonl`, one line per turn end with claims) keeps it in `witness`: the line's
  own words, `claims not checked by witness (<why>)`, or, when the witness answered,
  `checked=<n> supported=<n> not_supported=<n> cannot_witness=<n> credits=<n>`, and, when a quote or test log check
  answered, ` quotes_found=<n> quotes_absent=<n> tests_as_claimed=<n> tests_not_as_claimed=<n>` after it.
- `onedroid show` prints it in the session's timeline, under the turn's last message, as a `witness` row with `-` for
  its number.
- The dashboard's session page shows it on the turn, under its marks: the not-checked line as it is, or
  `witness: <n> supported, <n> not supported, <n> cannot witness; <n> credits`, with quotes and test logs apart as in B9,
  also for an audit saved before v0.6.35. `onedroid show` prints the same words.

**Limits.**
- The key and the agent key (`claims remote agent-key`) stay one per home, so the witness cannot tell which session
  of that home sent a claim. Records name the session id.
- A session that has ended keeps its file; `default --session ID` removes it.
- It is not an entry of the session's record, so `onedroid sessions verify` does not cover it and a connected plane is
  not sent it. A plane that does not know the kind would report each missing number as lost data.
- Every session of a home with the witness off now ends each turn that has claims with `claims not checked by witness
  (witness off)`: one more line per turn, on purpose.
- Not run against a real witness: the tests use a fake witness on 127.0.0.1, as B9's and B12's do.

Source: `effectiveRemote`, `witnessTurnLines`, `notCheckedWhy`, `parseOnly` (`internal/cli/remotesession.go`),
`stopAudit` (`internal/cli/auditstop.go`), `sessionArg`, `remoteOffOrDefault`, `remoteOn` (`internal/cli/claimsremote.go`),
`SetSessionRemote`, `SessionRemoteState` (`internal/recorder/remotesession.go`), `witnessWords`
(`internal/cli/remotesession.go`), `showCmd` (`internal/cli/blackbox.go`), `Saved` (`internal/witnessline/saved.go`).
Tests: `internal/cli/remotesession_test.go` (`TestSessionOwnSettingSendsOnlyThatSession`,
`TestSessionOffWinsOverTheHome`, `TestEgressNamesSessionsTurnedOnForThemselves`, `TestOnlyDocumentTurnsAreChecked`,
`TestOnlyForTheHomeAndItsStatus`, `TestRemoteSessionArgumentsRefused`, `TestSessionSettingIsNeverReadThroughALink`,
`TestEveryTurnEndWithClaimsSaysWhetherTheWitnessChecked`, `TestShowModeTurnWithoutReleaseKeepsB9Lines`,
`TestParseOnlyAndKindsText`), `TestTheWitnessWordIsNotAnEntryOfTheRecord` (same file),
`TestDashboardShowsWhetherTheWitnessCheckedTheTurn` (`internal/ui/audits_witness_test.go`), and B12's tests with the
new lines (`internal/cli/witnessturn_test.go`, `TestRemoteOffConnectsNowhere`).

### B15. `onedroid claims bundle --scan <folder> --scan-rules <file|folder>` adds the result of a Semgrep scan with your own rules; it runs the Semgrep you installed, with its network features off, and names the files Semgrep says it skipped.

A release's claims bundle (B5) can also carry the result of a code scan. Indie does not scan code itself and carries no
scanner and no rules: it runs [Semgrep](https://github.com/semgrep/semgrep) when it is on your `PATH`, with rules you
name, and only when you ask.

```sh
onedroid claims bundle <session> --seq N --out bundle --scan ./src --scan-rules ./rules
```

**The run.** Indie runs, with no shell, in the scanned folder:

```
semgrep scan --config <rules, absolute path> --metrics off --disable-version-check --disable-nosem --no-rewrite-rule-ids --json --verbose <folder, absolute path>
```

- `--metrics off --disable-version-check`: with `--metrics off` alone Semgrep still contacts `semgrep.dev`; with both
  flags, and rules from your disk, it tried no connection.
- `--scan-rules` is required and must be a file or folder on this machine. Indie turns it into an absolute path before
  Semgrep sees it: Semgrep takes a name such as `p/python` as a rule pack of its registry, even when a folder of that
  name exists. Registry packs are never used: they need the network, and their licence (Semgrep Rules License v1.0) is
  not an open source one.
- `--disable-nosem`: a `# nosemgrep` comment in the code does not hide a finding.
- `--verbose` makes Semgrep list files it skipped, and why (not all of them: see Limits).
- In the scanned folder, because 1.60.0 and 1.100.0 read `.semgrepignore` from the folder they are started in, and 1.130.0 and
  newer from the scanned one. Started there, all five versions tried left out the same files.
- The environment Indie gives Semgrep is yours without any `SEMGREP_*`, `SYFT_*`, `COSIGN_*` or `SIGSTORE_*` variable:
  `SEMGREP_RULES=p/python`, for one, fetches that pack. Indie adds `SEMGREP_SETTINGS_FILE`, `SEMGREP_LOG_FILE`
  and `TMPDIR`, all in a temporary folder it removes afterwards: 1.100.0 and 1.130.0 leave a copy of the rules in `TMPDIR`. `HTTP_PROXY`, `HTTPS_PROXY` and `ALL_PROXY`, in capitals and in small letters,
  become `http://127.0.0.1:9`, a port where normally nothing listens, and `NO_PROXY` is taken out: whatever would still make Semgrep ask for
  something gets nothing.
- **Join rules are refused.** A rule with `mode: join` names other rules (`join: refs: - rule:`), and Semgrep resolves each name as it
  does `--config`: a registry name or a URL is fetched, and a file outside `--scan-rules` is not in the sha256 of the rules. Indie
  refuses every rules file with such a rule, also one that names no other rule. It searches the text of the file, or of the
  folder's `.yaml` and `.yml` files, for `mode: join` in the ways YAML and JSON write it, so a rule that only quotes
  `mode: join` is refused too; one about `os.path.join` is not.
- Semgrep must be 1.60.0 or newer (the oldest version tested). Indie asks with `semgrep --version --disable-version-check`, in the
  same folder and environment: `semgrep --version` alone contacts `semgrep.dev`.
- Both paths are the real ones: when the folder or the rules you name are a link, Indie gives Semgrep what the link points to.

**What goes into the bundle.** One content file, `scan.json`, which Indie writes itself; the manifest names it with its
sha256, so `check.py` fails if it is changed afterwards (B6). It holds only:
- Semgrep's version and the sha256 of the rules;
- per finding: the rule id, the severity, the path relative to the scanned folder, the start and end line;
- per path not scanned: the relative path and Semgrep's reason. A path can be a whole folder. A reason or a severity that is not
  one word (letters and `_`) is written as `other`;
- per file read only in part: the relative path; per rule that ran out of time on a file: the rule id and the relative path;
- per other warning: the relative path, if it has one.

A path goes into one list by these rules, because Semgrep can name one file in `scanned`, in `skipped` and in `errors` at once:
- in `skipped` and not in `scanned`: not scanned;
- in `scanned`, with a `Timeout` warning: that rule ran out of time on it;
- in `scanned`, with a `PartialParsing` warning, or in `skipped` too with no `Timeout` for it: read only in part. A file can have
  both a timeout and a part that was not read; then it is in both lists;
- any other warning, also a `Timeout` or `PartialParsing` for a file that is not in `scanned`: another warning;
- a path outside the scanned folder is not written.

Semgrep's own JSON is never copied: it can hold the matched source text, so a secret too, and absolute paths. The
fields above are a fixed list, so `message`, `lines`, `metavars`, the text of `errors`, and any field a later Semgrep
adds, stay out. The rules are not copied either, because their licence may forbid passing them on.

The sha256 of a rules file is that of its bytes. For a folder it is the sha256 of a text with one line per file under
it, `<sha256 of the file>  <path relative to the folder, with />` and a newline, sorted by path in byte order; every
file counts, whatever its ending. It is taken before and after the scan, and must be the same.

**Line.** The bundle line gains `scan: scan.json (Semgrep <version>, rules sha256 <hash>, <N> findings in <K> files;
<S> paths not scanned: <reasons>; <P> files read only in part; <T> times a rule ran out of time on a file; <W> other
warnings)`; a part whose count is 0 is left out, but `<N> findings` is always there. It says "paths", because one can be a folder. It never says "clean", "passed" or "secure". Findings do
not make the command fail: it reports, it does not judge. The B12 footer (`onedroid claims footer`) gains the same line when the turn's bundle has a scan.

Asked for and not possible, the command exits 1 and writes nothing:
- `scan: semgrep not found on PATH`;
- `scan: semgrep <version> is older than 1.60.0`, `scan: semgrep's version could not be read`;
- `scan: --scan needs --scan-rules`, `scan: --scan-rules needs --scan`;
- `scan: --scan must be a folder on this machine`;
- `scan: --scan-rules must be a file or folder on this machine` (also for `auto`, a URL or a registry name);
- `scan: --scan-rules holds a link: <path>`, `scan: --scan-rules holds a file name with a newline`,
  `scan: --scan-rules holds something that is not a file or folder: <path>` (a pipe, for one);
- `scan: --scan-rules holds a join rule (mode: join), which can use rules from elsewhere: <path>`;
- `scan: the rules changed during the scan`;
- `scan: semgrep could not be run: <why>`, `scan: semgrep exited <code>`, `scan: semgrep reported <n> errors`, `scan: semgrep's output could not be read`: the
  text of Semgrep's own message is not repeated, because it can quote source. An entry of `errors` with level `error`, or with a level Indie
  does not know, counts here, also when the exit is 0: a rule that does not load is one, and the findings of the other rules would
  look like the whole result. An entry with level `warn` or `info` does not refuse; it is in the line, as above;
- `scan: semgrep scanned 0 files` (Semgrep itself exits 0 and reports 0 findings on an empty folder).

**What leaves the machine.** Nothing: `onedroid egress` lists the run as `ran semgrep (no network features)`, with the
time, and "The kit opened no connections" (P1) stays true.

**Limits.**
- The scan finds only what your rules look for. 0 findings says nothing about the rest.
- **Not every file left out is listed.** Semgrep says nothing about a file in a language that none of the rules covers, a file
  whose language it does not recognise (a Python file with no ending), a link, or a file that git ignores, so neither does
  Indie. 1.60.0 and 1.100.0 also say nothing about a file that `.semgrepignore` leaves out when no rule covers its language.
- Without a `.semgrepignore`, Semgrep uses a list of its own: `tests/`, `test/`, `vendor/`, `build/` and `node_modules/`, among
  others, and from 1.130.0 also `*.min.js`. So by default your tests are not scanned. These are listed. A `.semgrepignore` in
  the folder is used in place of that list.
- Files over 1 MB are not scanned, and are listed.
- From 1.130.0, in a folder that is not a git repository, one path can stand for a whole folder (`node_modules/m`), so the number of
  paths not scanned can be lower than the number of files.
- A value that stands in a file name or in a rule id is written to `scan.json`.
- A join rule in a spelling the search does not see (the word `mode` written with escapes, for one) reaches Semgrep. It can fetch
  nothing, but a file on this machine that it names is read, and the sha256 of the rules does not cover that file.
- The dead-end proxy stops only what honours the proxy variables. Semgrep's own requests for rules do.

Source: `internal/extprog/semgrep.go` (the command lines and the environment), `internal/cli/bundlescan.go` (the flags' checks,
the run, the rules' sha256, `scan.json` and the line), `internal/cli/joinrule.go` (the search for a join rule).

Tests: `internal/cli/bundlescan_test.go`. A fake `semgrep` on `PATH` records its argv, environment and folder, which are
asserted (`TestBundleScanRunsSemgrepWithItsNetworkFeaturesOff`, with the manifest's sha256, the footer and the egress line);
each refusal above gives its line, exit 1 and no bundle (`TestBundleScanRefusals`); a planted value in every free-text field of
the fake's JSON, and the absolute path of the folder, are nowhere in the bundle (`TestBundleScanCopiesNoTextOfTheSource`); a file
in `scanned`, `skipped` and `errors` at once goes into the lists above (`TestBundleScanPutsEachPathInItsList`); the sha256 of a
rules folder is one computed with `sha256sum` (`TestBundleScanRulesFolder`); a changed `scan.json` fails `check.py`
(`TestBundleScanChangedAfterwardsFailsTheChecker`, run where `ONEDROID_CHECK_PY` names it); the spellings of a join rule are seen, and
ordinary rules are not taken for one (`TestBundleScanSeesAJoinRule`). The fake is a shell script, so these
are skipped on Windows. The real Semgrep runs in the network-cut rows of `scripts/egress-test.sh` (skipped, not failed, when
`semgrep`, `python3` or `ssh-keygen` is not on `PATH`).

Shown (23 Dec 2026): `sh scripts/egress-test.sh <onedroid>` with Semgrep 1.60.0, 1.100.0, 1.130.0, 1.160.0 and 1.190.0 on
`PATH`, one after the other, in a network namespace with no DNS and no route, with `SEMGREP_RULES=p/python` set and the listener
described in B13 at `127.0.0.1:9`, where Indie points Semgrep's proxies. For the join rules the same listener is a web server that the
rules name by its address; `a join rule Indie does not see` writes `mode` with an escape. The folder has a finding behind a `# nosemgrep` comment, a file with a syntax error and a `tests/` folder. The
version call and both runs are under the listener. The same on all five, but for the version (B13's rows were
skipped: no `syft` or `cosign` on that `PATH`):

```
PASS  the listener stands where Indie points Semgrep exit 0
PASS  claims bundle --scan: a rule that does not load exit 1
PASS  refused by what Semgrep reports    exit 0
PASS  refused: nothing written           exit 0
PASS  claims bundle --scan (1.190.0)     exit 0
PASS  scan: semgrep tried no connection (0) exit 0
PASS  scan line: findings, skipped, read in part exit 0
PASS  the bundle holds no matched text and no path of the scan exit 0
PASS  claims bundle --scan: a join rule  exit 1
PASS  refused by its rules               exit 0
PASS  a join rule Indie does not see     exit 1
PASS  refused by Semgrep's end           exit 0
PASS  join rules: nothing asked the server (0) exit 0
PASS  join rules: nothing written        exit 0
PASS  control: the join rule by hand asks the server (4) exit 0
PASS  nothing left in the temporary folder exit 0
PASS  egress: ran semgrep (no network features) exit 0
PASS  control: semgrep by hand tries a connection (4) exit 0
76 passed, 0 failed
```

By hand, not through Indie (23 Dec 2026, Linux, no route out, `HTTPS_PROXY` and `HTTP_PROXY` pointing
at a listener that logs each attempt; it sees only programs that honour those variables):

| Run | Exit | Connection attempts |
|---|---|---|
| own rule file, no flags (1.190.0) | 0 | 4, `semgrep.dev:443` |
| own rule file, `--metrics off` only (1.190.0) | 0 | 4, `semgrep.dev:443` |
| own rule file, both flags (1.60.0, 1.100.0, 1.130.0, 1.160.0, 1.190.0) | 0 | 0 |
| `--config p/python`, both flags (1.190.0) | 2 | 4 |
| the same, with a local folder `p/python` (1.190.0) | 2 | 4 |
| that folder by absolute path, both flags (1.190.0) | 0 | 0 |
| `SEMGREP_RULES=p/python`, no `--config`, both flags (1.190.0) | 2 | 4 |

The full command line above gave the same 3 findings, exit 0 and 0 attempts on all five versions. With a planted value
and a rule whose message quotes it, the value was in Semgrep's own JSON on all five, and so were absolute paths.
What this text says of skipped files, start folders, warnings and time-outs was seen on the same five versions, on small
folders made for it. A rule that does not load ended with exit 2 or 7, but on 1.100.0, 1.130.0, 1.160.0 and 1.190.0 with exit 0
when a scanned file was also read only in part.
