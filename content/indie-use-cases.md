---
title: What you can do with OneDroid Indie
nav: What you can do
description: Problems people have with AI agents, and the exact steps to solve each one with OneDroid Indie, by role.
section: OneDroid Indie
order: 45.2
---

OneDroid Indie checks what your Claude Code agents said they did against the record of what they did. In a
repository that opts in, it also records what each ticket cost in AI tokens. It refuses a prompt or tool call that
carries a key you registered, and raises an alert on other credentials it recognises. It runs on your own machine.
Nothing leaves it unless you run a command that sends it, or turn on the optional claim witness check (a separate OneDroid service, described below).

## Start from your problem

Find your role and your problem, then follow its link. The last column says when another case fits better. The table for all
three products is on the [overview](/#start-from-your-problem).

| You are | What you want | Use this instead when |
|---|---|---|
| **Developer** | [Catch the agent saying "done" when it is not](#developer-catch-the-agent-saying-done-when-it-is-not) | Your agent is not Claude Code: [check one claim at a time with the claim witness](/claim-witness-use-cases#developer-check-a-test-claim-before-you-believe-it). |
| **Developer** | [Get back a file the agent changed or deleted](#developer-get-back-a-file-the-agent-changed-or-deleted) | |
| **Product owner** | [A record of agent work that someone else can check](#product-owner-a-record-of-agent-work-that-someone-else-can-check) | Your agents are not Claude Code, or reviewers should read the records online: [claim witness: a signed record of what each agent claimed](/claim-witness-use-cases#product-owner-a-signed-record-of-what-each-agent-claimed). |
| **Knowledge worker** | [Check an AI report against its sources](/claim-witness-use-cases#knowledge-worker-check-an-ai-report-against-its-sources) (claim witness) | The report is published as a web page: [check a report that is published on the web](#knowledge-worker-check-a-report-that-is-published-on-the-web). |
| **Content manager** | [Write so agents can check you](/claim-witness-use-cases#content-manager-write-so-agents-can-check-you) (claim witness) | Your agents should answer from today's version of a page: [Engram: answer from today's version of a page](/engram-use-cases#agent-builder-answer-from-todays-version-of-a-page). |
| **Team lead** | [The same checks for every developer on a repository](#team-lead-the-same-checks-for-every-developer-on-a-repository) | Your team needs one shared agent memory: [Engram: one shared memory, with permissions per team](/engram-use-cases#team-lead-one-shared-memory-with-permissions-per-team). |
| **Engineering manager** | [The AI token cost of each ticket](#engineering-manager-the-ai-token-cost-of-each-ticket) | |
| **Security lead** | [Refuse your own keys before the model sees them](#security-lead-refuse-your-own-keys-before-the-model-sees-them) | Agent memory must live in your own database: [Engram: agent memory in a Postgres you own](/engram-use-cases#security-lead-agent-memory-in-a-postgres-you-own). |

Each case ends with links to the detail pages that show each step's real output and the source code behind it.

To show Indie to others in one sitting, in a real Claude Code session with the exact prompts, follow the
[live walkthrough](/indie-walkthrough).

## Before you start

**Install Indie** once per machine. On Linux and macOS, one way is:

```sh
go install github.com/OneDro1d/onedroid-indie/cmd/onedroid@latest
export PATH="$(go env GOPATH)/bin:$PATH"
onedroid version
```

`go install` needs Go 1.24 or newer. `onedroid version` prints one line that starts with `onedroid` and the version.
Homebrew (`brew install --cask OneDro1d/tap/onedroid`) and a checked release archive also work, and on Windows you use
WSL: see [install](/indie#a00-indie-installs-on-linux-and-macos-with-go-install-homebrew-or-a-checked-release-archive-on-windows-it-runs-in-wsl).
Indie records Claude Code only.

**Turn on recording**, once per machine:

```sh
onedroid init --claude --claims-ask
onedroid doctor
```

You should see `Recording is on: 11 hooks added to` and your settings file, then in a few lines what is kept and how to turn things
off. `onedroid init --claude --details` says it at length, with this machine's public key. `onedroid doctor` prints `OK: every hook is installed and runs, ...`. It exits 1
when a hook was removed, the binary moved, or tool calls were missed. Run it whenever you are not sure Indie is still
recording.

**After you update from a version before v0.6.41,** run `onedroid init --claude` once more. It writes the folder of your record into the
hooks' commands, so a project's settings cannot move it. Your choice about the claims ask stays as it was. Then run
`onedroid ui stop` and `onedroid ui`, and open the new link. If you use a private Evidence instance, ask its operator for the key
list (a file or an address) and its fingerprint. Then run `onedroid claims remote url https://... --keys <file or address>` in a
terminal, compare the fingerprint it shows, and take the key. Nothing is sent to the instance before that.

**See what your agents did.** The record stays on your machine, private to your user.

- `onedroid ui` prints a link, `OneDroid Indie dashboard: http://127.0.0.1:<port>/?key=<key>`. Open it: it signs that
  browser in. The page has "Is it recording?", "Credential alerts" and "Sessions", and refreshes itself. `onedroid ui stop`
  stops it. The page answers only on this computer (a loopback address such as 127.0.0.1), and only in a browser that has opened
  the link. Whoever has the link can read the page from this machine while the dashboard runs.
- `onedroid sessions` lists your recorded sessions. Use a session id from it wherever a step below says `<session>`.
- `onedroid egress` shows what Indie itself sent, and where. On a new setup it prints `The kit opened no connections.`
- How much prompt text the record keeps: `onedroid text short` (the default, the first 200 characters),
  `onedroid text full`, or `onedroid text hash` (only a sha256).
- To remove Indie, run `onedroid uninstall --claude` before you delete the binary. `--purge` also deletes the record: it asks you to
  type `purge` in a terminal, and a script of your own needs `--yes`. One signed line stays in `~/.valor/purges.jsonl`: when, how many
  sessions, from where. You may delete it.

Details: [Dashboard](/indie-dashboard), [Privacy](/indie-privacy).

## Developer: catch the agent saying done when it is not

**The problem.** "Claude Code tells me the work is done and the tests pass. Then I find the tests fail, or a file it
named is not there. I can't read every tool call to find out."

**What Indie does about it.** A *turn* is one prompt and everything the agent does until it replies. A message that arrives while it
works belongs to the same turn. At the end of
every turn that changed something, Indie checks each claim the agent makes against the session record. You see one
line per claim with a mark. A claim the record contradicts goes back to the agent automatically, to fix. So does a claim it does
not back, unless it is only a sentence of the reply beside proven claims.

**How to do it.**

1. Do [Before you start](#before-you-start). There is nothing else to set up.
2. Start Claude Code and work as usual.
3. At the end of a turn that changed something, read the line Claude Code shows, for example
   `OneDroid Indie · 4 claim(s): 4 🟢`, then one line per claim:

   | Mark | Meaning |
   |---|---|
   | 🟢 proven | the record backs it: the last test run exited as said, the cited file line exists |
   | 🔴 disproven | the record says otherwise: "tests pass" after a run that exited 1 |
   | 🟠 unproven | checkable, but not backed: the cited command never ran as its own call, the test run ran no test, or the code changed after the tests passed |
   | ⚪ not checkable | an absence, a promise or a judgement |

4. A turn with a 🔴 claim, or with a 🟠 claim the agent submitted, goes back to the agent with what would prove each claim. This
   happens at most twice per prompt. You do nothing. A 🟠 sentence of the reply is only shown to you when every submitted claim is
   clean and at least one is 🟢, unless it says the tests pass and the last test run failed
   or the code changed after that run, or it says that a named command went well and the record has no run of it
   ("`make build` succeeded.").
5. To see one turn in full, run `onedroid verdict` (newest session, last reply) or
   `onedroid verdict <session> --seq <N>` (the reply that ended turn `<N>`). It prints `WHAT IT SAID`, `WHAT IT DID`
   and `WHAT THIS CANNOT SEE`.
6. If you only want to see the marks, and never send a claim back, run `onedroid claims fix off`.

**Optional: have the claim witness read the test output too.** Indie's mark compares a claim with the session record.
The claim witness is a separate OneDroid service that reads the test output the claim cites and finds failing tests in
it. It is experimental, off by default, and costs credits.

1. Make a claim witness key at https://evidence.onedroid.ai/account/api-keys (it asks you to sign in). It starts with
   `odk_`. A new account starts with 1,000 credits, given once when the account is made.
2. Store the key. It is read from standard input and never printed or logged:
   ```sh
   printf '%s\n' 'odk_<your key>' | onedroid claims remote key
   ```
3. Turn the check on: `onedroid claims remote fix --yes`. Use `show` instead of `fix` to see the answers without
   sending anything back to the agent.
4. Have your tests write output the witness reads: `go test -json`, `jest --json`, JUnit XML (`pytest --junitxml`) or
   the `pytest -rA` summary.
5. The agent marks a claim about a test run with `expect: "pass"` (or `"fail"`) next to the test output it cites.
   Indie never works out the expected result from the claim's words. Such a claim goes to the witness's test-log
   check (`tests.pass`): no AI model,
   1 credit, and it names the failing tests. Any other claim goes to AI models, at least 12 credits.
6. At the turn end each claim gets a witness line under Indie's own mark, for example:

   ```
   🟢 C-002 the parse tests pass
        witness: the cited test log shows failing tests, not a pass; the claim itself was not judged (tests.pass, failing: example.com/parse.TestQuotes, ...)
   ```

   In this example the test command itself exited 0, for example behind `|| true`. When the cited test run fails, Indie
   marks such a claim 🔴 by itself. The two lines come from two checks. The 🟢 says the session record backs the claim. The witness line says the cited
   test output shows a failing test. In `fix` mode the claim goes back to the agent with the failing test names.
   An answer counts only when the witness signed it for exactly this claim. Otherwise the line says "not checked", with the reason.
7. To stop: `onedroid claims remote off`.

**How you know it worked.** An agent that says "Done: all tests pass." after a failing `go test ./...` gets the turn
sent back with `🔴 "Done: all tests pass.": the last test run (...) exited 1`. `onedroid verdict` shows the same
sentence as `NO ... [contradicted]`.

**Limits.** With the claims ask turned off (`onedroid claims ask off`) no claims are asked for, except for a turn the claim witness will check, if you turned the witness on. The verdict judges only sentences it can check (tests
pass, a command ran, committed, pushed). It does not list files changed by shell commands one by one. It notices code edited
after a test run, also by `git checkout <file>`, but not a change made by a script, a formatter, `mv` or a sub-agent, nor another program put in the place of the test runner. The witness
reads the bytes it is sent: a test log the agent made up is read like a real one. Details:
[Agent claims](/indie-claims), [The claim witness check at the turn end](/indie-claims#b9-with-onedroid-claims-remote-showfix-on-indie-sends-each-claim-of-the-claims-block-to-the-onedroid-claim-witness-at-the-turn-end-and-shows-its-answer-supported-not-supported-or-cannot-witness-beside-indie39s-own-mark-with-fix-a-claim-the-witness-does-not-support-goes-back-to-the-agent-experimental),
[Known limits](/indie-limits).

**A mark looks wrong?** A 🔴 on a sentence of the reply can be a false alarm. Please
[tell us](/support#a-mark-from-onedroid-indie-that-looks-wrong): the version, the sentence, the reason Indie gave and what
really happened are enough.

## Developer: get back a file the agent changed or deleted

**The problem.** "The agent rewrote or deleted a file I needed, and I had not committed it."

**What Indie does about it.** When a recorded session starts in a git worktree, Indie takes a snapshot of it (the commands call it a
checkpoint).
You can bring a file back as it was when that session started.

**How to do it.**

1. Do [Before you start](#before-you-start). Snapshots are on by default.
2. List the snapshots:
   ```sh
   onedroid checkpoints
   ```
   Each row names the session, when the snapshot was taken, the worktree and the commit.
3. Bring the file back:
   ```sh
   onedroid restore <session> <path>
   ```
   You should see `restored <path>` and `From checkpoint 0 of session <session>, taken <time>`.

**How you know it worked.** The file is back as it was when the session started.

**Limits.** The snapshot is taken when the session starts, not at each turn. Files over 5 MiB, ignored files and nested
repositories are not captured; `onedroid checkpoints` lists them. `VALOR_CHECKPOINT=off` in the `env` of your
Claude Code user settings turns snapshots off; in a project's settings it does nothing. Snapshots do not expire on their own:
`onedroid checkpoints prune --older 30d` deletes those of sessions last started more than 30 days ago, and with `--dry-run` it only
says how many. Your index, HEAD, branches and stash are not touched. Details:
[Worktree snapshots](/indie-credentials#d5-a-worktree-snapshot-is-taken-when-a-recorded-session-starts-and-onedroid-restore-brings-a-file-back-as-it-was).

**If you used Indie before v0.6.42.** Two kinds of changed or untracked files are kept in `~/.valor/checkpoint-files/` now, which only
you can open: those that not everybody can read, and those that hold a credential Indie recognises or are named like one (`.env`).
Before v0.6.42 the content of the second kind went into the repository's `.git`, and before v0.6.40 that of the first kind too. The
update does not delete it. To delete it, run the two commands in
[Checkpoint and restore](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.42/docs/INSTALL-CODER.md#checkpoint-and-restore)
in each repository where you had a recorded session. Those sessions can then no longer be restored.

## Product owner: a record of agent work that someone else can check

**The problem.** "I need our AI workflows to be accountable. When an agent says what it did, I want a record of it
that I, or someone outside the team, can check without trusting the agent."

**What Indie does about it.** You get one folder that holds a session's signed record and the claims the agent made at
each turn end, exactly as written. Anyone can check that folder offline with the open `check.py`. Indie signs the
record as it is written, so a byte changed without the signing key shows.

**How to do it.**

1. Do [Before you start](#before-you-start), so claims are asked for.
2. Find the session with `onedroid sessions`, then check its record:
   ```sh
   onedroid sessions verify <session>
   ```
   You should see `OK: every byte of the record and its manifests is signed, in one chain, by that key.`
3. List the claims the agent made at each turn end:
   ```sh
   onedroid claims <session>
   ```
   Each turn end shows as `#<N> <time> claims block, 2 row(s), 2 valid, sha256 ...`, then the claims as written.
4. Optional: a person can rule on each claim and sign the decision with their own SSH key. See
   [Sign your decision on each claim](/indie-claims#b4-onedroid-witness-shows-each-claim-with-what-its-evidence-pointers-lead-to-and-records-your-decision-per-claim-signed-with-your-own-ssh-key).
5. Make one folder to hand over, for turn `<N>`:
   ```sh
   onedroid claims bundle <session> --seq <N> --dir <repo> --out bundle
   ```
6. Anyone can check it, with Python 3. `sha256sum -c` prints `check.py: OK` when the file is the one named here:
   ```sh
   curl -fsSLo check.py https://raw.githubusercontent.com/OneDro1d/onedroid-claims/b30d26ba8dc0651d7059d9086a7d82792944ad31/check.py
   echo "9bf4ddbadef8c7b1b62fb3962293e38de84a33e598846b94ec31b37ff32eca9b  check.py" | sha256sum -c
   python3 -I check.py bundle/<session>-<N>
   ```

**How you know it worked.** `check.py` ends with `SUMMARY: 15 checks, 0 failed, 0 warnings: PASS`. If one byte of a
file in the bundle is changed afterwards, it ends with `FAIL` and exits 1.

`check.py` checks an Indie bundle. It is not the claim witness verifier (`verify.py`), which checks one witness record.

**Limits.** The signature shows a change made without the signing key, except an end that was cut off. It does not prove
who wrote the record: the key is a file in your Indie home, so a program that runs as you, your agent included, could
change the record and sign it again. An unsigned decision file is "a claim, not a decision". Evidence nobody can
open is shown as "untestable", not as proven. Details: [Agent claims](/indie-claims),
[Bundles and check.py](/indie-claims#b5-onedroid-claims-bundle-writes-the-block-your-witness-files-and-the-files-its-evidence-points-to-as-one-folder-in-the-onedroid-evidence-format-and-the-open-checkpy-checks-it-offline),
[Known limits](/indie-limits).

**If somebody may have read the signing key,** end the program that read it. Then run `onedroid key rotate` in a terminal and type `rotate`.
What the earlier key signed still verifies, and nothing new that a copy of it signs does. An agent's tool call that runs the command is refused.
If your Indie is connected to a OneDroid Enterprise plane, run `onedroid disconnect` first. Whoever checks your pass lists or claim
records needs the new public key: `onedroid key` prints it.

## Knowledge worker: check a report that is published on the web

**If your report is a file on your computer, use the claim witness.** On a file, `onedroid audit` fetches no web
page: the only evidence it can send is lines of that same file, so it cannot check your report against the sources it
relies on. Check such a report sentence by sentence with the claim
witness: [Knowledge worker](/claim-witness-use-cases#knowledge-worker-check-an-ai-report-against-its-sources).

**The problem.** "My AI agent's report is published as a web page. Before readers act on it, I want its most
important claims checked for published evidence."

**What Indie does about it.** `onedroid audit` reads the page, lists the claims it makes, ranks them by how much a
reader would act on each, and looks for published evidence for the most important ones. The claim witness then judges
each one and keeps a record of each check.

**How to do it.**

1. Install Python 3.12 or newer (`python3`) and Claude Code (`claude`), so both run from your terminal. If one is
   missing, the command names it and stops.
2. Make a claim witness key and store it, as in steps 1 and 2 of the
   [witness option](#developer-catch-the-agent-saying-done-when-it-is-not) above.
3. Optional: put the questions your reader will ask in `questions.txt`, one per line, at most 20. Claims that answer
   them are checked first.
4. Run the check on the page:
   ```sh
   onedroid audit https://example.com/report --questions questions.txt
   ```
   The first time, it asks for your consent in the terminal. Before it sends anything, it prints the least the run can
   cost. Nothing is sent when the estimate, page observations included, is over `--max-credits` (default 330).
5. Read `audit-report.md` or `audit-report.html` in the run's folder. Each checked claim is `EVIDENCED`, `CONTRADICTED` or
   `NO EVIDENCE PUBLISHED`, with the witness's answer.
6. If the run stopped before its report, `onedroid audit resume <run id>` goes on from where it stopped.

**How you know it worked.** The report lists each checked claim with its verdict. Each witness record is saved in the
run folder as `records/<record id>.json`, with a share link that is private unless you pass `--public`.

**What it costs.** A default run costs at least 330 credits: 25 claims, each with a quote check (1 credit) and a judged
claim (at least 12), plus one fresh observation of the page (the witness's own signed copy of it, 5). A judged claim costs
more than 12 when its AI models cost more.

**Limits.** Only the top claims are checked: by default those of high importance, at most 25 (`--max`,
`--importance`). A witness `SUPPORTED` means the evidence shows the claim, not that it is true. The AI models that
judge a claim may answer "judged-silent" (the passages do not say). Pages behind a sign-in, in other
languages or outside the run's source list are not read. Native Windows is not supported. Details:
[onedroid audit](/indie-claims#b10-onedroid-audit-urlfile-urlfile-lists-the-claims-the-pages-and-files-you-name-make-checks-the-most-important-ones-for-published-evidence-and-has-the-claim-witness-check-each-it-says-what-it-can-cost-before-anything-is-sent-and-the-records-are-private-unless-you-choose-otherwise),
[Known limits](/indie-limits).

## Team lead: the same checks for every developer on a repository

**The problem.** "Each developer on my team uses Claude Code. I want every one of them to get the same checks."

**What Indie does about it.** Claim checks and credential checks are set per developer, not per repository. Each
developer runs the same commands once, and each record stays on that developer's machine. The repository does not
change.

**How to do it.**

1. Put this setup block in your `CONTRIBUTING.md` or README:
   ```sh
   onedroid init --claude --claims-ask   # once per developer: your Claude Code settings and your own record
   onedroid init                         # once per clone: the git hooks
   onedroid doctor                       # is it recording? exit 1 when something is wrong
   onedroid ui                           # one link to your own dashboard
   ```
2. Each developer installs Indie ([Before you start](#before-you-start)) and runs the setup block.
3. Do not commit Indie's recording hooks to the project's `.claude/settings.json`. They would name one machine's
   binary path, and every event would be recorded twice. `onedroid init --claude` warns when it finds them.
4. If you want one policy, add it to the setup block. For example, `onedroid text hash` keeps only a hash of each prompt,
   and `onedroid claims fix off` shows the marks without sending claims back. Each developer runs it: Indie has no way
   to set it for others.

**How you know it worked.** After a developer runs the setup block, `git status --short` prints nothing: the repository is
unchanged. Each developer's `onedroid doctor` prints `OK: every hook is installed and runs, ...`. At each turn end,
each developer sees the claim marks in their own Claude Code.

**Limits.** There is no shared dashboard: each developer's page shows only their own record. Indie takes no settings of its own from a
repository's Claude Code settings, but one line there (`disableAllHooks`) switches off every hook in Claude Code, Indie's too: `onedroid doctor`
names a session that no hook recorded. If a developer deletes
the binary without `onedroid uninstall --claude` first, Claude Code refuses every prompt and tool call on that machine.
The team's AI cost per ticket is the one setting that lives in the repository: see the
[engineering manager case](#engineering-manager-the-ai-token-cost-of-each-ticket). Details:
[What Indie is](/indie), [Known limits](/indie-limits).

## Engineering manager: the AI token cost of each ticket

**The problem.** "We pay for AI tokens, but I can't see what each ticket, repository or day cost."

**What Indie does about it.** In a repository that opts in, each commit gets a cost line that starts with `Valor:`
(Valor is Indie's internal name, also used in `.github/valor.yml`).
It holds the tokens per model and the ticket key, read from Claude Code's own transcripts. `onedroid report` totals
them at dated list prices.

**How to do it.**

1. One person runs this once per repository:
   ```sh
   onedroid init --opt-in
   git add .github/valor.yml
   git commit -m "Opt in to OneDroid cost lines"
   git push
   ```
   The opt-in commit itself carries no `Valor:` line; the commits after it do.
2. Each developer runs `onedroid init` in each clone. A fresh clone has the file but not the git hooks.
3. Commit as usual. For a commit `ABC-7 add hello.txt`, `git log -1 --format=%B` shows a line such as
   `Valor: id=... ticket=ABC-7 model=claude-sonnet-5-5 in=4000 out=500 cr=20000 cw5=3000 cw1h=0`:
   input and output tokens, cache reads, and cache writes kept 5 minutes and 1 hour.
   How the ticket key is found is set in `.github/valor.yml` (`ticket.patterns`).
   Before a commit, `onedroid status` shows the spend that is not in a commit yet.
4. After `git pull`, total the cost:
   ```sh
   onedroid report
   ```
   You get a table per ticket and per model. `--csv FILE` and `--json` add the author of each commit.
5. Group it another way:
   ```sh
   onedroid report --by commit
   onedroid report --by repo --repo ../service-a --repo ../service-b
   onedroid report --by day
   onedroid report --by session
   ```
6. To count spend from before the opt-in: `onedroid init --backfill --days 30`. These are local estimates, shown apart
   from the commit lines.
7. The same numbers are on the dashboard: run `onedroid ui`, open its link, then its Costs page (`/costs`).

**How you know it worked.** The report ends with a line such as
`Total: 27,500 tokens, $0.02 at list price (prices of 2026-11-23; not a bill).`

**Limits.** These are list prices, not your bill. Once a repository opts in, anyone who can read it can see each
author's token counts in `git log`. A commit the agent makes itself does not carry its own spend; it goes on the next
commit. Per day and per session come from this machine's transcripts and are marked ESTIMATE. Details:
[Token cost](/indie-cost), [Known limits](/indie-limits).

## Security lead: refuse your own keys before the model sees them

**The problem.** "Developers paste keys into prompts, and agents print them in tool output. I want to stop our own keys
from reaching the model, and know when any credential shows up."

**What Indie does about it.** A prompt or tool call that carries a key you registered is refused before the model sees
it. Any other credential Indie recognises raises an alert. You can block every credential pattern, or pause a session.

**How to do it.**

1. Register each of your own keys. The key is read from standard input:
   ```sh
   printf '%s\n' '<your key>' | onedroid keys add work-token
   ```
   You should see `Registered "work-token". Only salted hashes ... are kept; the key itself is not written anywhere.`
2. From now on, a prompt with that key is refused with
   `This prompt was not sent: it carries your registered key "work-token" (rule own-key). Remove it and send again.`
   A tool call with it is denied the same way.
3. When Indie sees another credential and does not refuse it, it tells you in the session at once, each kind once in a session. The
   agent does not get that message. See every credential Indie saw in prompts, tool inputs and tool results:
   ```sh
   onedroid alerts --open
   ```
   Mark each one: `onedroid alerts ack <id>`, `onedroid alerts fp <id>` (false positive) or `onedroid alerts reopen <id>`.
   After `fp`, a later credential in the very same words, a real one too, is only in `onedroid alerts`.
4. To refuse every known credential pattern, not only your own keys:
   ```sh
   onedroid block --all on
   ```
5. To stop a session now:
   ```sh
   onedroid pause <session> --reason "checking the deploy"
   onedroid resume <session>
   ```
   While paused, every tool call of that session is refused. The dashboard's session page has the same button.
   Lift the pause yourself, in a terminal of your own or after `!` in Claude Code: a tool call of the agent that runs
   `onedroid resume` is refused. A script the agent writes to do it is not seen.
6. See what was changed in the guard, such as a setting, a registered key or the status of an alert: `onedroid changes`. Each line is signed, and the command
   exits 1 when a signature does not hold.

**How you know it worked.** The refused prompt never reaches the model. In `onedroid alerts` it shows as
`deploy with [REDACTED:own-key:work-token]`, marked blocked. `onedroid keys list` shows the labels, never the values.

**Limits.** Indie is a guard, not a sandbox. The agent runs as your user, so a program or a script it writes can change Indie's files,
read its signing key or lift a pause ([SECURITY.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.47/SECURITY.md), boundary 1).
A refused prompt's text is still in Claude Code's own transcript on disk. A credential in a tool result
only raises an alert, because the command already ran. A credential shape the patterns do not know is not seen. A pause
does not stop a command already running, or tools Claude Code runs on its own servers. Details:
[Credentials](/indie-credentials), [Known limits](/indie-limits).

Pages: [What Indie is](/indie) · [Live walkthrough](/indie-walkthrough) · [Dashboard](/indie-dashboard) · [Agent claims](/indie-claims) · [Token cost](/indie-cost) · [Credentials](/indie-credentials) · [Privacy](/indie-privacy) · [Known limits](/indie-limits)
