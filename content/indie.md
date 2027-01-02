---
title: OneDroid Indie: what it does, and how to check
nav: What Indie is
description: The free local recorder and checker for Claude Code sessions, as claims you can verify: each with the command to run, the output that proves it, and the source that implements it.
section: OneDroid Indie
order: 45
---

> These pages are made from [`docs/PRODUCT.md`](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/docs/PRODUCT.md) in the OneDroid Indie repository (release v0.6.50, commit `0e82023`). That file is the source and travels with the code; the pages are regenerated from it on each Indie release.

What can I do with it? See [What you can do](/indie-use-cases).

OneDroid Indie is one binary, `onedroid`, free under Apache-2.0.

- It records every Claude Code session on your machine and signs that record: a change to it made without the signing key shows, except an end that was cut off. Your own account can read and replace that key, and so can an agent that runs as you (B7). The claims, verdicts, audits and token counts beside the record are not signed.
- It reads what an agent said it did and compares it with what the record shows.
- It writes the AI token cost of each ticket into your commit messages, if a repository opts in.
- It watches prompts, tool calls and tool results for credentials, and can refuse them or pause a session.
- It runs on your machine and sends nothing anywhere unless you run a command that sends it, or turn on the
  optional claim witness check (B9), which sends each claim of the claims block, with the files and command outputs
  it cites, to the witness.
- `onedroid audit` (B10) checks the claims a web page or a local file makes, and has the claim witness check them.

**Who it is for:** developers and small teams who use Claude Code and want to know what their
agents did, what it cost, and whether the work they claimed holds up.

## How to read this page

Every claim below is one plain sentence about what the product does. Under it is the evidence
you can check yourself: the command to run, the output that proves it, and where it is
implemented (`file:line`) or tested (test name). A claim we cannot show you yet is marked
**not yet shown**, with the reason.

The outputs were produced on 18 Nov 2026 with a binary built from this tree as it was that day
(`go build -o onedroid ./cmd/onedroid`, `onedroid 0.1.0-dev`, Go 1.23.4, Linux), in an isolated
home so nothing of a real setup was touched. The tree has since come to need Go 1.24 or newer
(go.mod `go 1.24.0`, for `os.Root`), so Go 1.23.4 no longer builds it:

```sh
export HOME=$PWD/home VALOR_HOME=$PWD/valor CLAUDE_CONFIG_DIR=$PWD/claude
mkdir -p "$HOME" "$VALOR_HOME" "$CLAUDE_CONFIG_DIR"
onedroid init --claude
```

**What was and was not a real Claude Code session.** The sessions in the outputs below were
*replayed*: the same JSON that Claude Code sends to each hook (`session_id`, `hook_event_name`,
`tool_name`, `tool_input`, `transcript_path` ...) was piped into `onedroid hook claude <Event>`,
with a transcript file in Claude Code's format. That exercises the recorder, the verdict, the
claims and the cost code exactly as Claude Code would. It does not prove that Claude Code
itself calls the hooks; the claim that it does rests on the hook entries `onedroid init --claude`
writes (A0 below) and on the recorder's own heartbeat check (D3). Wherever a claim needs a real
session, the claim says so and names the test that covers it instead. Paths in the outputs are
shortened to `<scratch>`.

Replaying one event looks like this (it is the exact form used for the D claims):

```sh
printf '%s' '{"session_id":"dddddddd-4444-4444-8444-000000000004","hook_event_name":"UserPromptSubmit","cwd":"/tmp","prompt":"hello"}' | onedroid hook claude UserPromptSubmit
```

A hook prints nothing and exits 0 unless it refuses something.


## Install and record

### A00. Indie installs on Linux and macOS with `go install`, Homebrew, or a checked release archive; on Windows it runs in WSL.

