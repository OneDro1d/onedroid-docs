---
title: What you can do with OneDroid Indie
nav: What you can do
description: Problems people have with AI agents, and the exact steps to solve each one with OneDroid Indie, by role.
section: Indie
order: 45.2
---

OneDroid Indie lets you check what your Claude Code agents did against what they said they did. In a repository
that opts in, it also records what each ticket cost in AI tokens. It keeps your credentials away from the model. It
runs on your own machine. Nothing leaves it unless you run a command that sends it, or turn on the optional claim
witness.

Pick the case that matches your problem:

- I'm a developer and I want [to catch the agent saying "done" when it is not](#developer-catch-the-agent-saying-done-when-it-is-not)
- I'm a developer and I want [to get back a file the agent changed or deleted](#developer-get-back-a-file-the-agent-changed-or-deleted)
- I'm a team lead and I want [the same checks for every developer on a repository](#team-lead-the-same-checks-for-every-developer-on-a-repository)
- I'm a product owner and I want [a record of agent work that someone else can check](#product-owner-a-record-of-agent-work-that-someone-else-can-check)
- I'm a knowledge worker and I want [to check a report an AI agent wrote, before I send it](#knowledge-worker-check-a-report-an-ai-agent-wrote-before-you-send-it)
- I'm a content manager and I want [to see which claims on my web page have published evidence](#content-manager-see-which-claims-on-your-web-page-have-published-evidence)
- I'm an engineering manager or in finance and I want [the AI token cost of each ticket](#engineering-manager-or-finance-the-ai-token-cost-of-each-ticket)
- I'm a security lead and I want [to keep credentials away from the model](#security-lead-keep-credentials-away-from-the-model)
- I use Claude Code and I want [to see what my agents did, on my own machine](#anyone-see-what-your-agents-did-on-your-own-machine)

Every case links to the detail page that shows each step's real output and the source code behind it.

## Before you start

Install Indie once per machine. On Linux and macOS, one way is:

```sh
go install github.com/OneDro1d/onedroid-indie/cmd/onedroid@latest
export PATH="$(go env GOPATH)/bin:$PATH"
onedroid version
```

`go install` needs Go 1.24 or newer. `onedroid version` prints one line that starts with `onedroid` and the version.
Homebrew (`brew install --cask OneDro1d/tap/onedroid`) and a checked release archive also work, and on Windows you use
WSL: see [install](/indie#a00-indie-installs-on-linux-and-macos-with-go-install-homebrew-or-a-checked-release-archive-on-windows-it-runs-in-wsl).
Indie records Claude Code only.

## Developer: catch the agent saying done when it is not

**The problem.** "Claude Code tells me the work is done and the tests pass. Then I find the tests fail, or a file it
named is not there. I can't read every tool call to find out."

**What Indie does about it.** At the end of every turn that changed something, Indie checks what the agent claims
against the session record. You see one line per claim with a mark. A claim the record contradicts, or does not back,
goes back to the agent to fix, by itself.

**How to do it.**

1. Turn on recording and ask for claims:
   ```sh
   onedroid init --claude --claims-ask
   ```
   You should see `Added or moved to this binary: 11 recording hook(s)` with the 11 event names, and
   `Claims ask: on, for every session.`
2. Check that it records:
   ```sh
   onedroid doctor
   ```
   You should see `OK: every hook is installed and runs, ...`. It exits 1 when something is wrong.
3. Start Claude Code and work as usual. There is nothing else to run.
4. At the end of a turn that changed something, read the line Claude Code shows, for example
   `OneDroid Indie · 4 claim(s): 4 🟢`, then one line per claim:

   | Mark | Meaning |
   |---|---|
   | 🟢 proven | the record backs it: the last test run exited as said, the cited file line exists |
   | 🔴 disproven | the record says otherwise: "tests pass" after a run that exited 1 |
   | 🟠 unproven | checkable, but not backed: the cited command never ran as its own call |
   | ⚪ not checkable | an absence, a promise or a judgement |

5. A turn with a 🔴 or 🟠 claim goes back to the agent with what would prove each claim. This happens at most twice
   per prompt. You do nothing.
6. To see one turn in full, run `onedroid verdict` (newest session, last reply) or
   `onedroid verdict <session> --seq N` (the reply that ended turn N). It prints `WHAT IT SAID`, `WHAT IT DID` and
   `WHAT THIS CANNOT SEE`.
7. If you only want to see the marks, and never send a claim back, run `onedroid claims fix off`.

**How you know it worked.** An agent that says "Done: all tests pass." after a failing `go test ./...` gets the turn
sent back with `🔴 "Done: all tests pass.": the last test run (...) exited 1`. `onedroid verdict` shows the same
sentence as `NO ... [contradicted]`.

**Limits.** Claims are off by default: without `--claims-ask` nothing is asked for. The verdict judges only sentences
it can check (tests pass, a command ran, committed, pushed). It does not list files changed by shell commands one by
one. Details: [Agent claims](/indie-claims), [Known limits](/indie-limits).

## Developer: get back a file the agent changed or deleted

**The problem.** "The agent rewrote or deleted a file I needed, and I had not committed it."

**What Indie does about it.** When a recorded session starts in a git worktree, Indie takes a snapshot of it.
You can bring a file back as it was when that session started.

**How to do it.**

1. Do the setup in the first case (`onedroid init --claude`). Snapshots are on by default.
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
repositories are not captured; `onedroid checkpoints` lists them. `VALOR_CHECKPOINT=off` turns snapshots off. Your
index, HEAD, branches and stash are not touched. Details: [Credentials](/indie-credentials) (D5).

## Team lead: the same checks for every developer on a repository

**The problem.** "Each developer on my team uses Claude Code. I want every one of them to get the same checks, without
adding setup files to the repository."

**What Indie does about it.** Indie has no project-level setup. Each developer runs the same four commands once.
Nothing in the repository changes, and each developer's record stays on their own machine.

**How to do it.**

1. Put this note in your `CONTRIBUTING.md` or README:
   ```sh
   onedroid init --claude --claims-ask   # once per developer: your Claude Code settings and your own record
   onedroid init                         # once per clone: the git hooks
   onedroid doctor                       # is it recording? exit 1 when something is wrong
   onedroid ui                           # one link to your own dashboard
   ```
2. Each developer installs Indie ([Before you start](#before-you-start)) and runs the note.
3. Do not commit Indie's recording hooks to the project's `.claude/settings.json`. They would name one machine's
   binary path, and every event would be recorded twice. `onedroid init --claude` warns when it finds them.
4. If you want one policy, write it in the note. For example, `onedroid text hash` keeps only a hash of each prompt,
   and `onedroid claims fix off` shows the marks without sending claims back. Each developer runs it: Indie has no way
   to set it for others.
5. For the team's AI cost per ticket, see the [engineering manager case](#engineering-manager-or-finance-the-ai-token-cost-of-each-ticket).

**How you know it worked.** After a developer runs the note, `git status --short` prints nothing: the repository is
unchanged.
Each developer's `onedroid doctor` prints `OK: every hook is installed and runs, ...`. At each turn end, each
developer sees the claim marks in their own Claude Code.

**Limits.** There is no shared dashboard: each developer's page shows only their own record. If a developer deletes
the binary without `onedroid uninstall --claude` first, Claude Code refuses every prompt and tool call on that machine.
Details: [What Indie is](/indie), [Known limits](/indie-limits).

## Product owner: a record of agent work that someone else can check

**The problem.** "I need our AI workflows to be accountable. When an agent says what it did, I want a record of it
that I, or someone outside the team, can check without trusting the agent."

**What Indie does about it.** Indie signs each session's record as it is written and keeps each turn's claims exactly
as the agent wrote them. A person can rule on each claim and sign the decision. The result is one folder that the open
`check.py` checks, offline.

**How to do it.**

1. Make sure claims are asked for (`onedroid init --claude --claims-ask`, as in the [developer case](#developer-catch-the-agent-saying-done-when-it-is-not)).
2. Find the session with `onedroid sessions`, then check its record:
   ```sh
   onedroid sessions verify <session>
   ```
   You should see `OK: every byte of the record and its manifests is signed, in one chain, by that key.`
3. List the claims the agent made at each turn end:
   ```sh
   onedroid claims <session>
   ```
   Each turn end shows as `#N <time> claims block, 2 row(s), 2 valid, sha256 ...`, then the rows as written.
4. Look at what each claim's evidence leads to:
   ```sh
   onedroid witness <session> --seq N --dir <repo>
   ```
   `--seq` is the `#N` from step 3.
5. Write your decisions in `decisions.jsonl`, one line per claim, such as
   `{"id":"C-001","verdict":"EVIDENCED","confidence":"high","on":{"proofs":[0]},"note":"hello.txt line 1 is hi"}`.
   Then sign them with your own SSH key:
   ```sh
   onedroid witness <session> --seq N --dir <repo> --name alice --model human --method "read the file" \
     --decisions decisions.jsonl --key ~/.ssh/id_ed25519 --identity you@example.com
   ```
   You should see a count such as `2 evidenced, 0 contradicted, ...` and a `Signed as ...` line with your key's
   fingerprint.
6. Make one folder to hand over:
   ```sh
   onedroid claims bundle <session> --seq N --dir <repo> --out bundle
   ```
7. Anyone can check it, with Python 3:
   ```sh
   curl -fsSLo check.py https://raw.githubusercontent.com/OneDro1d/onedroid-claims/b30d26ba8dc0651d7059d9086a7d82792944ad31/check.py
   sha256sum check.py        # 9bf4ddbadef8c7b1b62fb3962293e38de84a33e598846b94ec31b37ff32eca9b
   python3 -I check.py bundle/<session>-<N>
   ```

**How you know it worked.** `check.py` ends with `SUMMARY: 15 checks, 0 failed, 0 warnings: PASS`. If one byte of a
file in the bundle is changed afterwards, it ends with `FAIL` and exits 1.

**Limits.** The signature proves the record was not changed after it was written. It does not prove who wrote it: the
signing key is a file in your Indie home. An unsigned decision file is "a claim, not a decision". A pointer nobody can
open is shown as untestable, not as proven. An independent check by the OneDroid claim witness
(`onedroid claims remote show`) is experimental, off by default, and costs credits. Details:
[Agent claims](/indie-claims), [Known limits](/indie-limits).

## Knowledge worker: check a report an AI agent wrote, before you send it

**The problem.** "My AI agent wrote a report for me. Before I send it, I want to know which statements hold up,
quickly, without checking every source by hand."

**What Indie does about it.** `onedroid audit` lists the claims a file makes, ranks them by how much a reader would act
on each, and checks the most important ones for published evidence. The OneDroid claim witness then checks each one
and keeps a record of each check. You get a report with a verdict per claim.

**How to do it.**

1. Have `python3` 3.12 or newer and `claude` on your PATH. Without one, the command says which and stops.
2. Make a claim witness key at https://evidence.onedroid.ai/account/api-keys (it asks you to sign in). A new account
   starts with 1,000 credits. Store the key; it is read from standard input and never printed:
   ```sh
   printf '%s\n' 'odk_<your key>' | onedroid claims remote key
   ```
3. Run the check on your file:
   ```sh
   onedroid audit ./report.md
   ```
   The first time, it asks for your consent in the terminal. Before it sends anything, it prints the least the run can
   cost. Nothing is sent when the estimate is over `--max-credits` (default 325).
4. Optional: put the questions your reader will ask in a text file, one per line, at most 20, and add
   `--questions questions.txt`. Claims that answer them are checked first.
5. Read `audit-report.md` or `audit-report.html` in the run's folder. Each checked claim is EVIDENCED, CONTRADICTED or
   NO EVIDENCE PUBLISHED, with the witness's answer.
6. If the run stopped before its report, `onedroid audit resume <run id>` goes on from where it stopped.

**How you know it worked.** The report lists each checked claim with its verdict. Each witness record is saved in the
run folder as `records/<record id>.json`, with a share link that is private unless you pass `--public`.

**Limits.** It costs credits: a judged claim costs at least 12. Only the top claims are checked: by default those of
high importance, at most 25 (`--max`, `--importance`). A witness "yes" means the evidence shows the claim, not that it
is true. The judge rarely settles prose from the cited passages alone, so expect many "judged-silent" answers. Native
Windows is not supported. Details: [Agent claims](/indie-claims) (B10), [Known limits](/indie-limits).

## Content manager: see which claims on your web page have published evidence

**The problem.** "AI agents read our website and repeat what it says. I want to know which of our claims a reader can
back with published evidence, and which questions the page leaves unanswered."

**What Indie does about it.** `onedroid audit` reads the page, lists its claims and checks the most important ones for
published evidence. With your readers' questions, it also says which questions no claim on the page answers.

**How to do it.**

1. Do steps 1 and 2 of the [knowledge worker case](#knowledge-worker-check-a-report-an-ai-agent-wrote-before-you-send-it):
   the tools and a claim witness key.
2. Write the questions your readers ask in `questions.txt`, one per line, at most 20.
3. Run the check on the page:
   ```sh
   onedroid audit https://example.com/pricing --questions questions.txt
   ```
4. Read `audit-report.md` or `audit-report.html` in the run's folder:
   - "Your questions" lists each question with the claims that answer it. A question no claim answers shows
     "not shown on these pages".
   - A claim marked NO EVIDENCE PUBLISHED names who could publish the evidence: a third party the claim cites, else
     "the publisher".
   - Opinions, goals and forecasts are listed apart, as not facts.
5. Publish the missing evidence, or change the claim, then run the same command again. A rerun sends nothing already
   answered, as long as the question is the same.

**How you know it worked.** In the new report, the claims you fixed show EVIDENCED, and your questions show the claims
that answer them.

**Limits.** Indie checks a page; it does not write or restructure it. The report names the pages it did not read:
behind a sign-in, in other languages, or outside the source list. "Not shown on these pages" means no claim the
lister found answers the question, not that you do not do it. Records are private unless you pass `--public`, which asks you to confirm every time. It costs credits, as in the
knowledge worker case. Details: [Agent claims](/indie-claims) (B10).

## Engineering manager or finance: the AI token cost of each ticket

**The problem.** "We pay for AI tokens, but I can't see what each ticket, repository or day cost."

**What Indie does about it.** In a repository that opts in, each commit gets a `Valor:` line with the tokens per model
and the ticket key, read from Claude Code's own transcripts. `onedroid report` totals them at dated list prices.

**How to do it.**

1. One person, once per repository:
   ```sh
   onedroid init --opt-in
   git add .github/valor.yml
   git commit -m "Opt in to OneDroid cost lines"
   git push
   ```
   The opt-in commit itself carries no `Valor:` line; the commits after it do.
2. Each developer, in each clone: `onedroid init`. A fresh clone has the file but not the git hooks.
3. Commit as usual. For a commit `ABC-7 add hello.txt`, `git log -1 --format=%B` shows a line such as
   `Valor: id=... ticket=ABC-7 model=claude-sonnet-5-5 in=4000 out=500 cr=20000 cw5=3000 cw1h=0`.
   How the ticket key is found is set in `.github/valor.yml` (`ticket.patterns`).
   Before a commit, `onedroid status` shows the spend that is not in a commit yet.
4. After `git pull`, total it:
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
7. The same numbers are on the dashboard: run `onedroid ui` and open its Costs page (`/costs`).

**How you know it worked.** The report ends with a line such as
`Total: 27,500 tokens, $0.02 at list price (prices of 2026-11-23; not a bill).`

**Limits.** These are list prices, not your bill. Once a repository opts in, anyone who can read it can see each
author's token counts in `git log`. A commit the agent makes itself does not carry its own spend; it goes on the next
commit. Per day and per session come from this machine's transcripts and are marked ESTIMATE. Details:
[Token cost](/indie-cost), [Known limits](/indie-limits).

## Security lead: keep credentials away from the model

**The problem.** "Developers paste keys into prompts, and agents print them in tool output. I want to stop our own keys
from reaching the model, and know when any credential shows up."

**What Indie does about it.** A prompt or tool call that carries a key you registered is refused before the model sees
it. Any other credential raises an alert. You can block every credential pattern, or pause a session.

**How to do it.**

1. Register each of your own keys. The key is read from standard input:
   ```sh
   printf '%s\n' '<your key>' | onedroid keys add work-token
   ```
   You should see `Registered "work-token". Only salted hashes ... are kept; the key itself is not written anywhere.`
2. From now on, a prompt with that key is refused with
   `This prompt was not sent: it carries your registered key "work-token" (rule own-key). Remove it and send again.`
   A tool call with it is denied the same way.
3. See every other credential Indie saw in prompts, tool inputs and tool results:
   ```sh
   onedroid alerts --open
   ```
   Mark each one: `onedroid alerts ack <id>`, `onedroid alerts fp <id>` (false positive) or `onedroid alerts reopen <id>`.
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

**How you know it worked.** The refused prompt never reaches the model. In `onedroid alerts` it shows as
`deploy with [REDACTED:own-key:work-token]`, marked blocked. `onedroid keys list` shows the labels, never the values.

**Limits.** A refused prompt's text is still in Claude Code's own transcript on disk. A credential in a tool result
only raises an alert, because the command already ran. A credential shape the patterns do not know is not seen. A pause
does not stop a command already running, or tools Claude Code runs on its own servers. Details:
[Credentials](/indie-credentials), [Known limits](/indie-limits).

## Anyone: see what your agents did, on your own machine

**The problem.** "I want to see what my agents did, and know it is still recording, without sending my sessions to
anyone."

**What Indie does about it.** Indie keeps the record on your machine, private to your user. One local page shows your
sessions, each turn's claim marks, credential alerts and whether recording works.

**How to do it.**

1. Open the dashboard:
   ```sh
   onedroid ui
   ```
   It prints `OneDroid Indie dashboard: http://127.0.0.1:<port>/`. The page has "Is it recording?", "Credential
   alerts" and "Sessions", and refreshes itself. `onedroid ui stop` stops it.
2. Check that recording has not stopped: `onedroid doctor`. It exits 1 when a hook was removed, the binary moved, or
   tool calls were missed.
3. See what the kit itself sent, and where: `onedroid egress`.
4. Choose how much text the record keeps: `onedroid text short` (the default, the first 200 characters),
   `onedroid text full`, or `onedroid text hash` (only a sha256).
5. To remove Indie, run `onedroid uninstall --claude` before you delete the binary. `--purge` also deletes the record.

**How you know it worked.** On a new setup, `onedroid egress` prints `The kit opened no connections.` `onedroid doctor`
prints `OK: every hook is installed and runs, ...`.

**Limits.** The page has no login. It answers on a loopback address only, but on a shared machine anyone who can reach
the port can read it while it runs. The claim witness and `onedroid audit` send data when you turn them on or run
them. While the claim witness check is on, `onedroid egress` names it and lists each call. Details: [Dashboard](/indie-dashboard), [Privacy](/indie-privacy),
[Known limits](/indie-limits).

Pages: [What Indie is](/indie) · [Dashboard](/indie-dashboard) · [Agent claims](/indie-claims) · [Token cost](/indie-cost) · [Credentials](/indie-credentials) · [Privacy](/indie-privacy) · [Known limits](/indie-limits)
