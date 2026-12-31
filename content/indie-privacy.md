---
title: Indie privacy: what stays on your machine
nav: Privacy
description: What onedroid keeps, where, who can read it and what can leave the machine, each claim with its check.
section: OneDroid Indie
order: 49
---

> These pages are made from [`docs/PRODUCT.md`](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.48/docs/PRODUCT.md) in the OneDroid Indie repository (release v0.6.48, commit `1be5157`). That file is the source and travels with the code; the pages are regenerated from it on each Indie release.

## 5. What stays on your machine

### P1. Nothing leaves the machine on its own, and the kit's own connections are listed.

```sh
onedroid egress
```

```
The kit opened no connections. It reaches only GitHub, for `onedroid post` and `onedroid report --pr`, and an Enterprise plane once `onedroid connect` connects one; the price list and the basic pack are built in.

The agent's connections: none named in its recorded tool calls.
```

Only four places in the source import `net/http`: the plane client (`internal/plane`, used by `connect`, `sync`,
`evidence push`, `runner`), GitHub (`internal/post`), the claim witness client (`internal/claimcheck`, used only after
you turn on `onedroid claims remote show|fix`, B9) and the local page (`internal/ui`, `internal/cli/uicmd.go`).
Nothing leaves the machine on its own: the claim witness is something you turn on (off by default, with a key you
store and a consent you give), and while it is on `onedroid egress` names it and lists each call. The GitHub check of
push sentences (B11) is the same: off until `onedroid claims github on` with your consent, its calls go through
`internal/post` and are logged as `stop github`, and while it is on `onedroid egress` names it.
The module has no dependencies (`go.mod` has a `module` and a `go` line and no `require`). There is no daemon and no proxy; Claude Code runs the hook once per event.

```sh
grep -rl '"net/http"' --include=*.go --exclude=*_test.go .
cat go.mod
```

And with the network cut (Linux, needs `unshare`), `sh scripts/egress-test.sh "$(command -v onedroid)"` ran every
command in a network namespace with no DNS and no route:

```
PASS  post (GitHub is cut: must fail)    exit 1
PASS  egress log: only GitHub (1 line(s)) exit 0
PASS  connect (the plane is cut: must fail) exit 1
69 passed, 0 failed
```