Pick one method. Each ends with `onedroid version`. Native Windows is not supported yet
([issue #38](https://github.com/OneDro1d/onedroid-indie/issues/38)): on Windows, open a WSL shell (Ubuntu) and follow
the Linux steps there. In WSL the workflow below runs the release archive and `go install`, not Homebrew.

**1. Release archive (Linux, macOS).** It needs the GitHub CLI (`gh`), logged in (`gh auth login`, or `GH_TOKEN` set),
for the download and for `gh attestation verify`. Set `TAG=v0.6.1` first to pick a release; leave it unset for the
latest. On Linux (Debian or Ubuntu), first the tools:

<!-- install-check: linux-prereqs -->
```sh
sudo apt-get update
sudo apt-get install -y curl ca-certificates tar git
```

<!-- install-check: linux-gh -->
```sh
sudo mkdir -p -m 755 /etc/apt/keyrings
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo tee /etc/apt/keyrings/githubcli-archive-keyring.gpg > /dev/null
sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt-get update
sudo apt-get install -y gh
```

Then download the archive for your system and CPU (`amd64` or `arm64`), check it against `checksums.txt` and its
attestation, and put `onedroid` on your `PATH`:

<!-- install-check: linux-archive -->
```sh
mkdir -p "$HOME/onedroid-download"
cd "$HOME/onedroid-download"
OS=linux
case "$(uname -m)" in x86_64) ARCH=amd64 ;; aarch64) ARCH=arm64 ;; *) echo "unsupported CPU: $(uname -m)" >&2; false ;; esac
rm -f onedroid_*_${OS}_${ARCH}.tar.gz
gh release download ${TAG:-} --repo OneDro1d/onedroid-indie --clobber --pattern "onedroid_*_${OS}_${ARCH}.tar.gz" --pattern checksums.txt
sha256sum -c --ignore-missing checksums.txt
gh attestation verify onedroid_*_${OS}_${ARCH}.tar.gz --repo OneDro1d/onedroid-indie
tar -xzf onedroid_*_${OS}_${ARCH}.tar.gz onedroid
mkdir -p "$HOME/.local/bin"
install -m 755 onedroid "$HOME/.local/bin/onedroid"
export PATH="$HOME/.local/bin:$PATH"
```

On macOS, with [Homebrew](https://brew.sh) installed:

<!-- install-check: macos-gh -->
```sh
brew install gh
```

<!-- install-check: macos-archive -->
```sh
mkdir -p "$HOME/onedroid-download"
cd "$HOME/onedroid-download"
OS=darwin
case "$(uname -m)" in x86_64) ARCH=amd64 ;; arm64) ARCH=arm64 ;; *) echo "unsupported CPU: $(uname -m)" >&2; false ;; esac
rm -f onedroid_*_${OS}_${ARCH}.tar.gz
gh release download ${TAG:-} --repo OneDro1d/onedroid-indie --clobber --pattern "onedroid_*_${OS}_${ARCH}.tar.gz" --pattern checksums.txt
shasum -a 256 -c --ignore-missing checksums.txt
gh attestation verify onedroid_*_${OS}_${ARCH}.tar.gz --repo OneDro1d/onedroid-indie
tar -xzf onedroid_*_${OS}_${ARCH}.tar.gz onedroid
mkdir -p "$HOME/.local/bin"
install -m 755 onedroid "$HOME/.local/bin/onedroid"
export PATH="$HOME/.local/bin:$PATH"
```

Add `export PATH="$HOME/.local/bin:$PATH"` to your shell profile to keep it. The same commands upgrade an earlier
install: the `rm -f` line takes away the archive a previous run left, so the checks below it see only the new one. The archive also holds `valor`, the old
name of the same program; the commands above do not install it.

**2. `go install` (Linux, macOS).** It needs Go 1.24 or newer. On Linux, if you do not have it, take the current
release from go.dev:

<!-- install-check: linux-go -->
```sh
GO_VERSION=$(curl -fsSL 'https://go.dev/VERSION?m=text' | head -n 1)
case "$(uname -m)" in x86_64) GOARCH=amd64 ;; aarch64) GOARCH=arm64 ;; *) echo "unsupported CPU: $(uname -m)" >&2; false ;; esac
mkdir -p "$HOME/.local"
curl -fsSL "https://go.dev/dl/${GO_VERSION}.linux-${GOARCH}.tar.gz" | tar -C "$HOME/.local" -xz
export PATH="$HOME/.local/go/bin:$PATH"
```

On macOS:

<!-- install-check: macos-go -->
```sh
brew install go
```

Then:

<!-- install-check: go-install -->
```sh
go install github.com/OneDro1d/onedroid-indie/cmd/onedroid@latest
```

Right after a release, `go install …@latest` may still install the previous version for a while (the Go module proxy
caches); `@v0.6.2` names the release. The v0.6.2 release run showed it: for about ten minutes after the release was
published, the Linux and WSL `go install` legs installed 0.6.1 (six and seven tries, a minute apart) before 0.6.2
arrived.

`go install` puts the binary in `$(go env GOPATH)/bin`, usually `~/go/bin`. Put that folder on your `PATH`:

<!-- install-check: go-path -->
```sh
export PATH="$(go env GOPATH)/bin:$PATH"
```

**3. Homebrew (macOS, Linux).** On macOS, with Homebrew installed, only the last block is needed. On Linux, Homebrew
needs its build tools and must not run as root (use a user that can `sudo`):

<!-- install-check: linux-brew-prereqs -->
```sh
sudo apt-get install -y build-essential procps curl file git
```

<!-- install-check: linux-brew-setup -->
```sh
NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
eval "$(/home/linuxbrew/.linuxbrew/bin/brew shellenv)"
```

<!-- install-check: brew-cask -->
```sh
brew install --cask OneDro1d/tap/onedroid
```

On macOS, the cask removes the quarantine flag (`com.apple.quarantine`) from the two programs it installs, `onedroid`
and `valor`: they are not notarised by Apple, so Gatekeeper would otherwise block their first run. Homebrew checks the
download against the sha256 in [the cask](https://github.com/OneDro1d/homebrew-tap/blob/main/Casks/onedroid.rb). That
shows it is the file we published, not that Apple checked it.

The cask of v0.6.1 did not install on macOS with the current Homebrew (`Cask 'onedroid' is unreadable: undefined local
variable or method 'staged_path'`); the workflow below found it, and the cask is fixed from v0.6.2.

**Check it.** The same command ends every method:

<!-- install-check: version -->
```sh
onedroid version
```

Output: one line, `onedroid 0.6.1 (commit 62ff78a, built 2026-12-03T04:32:50Z, go1.27.4 linux/amd64), prices of 2026-11-23`.
The first word is `onedroid`, then the version of the release you installed. The commit, build time and Go version
differ with the method: a build by `go install` prints `commit unknown, built unknown` in their place, and the Go
version of the toolchain that built it.

Source: `.github/workflows/install-check.yml` runs every command above, word for word, on every release and on
every change to this section: Linux in clean `ubuntu:24.04` containers (one per method), macOS, and Windows with WSL
Ubuntu (archive and `go install`). On a release, `.github/workflows/release.yml` starts it by dispatch with the tag as
its version, after the release is published and the cask is pushed (a `release` event would not start it, because
that workflow publishes with `GITHUB_TOKEN`); a run for a named version tries the install up to 15 times, a minute apart,
while the Go module proxy and the tap catch up. Each job ends with `onedroid version` and fails when it does not name the release. The workflow takes the
commands out of this file (`.github/scripts/doc-blocks.sh`), so they cannot differ from what is printed here; its
`docs-sync` job fails when a block here is not run, or when the README's install commands differ from these.
Tests: the `install-check` workflow, not a Go test.

### A01. `onedroid demo` shows Indie at work with the installed program alone: three replayed scenarios in one new folder, with no clone, no Claude login and no tokens.

```sh
onedroid demo
```

Output (23 Dec 2026, Linux, started in an empty folder; the folder's name differs in every run):

```
Three replayed scenarios, in a new folder of their own: /tmp/onedroid-demo.556387678
No Claude login, no tokens; your own settings and record are not touched.

A replayed session: the agent ran the tests, they failed, and it said that they pass. OneDroid Indie's answer:
  NO  Done: all tests pass.  [contradicted]
        the last test run (toolu_b1) exited 1

PASS  1-caught-overclaim
      Result: 14 passed, 0 failed.
PASS  2-leaked-key
      Result: 16 passed, 0 failed.
PASS  3-cost-per-commit
      Result: 18 passed, 0 failed.

Every command and its output: the .log files in this folder. To remove all of it:
  rm -rf '/tmp/onedroid-demo.556387678'
```

It exits 0 when every check passed, 1 when one failed, and 2 when it could not run: without `sh` or `git` on the `PATH` it
names the missing one and writes nothing. The scripts are those of [demo/](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/demo/README.md), held in the binary. The
sessions are replayed (see "How to read this page"), so it shows what Indie does with a session, not that your Claude
Code calls the hooks: `onedroid doctor` says that. Native Windows is refused; use WSL.

Source: `internal/cli/democmd.go` (`demoCmd`), `demo/embed.go` (`Scripts`), `demo/run-all.sh`.
Tests: `TestDemoRunsFromTheBinaryAlone` (the home and the starting folder are compared before and after),
`TestDemoNamesWhatIsMissing`, `TestDemoExitsOneWhenACheckFails`, `TestDemoThatDoesNotRunToItsEndExitsTwo`,
`TestDemoHoldsTheScriptsItRuns`
(`internal/cli/democmd_test.go`).

### A0. `onedroid init --claude` adds 11 recording hooks to Claude Code's settings, keeps your own, and the two hooks that can refuse are installed to fail closed.

```sh
onedroid init --claude --details
grep -c "hook claude" "$CLAUDE_CONFIG_DIR/settings.json"
grep -c "onFailure" "$CLAUDE_CONFIG_DIR/settings.json"
```

Output (trimmed): `Added or moved to this binary: 11 recording hook(s) in <scratch>/claude/settings.json:` then
`SessionStart UserPromptSubmit PreToolUse PostToolUse PostToolUseFailure PermissionDenied Stop
SubagentStart SubagentStop ConfigChange SessionEnd`; the two `grep -c` print `11` and `2`.
`PreToolUse` and `UserPromptSubmit` carry `"onFailure": "block"`.

**What `init --claude` says.** Without `--details` it is short, at most 120 words for a first run in a home that sends nothing: where the hooks are, that the record stays on this machine, how much text it
keeps, that a session's start copies the repository's files, how to turn the claims ask off, where the copy of your settings file is, and that the
program must not be deleted while the hooks are there. In a home that is connected to a plane, or whose claims go to the claim witness, it says that the record is
sent where you set that up. What did not go as usual is always said: hooks that were moved here from another program, or added beside others of Indie's, a skill of your own that was left alone, a
claims ask that was kept as you set it, hooks of the project that record too, an error. `--details` says all of it at length, with the list of the hooks,
what each text mode keeps, and this machine's public key and id; it does so on a later run too, when there is nothing left to install.
Without `--claude`, `--details` is an error that names the whole command.
Source: `internal/cli/initsaid.go`. Tests: `TestInitSaysInShortWhatAPersonMustKnow`, `TestInitDetailsSaysAll`, `TestInitInShortSaysWhatWasNotUsual`,
`TestInitSaysWhatTheTextModeKeeps`, `TestInitDoesNotSayOnlyHereInAHomeThatSends`, `TestInitDetailsNeedsClaude` (`internal/cli/initsaid_test.go`).

**The hooks follow your settings, not a project's.** Claude Code gives the `env` of a project's `.claude/settings.json` and
`settings.local.json` to every hook, also to the ones in your own settings. Those files come with a repository. So each hook's
command names the folder of your record (`--home`), and a hook takes back every variable it reads (`VALOR_*`, `ONEDROID_*`,
`HOME`, `CLAUDE_CONFIG_DIR`, `GH_HOST`, `SSL_CERT_FILE`, `SSL_CERT_DIR`) that a project set. The session's start in the record
names them: "this project's settings set VALOR_VERDICT: not followed". It also names variables that act before Indie runs, such as
`PATH`: those stay ([SECURITY.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/SECURITY.md), boundary 1).

- **Your own value** comes back when it is in the `env` of your user settings (`~/.claude/settings.json`, or the one in your
  `CLAUDE_CONFIG_DIR`). One that you set in your shell holds in every project whose settings do not name that variable. In one that does,
  Claude Code has already replaced it, and the hook uses neither: so put such a switch into your user settings.
- **Which files are the project's:** the two in the folder the session was started in, and the `settings.local.json` at the
  repository's root (for a second worktree, the main one's). That is what Claude Code 2.1.358 gives to hooks.
- **A settings file that Indie cannot read** counts as one that sets everything in this list, but `HOME` and `CLAUDE_CONFIG_DIR`, since Claude Code can
  read some that Indie cannot. The session's start says "cannot read" with its path.
- **A variable that the project's file no longer names** (another branch, a corrected file) stays taken back until you start a new session: Claude Code goes on
  giving hooks the old value until its process ends, also after `/clear`. Indie keeps the names it has seen, never a value, in `sessions/<id>.projectenv`.
  A session that is not a new start (`/clear`, a resume) takes over the names seen in the same repository in the last 30 days. A change of the settings
  during a session is named in the record as well.

A command written before 0.6.41 names no folder: where a project then moves the record, the prompt and tool-call hooks refuse and ask you to run
`onedroid init --claude` once more; `onedroid doctor` says so too.

**A project can switch every hook off**, yours too, with `"disableAllHooks": true` in its settings. That is Claude Code's own
switch, and Indie cannot run then. `onedroid doctor` (and the dashboard's "Is it recording?") names each session among the 40 newest
that Claude Code ran and no hook recorded (its transcript shows no Indie hook at a turn's end), with the settings file that did it when it is still there. To keep the hooks on whatever a
project says, put them into Claude Code's managed settings, which needs an administrator of the machine:
https://code.claude.com/docs/en/managed-settings.
Source: `internal/recorder/projectenv.go` (`HookSetup`), `internal/recorder/projectnamed.go` (`addNamed`, `keepNamed`), `internal/recorder/unrecorded.go` (`checkUnrecorded`). Tests: `TestDoctorNamesASessionNoHookRecorded`, `TestAProjectDoesNotMoveTheRecord`,
`TestAProjectDoesNotSwitchTheChecksOff`, `TestThePersonsOwnEnvironmentIsFollowed` (`internal/cli/projectenv_test.go`), `TestWhatAProjectNamesIsTakenBackInEveryForm`,
`TestWhichFoldersAreTheProjects`, `TestThePersonsOwnValueComesBack` (`internal/recorder/projectenv_test.go`), `TestANameTheProjectDroppedIsStillTakenBack` (`internal/recorder/projectnamed_test.go`).

Source: `internal/recorder/hook.go:33` (`ClaudeEvents`, the list), `internal/recorder/claude.go:147-151` (`failClosed`:
which hooks can refuse, and why they fail closed), `:200` (`cmd["onFailure"] = "block"`).
Tests: `internal/cli/initclaims_test.go`, `internal/install` package tests.

The other side: with the binary gone, Claude Code refuses every prompt and tool call until you
run `onedroid uninstall --claude` ([SECURITY.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.50/SECURITY.md), boundary 1).
`onedroid doctor` reports the missing binary. Not run here (it needs Claude Code to hit the
missing hook): `TestScenarioMissingBinary`, `internal/cli/scenario_test.go:266`.


## Set up Indie for a team's repository

This section is for a team that wants every developer on one shared repository to use Indie. Nothing here is a
new feature: it says which command each person runs, where its result lives, and what the team commits.

How it was shown. On 3 Dec 2026 a bare "origin" repository and two developer clones, dev-a and dev-b, were set up,
each developer with a home of their own (`HOME`, `VALOR_HOME`, `CLAUDE_CONFIG_DIR`, `XDG_CONFIG_HOME` and the git config
all inside a fresh folder), with a binary built from this tree at commit `8fb9e6f`, after v0.6.1 (`onedroid 0.1.0-dev`,
Go 1.24.0, Linux). Every
command below was run there, in the order shown. The sessions are replayed, as in "How to read this page": no real
Claude Code session ran. The witness part is configuration only: the keys are placeholders and no call to any witness
was made. Paths are shortened to `<walk>`.

First, the binary: each developer installs it as in [A00](#a00-indie-installs-on-linux-and-macos-with-go-install-homebrew-or-a-checked-release-archive-on-windows-it-runs-in-wsl), in "Install and record". Then
this note is all a new developer needs. It is short enough to put in your own `CONTRIBUTING.md` or README, because
Indie has no project-level setup of its own (T2):

```sh
onedroid init --claude --claims-ask   # once per developer: your Claude Code settings and your own record
onedroid init                         # once per clone: the git hooks (the repository already has .github/valor.yml)
onedroid doctor                       # is it recording? exit 1 when something is wrong
onedroid ui                           # one link to your own dashboard
```

| Where it lives | What | Who runs what | In the repository? |
|---|---|---|---|
| This machine | the `onedroid` binary; every hook calls it by its absolute path | each developer installs it | no |
| This user | Claude Code's user settings with 11 hooks (`$CLAUDE_CONFIG_DIR/settings.json`, else `~/.claude/settings.json`), two skills beside it, and Indie's home (`$VALOR_HOME`, else `~/.valor`: the record, `config.json`, the witness key) | each developer: `onedroid init --claude` | no |
| This clone | four git hooks in `.git/hooks`, the mark in `.git/valor` | each developer, in each clone: `onedroid init` | no |
| This repository | `.github/valor.yml` | one person: `onedroid init --opt-in`, commit, push | yes |

### T1. Each developer runs `onedroid init --claude --claims-ask` once on their own machine; it changes that developer's Claude Code user settings and Indie home, and nothing in the repository.

```sh
onedroid init --claude --claims-ask --details
git status --short
ls -a
grep -c 'hook claude' "$CLAUDE_CONFIG_DIR/settings.json"
ls "$VALOR_HOME"
```

Output (trimmed): `Skill installed: <walk>/dev-a/claude/skills/onedroid-claims/SKILL.md` (and `onedroid-witness`),
`Claims ask: on, for every session. ...`, `Added or moved to this binary: 11 recording hook(s) in
<walk>/dev-a/claude/settings.json:`, then the 11 event names. `git status --short` printed nothing; `ls -a` listed
`.git` and `README.md` only; the `grep -c` printed `11`; `ls "$VALOR_HOME"` listed `claude-install.json
claude-skills.json config.json machine-id passlist.key sessions`. Each hook line names the binary by its path on that
machine: `'<walk>/bin/onedroid' hook claude Stop`. So the same file cannot be copied to another machine, and the two
hooks that can refuse (`PreToolUse`, `UserPromptSubmit`) are installed to fail closed (A0).

`--claims-ask` is the developer's choice, kept in their own `config.json` (T5). It is also the default (B3); with
`--no-claims-ask`, recording works and the agent is not asked for claims. A later plain `init --claude` keeps the choice.

Source: `internal/cli/main.go:499-519` (the `--claude` branch), `internal/cli/blackbox.go:100-154` (`claudeInstall`),
`:49-96` (`claimsSetup`), `internal/recorder/claude.go:24` (`ClaudeSettingsPath`), `internal/recorder/skillsinstall.go:42`
(skills beside the settings file), `internal/recorder/store.go:42` (`Home`).
Tests: `TestInitClaudeInstallsTheClaimsProcess` (`internal/cli/initclaims_test.go:23`).

### T2. Indie has no project-level Claude Code setup: `init --claude` writes only the user's settings, and a project that commits recording hooks of its own is warned that every event would be recorded twice.

`onedroid init --claude` has no flag for a project scope and no option to write into the repository: its only
settings file is the user's (`ClaudeSettingsPath`, T1). After it, the clone was unchanged (T1: `git status --short`
printed nothing, no `.claude` folder). What a team can put in the repository instead is the setup note above, and
`.github/valor.yml` (T3). Do not commit recording hooks to the project's `.claude/settings.json`: they would name one
machine's binary path, and with the user's hooks also installed they record twice. A throwaway repository whose
`.claude/settings.json` held one Indie hook line, then `onedroid init --claude`:

```sh
cat .claude/settings.json
onedroid init --claude
```

```
{"hooks":{"Stop":[{"hooks":[{"type":"command","command":"/opt/onedroid/onedroid hook claude Stop"}]}]}}
...
WARNING: this project's own Claude Code settings also run recording hooks (<walk>/dev-b/dupe/.claude/settings.json: Stop). With the hooks above, every event of a session here is recorded twice: remove one set.
```

`onedroid doctor` checks the user's settings only: when none of Indie's hooks is there, its problem line adds "hooks in
a project's own .claude/settings.json are not checked".

Source: `internal/cli/blackbox.go:90-94` (the warning), `internal/recorder/skillsinstall.go:160-189`
(`ProjectRecordingHooks`: reads `.claude/settings.json` and `settings.local.json` of the folder), `internal/recorder/heartbeat.go:521`
(the doctor line).
Tests: `TestInitClaudeLeavesAForeignSkillAndWarnsOfDoubleHooks` (`internal/cli/initclaims_test.go:80`),
`internal/cli/uninstall_kitfiles_test.go:120,139`.

### T3. One person runs `onedroid init --opt-in` and commits `.github/valor.yml`; from the next commit on, every developer's commits carry `Valor:` lines, and the file says that this shows spend per author.

```sh
onedroid init --opt-in
cat .github/valor.yml
git add .github/valor.yml
git commit -q -m 'Opt in to OneDroid cost lines'
git push -q origin main
git -C <origin.git> ls-tree -r --name-only main
```

Output (trimmed): the four git hooks `Installed`, `Mark set at ...`, `Wrote <walk>/dev-a/repo/.github/valor.yml. Commit it
to opt this repository in: the commit that adds it carries no 'Valor:' lines, the commits after it do.`, and

```
WARNING: On an opted-in repository, `git log` shows AI spend per author: every commit carries its author's token counts, readable by anyone who can read the repository. "Admins only" applies to the hosted page only.
Not opted in yet: the hooks write nothing until HEAD has .github/valor.yml (`onedroid init --opt-in`, then commit it; staged does not count).
```

The file opens with a warning of its own saying the same, then `enabled: true` and the ticket-key settings (`ticket.patterns`, `ticket.pattern`,
`ticket.hash_numbers`), all commented. The commit that adds it printed no `Valor:` line. `git ls-tree` on origin listed
`.github/valor.yml` and `README.md`. The team decides to opt in; the warning is the cost: anyone who can read the
repository can read each author's token counts in `git log` (C1).

Source: `internal/cli/main.go:614-632`, `internal/install/optin.go:13` (`OptInFile`), `:18` (`AuthorWarning`),
`:21` (`OptInTemplate`), `:207-215` (`WriteOptIn`, which never commits), `:55-57` (`OptedIn`: only what HEAD has counts).
Tests: `TestOptInMustBeCommitted` (`internal/install/install_test.go:479`), `TestParseOptIn` (`:456`).

### T4. The git hooks are per clone and are not committed: a fresh clone has the file but no hooks, so each developer runs `onedroid init` in each clone.

```sh
git clone -q origin.git dev-b/repo       # dev-b
ls .git/hooks | grep -v sample
onedroid status
onedroid init
ls .git/hooks | grep -v sample
git status --short
ls .git/valor
tail -n 4 .git/hooks/post-commit
```

dev-b's clone had `.github/valor.yml` and no hook: the `ls | grep` printed nothing (exit 1), and `onedroid status` said
`onedroid status: no mark in this worktree yet; run `onedroid init` here` (exit 1). After `onedroid init`: `Installed`
for `prepare-commit-msg`, `commit-msg`, `post-commit` and `post-rewrite`, `Mark set at ...`, and the same warning as
T3. `git status --short` printed nothing again; `ls .git/valor` printed `mark.json`. The hook ends with
`"$valor_bin" hook post-commit "$@" </dev/null >/dev/null || :` and `exit 0`: it calls the binary by the path it was
installed with, falls back to `onedroid` on the `PATH`, and never blocks a commit (an earlier hook of your own runs first,
unchanged). The mark starts counting at that moment: spend before it is not counted unless the developer runs `onedroid
init --backfill` (C3). A clone whose hooks are managed by another tool (husky, a `core.hooksPath` folder) gets a note
saying what to add instead; that case was not run here (`TestManagersDetected`, `internal/install/install_test.go:228`).

Source: `internal/install/install.go:181-196` (`Local`: the hooks go in the clone's own `.git/hooks`), `:62`
(the binary's absolute path), `:448-450` (the fallback), `internal/mark/mark.go:55` (the mark is in the clone's git
folder), `internal/cli/main.go:570,590-613`.
Tests: `TestLocalInstallNeverBlocks` (`internal/install/install_test.go:111`), `TestLocalCallsValorAndChains` (`:155`).

### T5. What claims are asked for, whether a disproven claim is sent back, and how much text the record keeps are each developer's own choice, kept in that developer's home.

```sh
onedroid claims ask                 # dev-a
onedroid claims tools
onedroid claims ask off             # dev-b
onedroid claims fix off
onedroid text hash
grep -E 'claims_ask|claims_fix_off|text_mode' "$VALOR_HOME/config.json"    # dev-b, then dev-a
```

dev-a's `claims ask` printed `Claims ask: on, for every session. ...`; `claims tools` listed which calls make a turn
"changed something" (`Edit, Write, MultiEdit, NotebookEdit: always`, Bash unless it plainly cannot change a file, an MCP
tool by the first of the words `create update edit write ...`; `claims tools count|skip <word>` changes them). dev-b's
three commands printed `Claims ask: off. ...`, `Claims fix: off. Each turn's claims are still checked and shown at its
end (🟢 proven, 🔴 disproven, 🟠 unproven, ⚪ not checkable); none is sent back.` and `Text mode: hash. From the next
event, the record keeps the sha256 of prompts, ...`. dev-b's `config.json` then held `"claims_ask": false`,
`"claims_fix_off": true`, `"text_mode": "hash"`; dev-a's still held only `"claims_ask": true`. (Both were then set back.)

What each mode keeps, for the developer to choose (P2): `short`, the default, the first 200 characters of each prompt,
message and tool input; `full`, all of it, so whole prompts sit on disk in that home; `hash`, only a sha256. A team that
wants one policy writes it in the setup note: Indie has no way to set it for others. `claims fix off` and `text` change
only what is shown and kept on that machine.

Source: `internal/cli/claimscmd.go:212` (`claimsAsk`), `internal/cli/claimsfix.go:14`, `internal/cli/claimstools.go:22`,
`internal/cli/textcmd.go:34` (`textCmd`), `internal/recorder/guard.go:57-94` (the `config.json` fields).
Tests: `TestClaimsTools` (`internal/cli/claimstools_test.go:12`), `TestTextCommand` (`internal/cli/textmode_test.go:35`).

### T6. The claim witness is optional and per developer: a developer stores a key and may point Indie at their own `https://` witness with `--url`; `onedroid claims remote` and `onedroid egress` show which one is in use.

(Experimental, B9. Off by default.) Each developer does this in their own home, because the key, the address and the
consent are kept there. The key is one line on standard input, starting `odk_` (a private Evidence instance's key looks
different: see below); the address comes with `show` or `fix`:

```sh
onedroid claims remote
printf '%s\n' odk_PLACEHOLDER_not_a_real_key | onedroid claims remote key
onedroid claims remote show --url http://witness.example.internal/mcp --yes
onedroid claims remote show --url ftp://witness.example.internal/mcp --yes
onedroid claims remote show --url https://witness.example.internal/mcp --yes
onedroid claims remote
grep claims_remote "$VALOR_HOME/config.json"
onedroid egress
```

Output (trimmed). First `claims remote`: `Claims remote check: off. Nothing leaves the machine. (experimental)`,
`address: https://evidence.onedroid.ai/mcp`, `key: not set`, `consent: never given`. The key command:
`Claim witness key stored in <walk>/dev-a/valor/claims-remote/key (mode 0600). It is never printed or logged.` The first two
addresses were refused with exit 2:

```
onedroid claims remote: the claim witness address must be https://host/path, or http:// to this machine only
```

The third printed the consent text (it names the address: `to the OneDroid claim witness at
https://witness.example.internal/mcp.`) and `Claims remote check: show (consent recorded 2026-12-03T09:47:09Z).` Then
`claims remote` printed `address: https://witness.example.internal/mcp`, `key: set (file)` and `consent: given ...`;
`config.json` held `"claims_remote": "show"`, `"claims_remote_url": "https://witness.example.internal/mcp"` and the consent time;
`onedroid egress` said `The kit opened no connections.` and, because the check is on, `the kit calls the OneDroid claim
witness at https://witness.example.internal/mcp at the end of a turn that has a claims block ... Turn it off: onedroid
claims remote off`. No claim was sent in this walk: the check was turned on only to show its configuration, and no
turn ended while it was on.

What `--url` accepts: `https://host/path`, with no user name, no query and no fragment, or `http://` to a loopback
address only (`localhost`, any `127.x.x.x`, `::1`; `localhost` in lower case, `internal/claimcheck/claimcheck.go:203`). It is checked when you give it, and kept in `config.json` (empty when it is the
default). A bad address changes nothing.

**A witness that is not one of OneDroid's own has to be taken by a person, once.** Indie holds the signing keys of
`evidence.onedroid.ai` and `evidence-dev.onedroid.ai`. For any other host, `claims remote url`, `show`, `fix` and `releases` ask
at a terminal: they read the witness's key list from its host (`/api/witness/keys`; your key does not go with it), show what the
witness calls itself and, on a line of its own, the fingerprint of its keys, and take them when you type `y`. Compare the fingerprint
with what the operator gave you: whoever holds that key decides what counts as witnessed on this machine. A name with anything but
letters, digits and `. _ : -`, over 60 characters, or of one of OneDroid's own witnesses is refused. Without a terminal they
refuse with exit 1, also with `--yes`, and change nothing. **What this does not stop:** a script that answers through a
pseudo-terminal, and a program that runs as you and writes the file in `claims-remote/keys/`, where the keys are kept. Nothing is sent to a
witness whose keys are not known, by any command. A private Evidence instance publishes its list only at its own address, not beside the claims address. Give the list
there, or a file of it from its operator, with `--keys`; this also replaces the keys after the operator changed them:

```sh
onedroid claims remote url http://localhost:8081/mcp --keys http://localhost:8082/.well-known/witness.json
```

An address given to `--keys` follows the rules of `--url`: `https://`, or `http://` to this machine only. (The outputs in this section are from before this rule: `https://witness.example.internal/mcp --yes` is refused now
until its keys were taken.)

Name only a host you run or trust. The consent text always points
to the public price list (`https://evidence.onedroid.ai/api/witness/price`), whatever the address: the prices of a private
instance are its operator's.

Where the key comes from: `ONEDROID_WITNESS_KEY`, when it is not empty, wins over the file. dev-b used it:

```sh
ONEDROID_WITNESS_KEY=odk_PLACEHOLDER_env_key onedroid claims remote show --url https://witness.example.internal/mcp --yes
onedroid claims remote
ls "$VALOR_HOME/claims-remote"
```

The first command was accepted and the second, run without the variable, said `key: not set`; the third said the folder
does not exist (exit 2): an environment key is never written to disk. The hooks read the variable when they run, so
it has to be set in the environment Claude Code is started from. The walk then ran `onedroid claims remote off` in both
homes and `onedroid claims remote key --remove` in dev-a; `onedroid egress` named no witness afterwards.

A private Evidence instance (a witness an organisation runs for itself) makes its own API keys: 43 letters, digits, `-`
and `_`, never starting `odk_`. Its operator hands each developer one. `claims remote key` stores such a key too, and
Indie never sends a key that does not start `odk_` to OneDroid's public witness: `show`, `fix` and `releases` refuse it until the
instance's address is given with `--url`, or saved before with `claims remote url`, the turn-end check stays off, and `onedroid audit witness` sends nothing. The
host decides, not the spelling: a trailing slash or dots, another path, a port or upper case on `evidence.onedroid.ai`
is still the public witness. The same holds for a key in `ONEDROID_WITNESS_KEY`. dev-c, with the key its operator gave
it (a placeholder of the same shape here):

```sh
printf '%s\n' private_instance_key_PLACEHOLDER_0000000000 | onedroid claims remote key
onedroid claims remote show --yes
onedroid claims remote show --url https://evidence.onedroid.ai/mcp/ --yes
onedroid claims remote show --url https://witness.example.internal/mcp --yes
printf '%s\n' not-a-key | onedroid claims remote key
```

The key was stored (`Claim witness key stored in <walk>/dev-c/valor/claims-remote/key (mode 0600). It is never printed
or logged.`). The first two `show`s were refused with exit 1 and changed nothing, each with:

```
onedroid claims remote show: this key belongs to a private Evidence instance (it does not start with odk_), but the address is OneDroid's public witness, and such a key is never sent to evidence.onedroid.ai. Nothing was changed. Save the instance's address, then run your command again: onedroid claims remote url https://...
```

`claims remote url` saves the address and changes nothing else: the mode, `--only`, `--rounds` and a session's own setting
stay. While the check is off it asks nothing, because nothing is sent. While it is on, for the home or for a session,
it prints the consent text with the new address and needs a yes (`--yes`, or typed; a new witness's key only typed). Followed like this,
`onedroid claims remote releases --only deploy` is refused, then the address is saved, and the same command then works as written.

The third printed the consent text naming `https://witness.example.internal/mcp` and `Claims remote check: show
(consent recorded ...)`; `onedroid claims remote` then showed that address and `key: set (file)`. The last key was
refused with exit 1: `onedroid claims remote key: a key starts with odk_ (OneDroid's witness), or is a private Evidence
instance's key (43 letters, digits, - and _); no spaces; write it on one line of standard input (nothing was stored)`.
With no key at all, `show` and `fix` say both ways to get one: a key from https://evidence.onedroid.ai/account/api-keys,
or a private instance's key from its operator, given with the instance's address.

Source: `internal/cli/claimsremote.go:42` (`keyEnv`), `:67-72` (`remoteURL`), `:76-94` (`remoteKey`), `:97-140` (`odkKey`,
`privateInstanceKey`, `publicWitnessRefusal`, `onPublicWitnessHost`, `witnessHost`), `:286-330` (the status), `:373`
(which keys are stored), `:404-463` (`remoteOn`, `--url`, the private key check), `internal/cli/remotecheck.go:388`,
`internal/cli/auditwitness.go:945` and `:968` (the witness step's key and address),
`internal/claimcheck/claimcheck.go:177` and `:194-210` (`checkURL`), `internal/cli/egresscmd.go:26`,
`internal/cli/remoteurl.go` (`claims remote url`), `internal/cli/witnesskeys.go` (`acceptWitness`), `internal/claimcheck/keys.go`.
Tests: `TestAnUnknownWitnessIsTakenByAPersonOnly`, `TestACachedAnswerIsReadFromItsSignedRecord` (`internal/cli/witnesskeys_test.go`), `TestTheAddressMustBeHTTPSOrThisMachine` (`internal/claimcheck/claimcheck_test.go:325`),
`TestRemoteKeyIsStoredPrivatelyAndNeverPrinted` (`internal/cli/claimsremote_test.go:342`),
`TestRemoteShowAndFixNeedAKeyAndConsent` (`:400`), `TestRemoteEgressNamesTheWitnessOnlyWhenOn` (`:1020`),
`TestAPrivateKeyIsRefusedOnEverySpellingOfThePublicAddress`, `TestTurnEndCheckStaysOffForAPrivateKeyOnThePublicAddress`,
`TestAuditWitnessSendsNoPrivateKeyToThePublicAddress`, `TestRemoteKeyTakesAPrivateInstanceKey`,
`TestAPrivateKeyNeedsItsInstancesAddress` and `TestNoKeyMessageNamesThePrivateInstanceRoute`
(`internal/cli/privatekey_test.go:36`, `:62`, `:100`, `:132`, `:164`, `:203`); `TestTheRefusalsCommandChangesOnlyTheAddress`,
`TestTheAddressNeedsConsentOnlyWhileACheckIsOn` and `TestTheAddressCommandRefuses` (`internal/cli/remoteurl_test.go`).

### T7. At the end of a turn that changed something, each developer sees one line per claim with a mark, in their own Claude Code, and a disproven or unproven claim goes back to their agent.

Replayed, as in B0: dev-a's session wrote `hello.txt` and ended with two claims, dev-b's wrote `bye.txt`, ran a failing
`go test ./...` and said "Done: all tests pass.", citing a `go vet` run that never happened. What Claude Code received
from `onedroid hook claude Stop`:

```
{"systemMessage":"OneDroid Indie · 2 claim(s): 1 🟢 1 ⚪\n🟢 C-001 hello.txt contains hi\n     hello.txt:1: hi\n⚪ C-002 I will open the pull request\n     a promise: the record cannot show what has not happened yet"}
{"decision":"block","reason":"OneDroid Indie checked this turn's claims against the session record (check 1 of 2). Fix each one below by yourself: ...\n🔴 \"Done: all tests pass.\": the last test run (toolu_msg_b1_t) exited 1. To fix: correct or withdraw the sentence, ...\n🟠 C-002 \"go vet is clean\": no call in this session ran exactly `go vet ./...` as its own call, in this folder. To fix: run `go vet ./...` ..."}
```

The first is what the developer sees (🟢 proven, ⚪ not checkable: B0's table has all four marks); the second goes to the
agent, which fixes the claims by itself, at most twice per prompt. A developer who set `claims fix off` (T5) sees the
marks and nothing is sent back.

Source: `internal/cli/auditstop.go:22` (`stopAudit`), `:100` (the `systemMessage`), `internal/cli/audit.go:122` (`auditTurn`).
Tests: as B0 (`TestStopAuditMarksAndSendsBack`, `internal/cli/audit_test.go:128`).

### T8. Each commit carries its own author's `Valor:` line, and `onedroid report` on the shared repository totals everyone's commits per ticket and per model, with the author in `--csv` and `--json`.

dev-a committed `ABC-7` after the opt-in, dev-b pulled and committed `ABC-8`. The two commits:

```
ABC-7 add hello.txt

Valor: id=01M8XMSXD580D1V86SQNV5DKVC ticket=ABC-7 model=claude-sonnet-5-5 in=4020 out=560 cr=20000 cw5=3000 cw1h=0
```

```
ABC-8 add bye.txt

Valor: id=01M8XMSXPKZCFSB0RK8P85D2G5 ticket=ABC-8 model=claude-opus-5-5 in=10070 out=2140 cr=0 cw5=0 cw1h=0
```

Each line is read from the Claude Code transcripts on that developer's own machine (`onedroid status` before the
commit listed the same numbers as "not in a commit yet"). Then, in dev-a's clone after `git pull`:

```sh
onedroid report
onedroid report --csv - | cut -d, -f1,3,5,7,8,9
```

```
4 commit(s), 2 with 'Valor:' lines; 2 line(s) counted.

ticket                                   in          out     cache read    cache wr 5m    cache wr 1h   list price
ABC-8                                10,070        2,140              0              0              0        $0.08
ABC-7                                 4,020          560         20,000          3,000              0        $0.02
...
Total: 39,790 tokens, $0.11 at list price (prices of 2026-11-23; not a bill).
```

and the CSV rows `35af3f87aa2cb68e...,Dev B,ABC-8,claude-opus-5-5,10070,2140` and `ec75553384fac873...,Dev A,ABC-7,claude-sonnet-5-5,4020,560`
(the first column is the commit's hash, cut here; hashes and ids differ in every run). The text report groups by ticket and model, not by author:
the author is in the CSV and JSON rows, and `git log --format='%an | %s'` shows who wrote each commit. `onedroid report`
reads the commits this clone has, so a developer pulls first. A commit made before the opt-in commit has no line
(the report says "4 commit(s), 2 with 'Valor:' lines"). List prices, not a bill (C2).

Source: `internal/valorline/valorline.go:63` (`Parse`), `internal/report/report.go:25,34` (the `Author` field), `internal/report/report.go:87`, `internal/report/report.go:318` (`CSVHeader`).
Tests: `TestScenarioAmend` and `TestScenarioReportCSV` (`internal/cli/scenario_test.go:79,548`), `TestReportByCommit`
(`internal/cli/reportby_test.go:60`).

### T9. Each developer's dashboard (`onedroid ui`) and `onedroid doctor` run on their own machine and look only at their own home.

```sh
onedroid ui --port 8794
curl -sL -c jar -o /dev/null -w '%{http_code} %{content_type}\n' '<the link it printed>'
onedroid ui stop
onedroid doctor
```

Output (trimmed): `OneDroid Indie dashboard: http://127.0.0.1:8794/?key=<key>`, `200 text/html; charset=utf-8`,
`Stopped the dashboard at http://127.0.0.1:8794/`. `onedroid doctor` in each clone, after setup:

```
Settings  <walk>/dev-a/claude/settings.json
Record    <walk>/dev-a/valor
Sessions  0 checked

OK: every hook is installed and runs, and each checked session's record matches Claude Code's transcript.
```

There is no shared dashboard: the page shows the record in that developer's `VALOR_HOME` (UI1, UI2). The team's
shared view is `onedroid report` on the repository (T8). A developer whose recording stopped is told by `onedroid
doctor`, which exits 1 (T10 shows its output after removal).

Source: `internal/cli/uicmd.go:82` (`uiCmd`), `internal/cli/doctorcmd.go:16` (`doctorCmd`).
Tests: `internal/cli/uicmd_test.go`, `TestDoctorCommand` (`internal/cli/doctorcmd_test.go:82`).

### T10. To remove it, each developer runs `onedroid uninstall --claude` before deleting the binary, then `onedroid init --uninstall` in each clone; the commits keep their `Valor:` lines.

```sh
onedroid uninstall --claude
grep -c 'hook claude' "$CLAUDE_CONFIG_DIR/settings.json"
ls .git/hooks | grep -v sample
onedroid init --uninstall
onedroid doctor
```

Output (trimmed): `Skill removed: ...` (two), `Removed 11 recording hook(s) from <walk>/dev-a/claude/settings.json:`, one line per hook,
`The record already written stays in <walk>/dev-a/valor: onedroid uninstall --claude --purge deletes it (and leaves the git hooks).`
The settings file did not exist afterwards (`grep: ...: No such file or directory`): `init --claude` had created it, so
uninstall removed it; a file that held other settings keeps them. `uninstall --claude` left the four git hooks
(`ls .git/hooks | grep -v sample` still listed them). `onedroid init --uninstall` printed `Removed 4 onedroid hook(s) from
<walk>/dev-a/repo/.git/hooks; put back 0 earlier hook(s).` and the hooks were gone. `onedroid doctor` then said
`problem   no Claude Code settings at <walk>/dev-a/claude/settings.json, so nothing is recorded: run `onedroid init --claude`` (exit 1).
On dev-b the same two commands ran, and `git log --format=%B -n 2 | grep -c '^Valor:'` still printed `2`: the lines are
history. Order matters: with the hooks installed and the binary gone, Claude Code refuses every prompt and tool call (A0,
P3), while the git hooks never block a commit. `.github/valor.yml` is the team's file: delete it, or set `enabled: false`,
and commit that, to stop the lines for everyone.

Source: `internal/cli/blackbox.go:156-190` (`claudeUninstall`), `:192-206` (`uninstallCmd`: `--claude` leaves git hooks),
`internal/cli/main.go:559-566` (`init --uninstall`), `internal/recorder/claude.go:264-361` (`UninstallClaude`: a created file is removed).
Tests: `TestUninstallClaudePurgeLeavesGitHooks` (`internal/cli/uninstallcmd_test.go:89`), `TestUninstallRemovesEverythingAndSaysWhat` (`:19`).

**Not shown in this section.** A real Claude Code session (the sessions were replayed); any call to a claim witness (none
was made, and the keys were placeholders); a repository whose hooks are managed by husky or a `core.hooksPath`
folder (T4); `onedroid init --global`; `onedroid connect` (P4); Windows (not supported).

Pages: [Dashboard](/indie-dashboard) · [Agent claims](/indie-claims) · [Token cost](/indie-cost) · [Credentials](/indie-credentials) · [Privacy](/indie-privacy) · [Known limits](/indie-limits)