The agent's connections are the hosts its tool calls named, as the hooks recorded them: the host of every URL in a
tool input (a URL's user and password are never taken for it), and, in a Bash command, the bare hosts and IPs that
curl, wget, ssh, nc (ncat), nmap and dig are pointed at (`curl evil.example`, `ssh deploy@10.1.2.3`, `ssh -J
jump.example host`, `nmap 10.0.0.0/24`, `2001:db8::/32`, `10.0.0.1-20` or `10.0.0.1,2,3` as written,
`dig @1.1.1.1 example.com`, `http://[2001:db8::1]/`). Only a command in command position counts: after an
assignment, a shell keyword (`then`, `do`, `!` …) or a wrapper (`sudo`, `env`, `timeout`, `xargs` and the like, each
with its own options that take a value), and inside a shell's `-c` string (`bash -c '…'`, three levels deep), so
`echo curl x.example` names none. Options that take a value (an output file, a header, a key file) and redirect
targets are not hosts, except the ones that name one: curl's proxy, `--url`, `--resolve` (the host and each address)
and `--connect-to` (both hosts); ssh's `-J`, `-o ProxyJump=` and the target of `-L` and `-R`; nc's proxy.

They are hosts the agent named, not connections made, and the reading has known limits:
- not read: a host built in a shell variable or by command substitution (`$(…)`, backticks), read from a file
  (`xargs -a`, `curl -K`), given in another option of ssh (`-o ProxyCommand=`, an `~/.ssh/config` alias's real host)
  or `env -S`, a command `watch` is given as one string, or reached by a program the command starts;
- read although not contacted: a URL anywhere in a tool input counts, also inside data (`curl -d`, `-H`), an `echo`
  or a file the agent writes. This errs towards naming too much, so a scope check lists it as a violation rather than
  missing it.

Source: `internal/cli/egresscmd.go:25`, `internal/egress`, `internal/recorder/hosts.go` (`hostsIn`). Tests:
`TestHostsInBareArguments`, `TestHostsInOtherToolsURLsOnly`, `TestHookRecordsBareHost`
(`internal/recorder/hosts_test.go`), `TestEgressRecordsEveryGitHubCall`
(`internal/cli/egresscmd_test.go:31`), `TestEgressNothingYet` (`:117`), `scripts/egress-test.sh`.

### P2. The record is private to your user, and how much text it keeps is your choice.

```sh
ls -la "$VALOR_HOME"          # directories drwx------, files -rw-------
onedroid text                 # Text mode: short (the default). ... first 200 characters of its text, redacted
onedroid text hash            # only a sha256 of each text
```

`onedroid text hash` printed `Text mode: hash. From the next event, the record keeps the sha256 of prompts, ...
and credential alerts keep no excerpt. Events already recorded keep what they hold. Claude Code's own transcript,
and the claims and verdict files in this home, still hold the text`. `ls -la` showed every folder `drwx------`
and every file `-rw-------`.

`short` (default) keeps the first 200 characters of prompts, messages, errors and the main field of each tool input,
secrets redacted; `full` keeps all of it, **so whole prompts sit on disk**; `hash` keeps only a SHA-256. A tool
result is kept as a hash and size. When Claude Code's `settings.json` (in `CLAUDE_CONFIG_DIR`, else `~/.claude`) existed before `init --claude`, init also keeps
a full, unredacted copy of it, secrets included, as `claude-settings.backup-<time>.json` in this folder (`-rw-------`),
for uninstall to restore from; `onedroid uninstall --purge` (or `--claude --purge`) deletes it.
The full list of files is in the README, "What stays on your machine".

Source: `internal/recorder/guard.go:116-136` (`TextMode`, `SetTextMode`), `internal/cli/textcmd.go`.
Tests: `TestTextModeFullRedactsAtAnyPosition`, `TestTextModeFullHidesOwnKeyPast200` (`internal/recorder`),
`internal/cli/textmode_test.go`.

**What a terminal shows is the text that is there.** The text in the record is other people's and the agent's: a prompt, a command, a reply. Some characters
in it make a terminal act (an escape sequence, a carriage return) or show the text in another order than it has (U+202E). When onedroid prints to a
terminal, each such character is printed as its code: `run <U+202E> txt.exe`. So is a character that nobody sees, by Unicode's own tables: a whole sentence in
tag characters (U+E0020 to U+E007F) can stand unseen behind a prompt, and the agent reads it. So the flags of England, Scotland and Wales, which are built with
tags, show codes too. What still passes unseen is what real text needs: the two joiners (U+200C, U+200D), and what picks the form of an emoji or of a
Mongolian letter (U+FE0E, U+FE0F, U+180B to U+180D, U+180F). They pass only where real text has them, at most two in a row: behind an emoji or an arrow or
sign from the same blocks of Unicode, and behind a letter or a digit of another script than Latin, with the marks on it. The emoji form alone also passes
behind a digit, `#`, `*`, `‼`, `⁉`, `〰`, `〽` and `ℹ`. Else they show codes too, since a sentence can be written in them as well. The limit: behind each of these
characters, up to two of them still pass unseen. It holds for every command but `demo` and `audit`, which hand the terminal to another program, and
`hook`, whose answer Claude Code reads, and for records of older versions too. The record keeps the text as it is, and so does everything you send into a
pipe or a file, JSON too. JSON that is printed to a terminal has the codes. The dashboard is not changed: an escape sequence does nothing there, but a direction
mark still turns the text of its own cell around, and a character that nobody sees stays unseen.
Source: `internal/cli/plainterm.go`. Tests: `TestPlainTermShowsWhatATerminalActsOn`, `TestTextThatNobodySeesIsShown` and `TestUnseenCharactersStayOnlyWhereTextNeedsThem` (`internal/cli/plainterm_test.go`), `TestShowAtATerminalIsPlain`
(`internal/cli/plainterm_linux_test.go`).

### P3. `onedroid uninstall --claude` removes exactly the hooks `init --claude` added; `--purge` also deletes the record.

```sh
onedroid uninstall --claude
```

```
Skill removed: <scratch>/claude/skills/onedroid-claims/SKILL.md
Skill removed: <scratch>/claude/skills/onedroid-witness/SKILL.md
Removed 11 recording hook(s) from <scratch>/claude/settings.json:
  ConfigChange: '<scratch>/onedroid' hook claude ConfigChange
  ... (one line per hook)
The record already written stays in <scratch>/valor: onedroid uninstall --claude --purge deletes it (and leaves the git hooks).
```

When `init --claude` saved a backup of an existing settings file (`claude-settings.backup-<time>.json`, P2), the
last line instead says the backup stays there too and that `onedroid uninstall --claude --purge` deletes both.
`--purge` was not run on this page. Tests: `internal/cli/uninstallcmd_test.go`, `internal/cli/uninstall_kitfiles_test.go`, `internal/install`.
**A purge asks a person.** It says what goes and waits for the word `purge`, typed at a terminal. Without a terminal it refuses and changes
nothing, hooks included; `--yes` is for a script of your own. An agent's own call of `onedroid uninstall` is refused (D3). Before anything is
deleted, one signed line is written to `purges.jsonl`, and it stays: when, how many sessions, whether the command ran at a terminal and in Claude
Code's environment. It holds nothing of a session. It is signed with the key that the purge deletes, so somebody with a copy of the record, or a
plane that knows the key, can tell that it was this home. `onedroid changes` shows it. When the line cannot be written, the record stays. You may
delete the file. Nothing in the home ever expires on its own.
Source: `internal/cli/purgeasks.go`, `internal/recorder/purges.go`. Tests: `TestPurgeAsksAPerson`, `TestPurgeLeavesOneSignedLine`,
`TestPurgeThatCannotBeLoggedKeepsTheRecord` (`internal/cli/purgeasks_test.go`).
Left behind on purpose: the binary, a repository's `.git/valor/` and `refs/valor/checkpoints`, committed
`.github/valor.yml` and the `Valor:` lines ([INSTALL-CODER.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.48/docs/INSTALL-CODER.md), "Uninstall").

### P4. Connecting to a OneDroid Enterprise plane is optional, off until you run `onedroid connect`, and then sends the session record there only. (not yet shown)

Not shown here: it needs a plane. Tests: `internal/cli/connectcmd_test.go`, `internal/plane`. What is sent and
when: [INSTALL-CODER.md](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.48/docs/INSTALL-CODER.md), "Connecting to OneDroid Enterprise". `onedroid runner` runs what that
plane sends, as you (SECURITY.md, boundary 2), and each request once. When the plane did not get a result, the runner
sends it again and runs nothing. Tests: `internal/cli/runnercmd_test.go`, `internal/plane/taken_test.go`.


### P5. `onedroid scope check` compares a recorded session with an approved scope.

```sh
onedroid scope check --scope scope.json --session <session id or its start> [--key "ssh-ed25519 …"] [--json]
```

Every host the session's tool calls named (P1) and every MCP tool it called must be one the scope allows, inside its
validity window, and the scope's subject must name the session. Each one outside is listed with the sequence number
of its tool call's entry (`onedroid show` gives the call); exit 1. Nothing outside: exit 0. A scope or session that
cannot be read, or a scope whose digest does not match its content: exit 2. A call refused before it ran is still
listed (the agent named the target), marked as refused. It reads the local record only and sends nothing.

A damaged record never reads as clean: a call could hide in the damage. Each of these is a `record` violation (exit 1):
a `collection_gap` the recorder wrote (hooks not running, a payload it could not keep), a missing sequence number, a
repeated one, a line of the session file that is not an entry, and the record's own signatures (P2, `onedroid sessions
verify`) when they do not cover it or do not verify, checked against this home's key or `--key`. With no key to check
against, the signatures are said under "Not checked:". A session with no tool calls says so; a session that has not
ended says that later calls are not covered.

The scope is one JSON document in canonical form (RFC 8785, JCS). `digest` is `sha256:` and the hex SHA-256 of the
canonical form of the document without its `digest` field. Stricter than RFC 8785, on purpose: a number must be an
integer of at most 2^53-1 in magnitude, written plainly (`1.0`, `1e2` and `9007199254740992` are refused, so two
encoders can never write one differently), and a duplicate key, invalid UTF-8 or a lone surrogate escape is refused
(the JSON decoder would turn the last two into U+FFFD, and two different documents would share a digest).

```json
{"anchor":{"chain":"base","record_id":"…","tx":"0x…"},
 "digest":"sha256:…",
 "environments":[{"cidrs":["10.20.0.0/16"],"hosts":["api.dev.example.org","suffix:.dev.example.net"],
                  "name":"dev","ports":[443],"schemes":["https"]}],
 "mcp":{"servers":["onedroid"],"tools":["mcp__argus__author_list_runs"]},
 "scope_id":"…","subject":{"sessions":["<session id>"]},
 "valid_from":"2026-12-01T00:00:00Z","valid_to":"2026-12-31T00:00:00Z","version":1}
```

A host is allowed when it is one of an environment's `hosts` (exact, case and a trailing dot ignored), ends with a
`suffix:` rule's suffix (the rule starts with a dot, so `suffix:.dev.example.net` allows `db.dev.example.net`, not
`dev.example.net`), or is an address inside one of its `cidrs`. A CIDR block a command named (`nmap 10.20.128.0/24`) is
allowed only inside an allowed block. An IPv4 range or list as nmap writes one (`10.20.0.1-20`, `10.20.0.1,2,3`,
`10.20.*.1`, `10.20.0.-`) is allowed when its lowest and highest address both lie inside one allowed block, since every
address it names lies between them; one that leaves the block, spans two blocks, or cannot be read (a `/prefix` after
a range, an IPv6 range, a number over 255) is a violation. An MCP tool
(`mcp__<server>__<tool>`) is allowed when its full name is in `mcp.tools` or it starts with `mcp__<server>__` for a
server in `mcp.servers`; with no `mcp`, none is.

Not checked, and said under "Not checked:" in every answer: the anchor (named, not verified), ports and schemes (the
record keeps hosts only), `denied_actions` (not read by this version), a subject named only by `agent`, and
connections: the record shows the hosts tool calls named, not the connections made, so a clean check does not show
that no other connection was made (a network egress log can).

A sub-agent's tool calls go through the same hooks and are entries of the same session, between its
`subagent_start` and `subagent_stop` entries (measured 21 Dec 2026, Claude Code with a general-purpose sub-agent: its
Bash call was the session's seq 6, between seq 5 and 7, with its host).

Source: `internal/scope/scope.go` (`Load`, `Check`), `internal/scope/jcs.go` (`Canonical`, `Digest`),
`internal/cli/scopecmd.go`, `internal/recorder/sessions.go` (`EntriesChecked`). Tests: `TestCanonicalJCS`,
`TestCanonicalRefusesBadUnicode`, `TestLoadVerifiesTheDigest`, `TestCheckFindsEachOutOfScopeTarget`, `TestCheckIPv6Blocks`,
`TestCheckRecordDamage`, `TestCheckSubjectAndNoMCPList`, `TestLoadRefusesABadScope` (`internal/scope/scope_test.go`),
`TestScopeCheckNamesEachViolationWithItsSequence`, `TestScopeCheckDamagedRecordFailsClosed`,
`TestScopeCheckCleanAndRefusals` (`internal/cli/scopecmd_test.go`).
