---
title: Indie credentials monitor: keys, alerts, block and pause
nav: Credentials
description: How onedroid refuses your registered keys, alerts on other credentials, blocks them on request and pauses a session.
section: OneDroid Indie
order: 48.5
---

> These pages are made from [`docs/PRODUCT.md`](https://github.com/OneDro1d/onedroid-indie/blob/v0.6.41/docs/PRODUCT.md) in the OneDroid Indie repository (release v0.6.41, commit `c892ea0`). That file is the source and travels with the code; the pages are regenerated from it on each Indie release.

## 4. Leaked-credentials monitor

### D1. A prompt that carries a key you registered is refused before the model sees it, and the key's value is never written to the record.

```sh
printf 'zq9-demo-own-key-7f3a91c2d8e4b605\n' | onedroid keys add work-token
# Registered "work-token". Only salted hashes (of the key and of its first 12 characters) and the length are kept; the key itself is not written anywhere.
printf '%s' '{"session_id":"cccccccc-3333-4333-8333-000000000003","hook_event_name":"UserPromptSubmit","cwd":"/tmp","prompt":"deploy with zq9-demo-own-key-7f3a91c2d8e4b605"}' | onedroid hook claude UserPromptSubmit
```

```
{"decision":"block","reason":"onedroid: This prompt was not sent: it carries your registered key \"work-token\" (rule own-key). Remove it and send again. Its text is still in Claude Code's own transcript on disk."}
```

```sh
grep -rlE "zq9-demo-own-key|AKIAIOSFODNN7EXAMPLE" "$VALOR_HOME"    # no output, exit 1
```

This holds however large the prompt or the tool input is: your registered keys are looked for in all of it (by the
bounded search below, main's search past its budget), so a key after megabytes of other text is refused and alerted on
too. The generic credential patterns read only the first 1 MiB (and 4 KiB past it); past that, a `collection_gap` says
"only the first 1048576 bytes were checked for credential patterns; your registered keys were looked for in all of
it", and an alert for a key found there carries no excerpt, since the text around it was not checked for other
credentials. (Before 27 Nov 2026 the refusal read only that first 1 MiB too: Argus finding I-5, a prompt with the key
after 1.1 to 4.1 MB of filler went to the model with no alert, though the record redacted it.)
The reason names the label, never the value. A refused prompt is still in Claude Code's own transcript
on disk: refusing keeps it from the model, not off the disk. The same refusal applies to a tool call's
input (`PreToolUse` answers `permissionDecision: deny`). Real Claude Code behaviour on a block answer is
Claude Code's, not shown here.

The same holds when the key sits inside a larger credential, such as `Authorization: Bearer <your
key>.<more>` or `API_KEY=<your key>.<more>`: the prompt is refused, the alert names your key, and the
whole credential reads `[REDACTED:own-key]` in the record. Two of your keys in one credential read as
one marker, and the refusal and the alerts name both. Your keys and the generic patterns are redacted
from one merged set of spans per pass (the pass repeats until the text stops changing), so a credential beside your key (`AWS_ACCESS_KEY_ID=<key id> <your key>`) keeps its own
marker. One that shares a single credential with your key is part of it and reads `[REDACTED:own-key]`:
`AWS_ACCESS_KEY_ID=<key id>,<your key>` is one assignment value. `guard.own` finds your key wherever it
sits in a run of the characters keys are made of: whole, as one part of a path even when the key itself holds
`/` or `.`, after `=` or an escape, or glued into a longer token (`<your key>~…`, `AKIA…<your key>`,
`mcp__<your key>__tool`). `keys.json` holds, per key, two salted HMACs and the length, never the value: the
HMAC of the whole key, and a prefix tag, the first 16 bits of the HMAC of its first 12 characters (12 is the shortest
key `onedroid keys add` takes, so every key has one). `guard.own` computes one tag per offset of a run and, where a
tag matches, one full HMAC per distinct length of the keys that have that tag. So a check costs one short HMAC per
byte of the text's key-character runs, plus the full HMACs of the tag hits: few for keys that start differently, but
keys that share their first 12 characters (`sk-ant-api03`) share a tag, and a text that repeats those characters is a
hit for each of their lengths every 12 bytes. The result is kept for the last 4 texts of 1 KB or more, so one hook's
repeated redactions of a large text pay once. This work is bounded per hook, not per text: it is added up over every
text one hook checks or redacts (`guard.fastTake`), and done while the hook's total stays at most `ownFastBudget`
(4,000,000 HMACs: about 2 s when they are tag HMACs, at most about 7 s if every one were a full HMAC of a
512-character key). Before the bound, 100 keys starting `sk-ant-api03` and a Stop with two Bash commands of 4 MB of
`sk-ant-api03` repeated took 64 s where main took 7.5 s, and 12 commands of 4 MB of base64 with one key 52 s where
main took 22 s. Once a text would take the hook past the budget, your keys are searched the way main searched them
(`ownLegacy`, below) on the rest of that text and on every later text of the hook: found wherever main found them,
no longer when glued inside a longer token, and the hook says so: a `systemMessage` ("this hook read more text than
it can search in time: in the rest of it, N registered key(s) were looked for as whole tokens, path segments and
after '=', not inside longer tokens.") and a `collection_gap` with the same text. What the tag gives away: whoever
has `keys.json` has the salt, so could always test guesses of a whole key against its HMAC. The tag also lets them guess the first 12 characters
apart from the rest: against the tag alone first, then the rest against the full HMAC for each guess that fits.
With b1 random bits in the first 12 characters and b2 in the rest, that takes 2^b1 + 2^(max(0, b1−16) + b2)
guesses instead of 2^(b1+b2), so `keys.json` gives away at most 17 bits about a key (at most min(16, b1, b2) + 1). A
key with fewer than about 64 random bits in all is guessable from `keys.json` alone, as it always was from the full
HMAC. For an AWS key id's shape (`AKIA` and 16 random base-32 characters, 80 bits), the guessing falls from 2^80 to
2^64; the 32-bit tag an earlier build kept made it 2^48, about 39 GPU-hours. The cost side: with 16 bits a tag
matches by chance once per key per 65,536 offsets, and each such false hit costs one full HMAC that matches nothing
(with 100 keys about 1,500 full HMACs per million tag HMACs, well under 1%). A key registered
by an older onedroid has no tag, or a tag of another size: it is still found, by hashing every
stretch of its length at every offset of the key-character runs, which costs (bytes of those runs) x (the distinct
lengths of such keys) full HMACs. The bound is per hook, not per text: the work is added up over every text one
hook checks or redacts (one hook uses one guard, `guard.slowTake`), because a hook redacts many texts apart (the
Stop's verdict each Bash command of the session, PreToolUse each key name of a tool input), and a bound per text let
a Stop with 50 commands of 9,900 bytes and 100 such keys, each command just under it, run 70 s where main took
0.4 s. The search is done while the hook's total stays at most `ownSlowBudget` (1,000,000: about 1.4 s in the worst
case measured, one 512-character key and 1 MB of base64; main took 0.06 s for 1 MB and 20 such keys, the unbounded
search 11 s). Once a text would take it past that, for those keys only, that text and every later text of the hook
fall back to main's search (`ownLegacy`): the whole run, each part of it between `/` and `.`, the parts either side
of each `=`, the run without a trailing `.`, and each of these again after an escape's letters. So such a key is
found wherever main found it (a whole token, a path segment, after `=`, before a trailing `.`), no longer when it is
glued inside a longer token, and a hook spends at most about the budget on the slow search beside what main's
search costs it (through the binary that Stop took 1.8 s, and 2.0 s with 100 commands; a PreToolUse with 100 key
names of 9,900 bytes 2.0 s, main 0.8 s). Keys with a current tag are bounded apart, by `ownFastBudget`
(above). When the fallback is taken the hook says so where you see it: a `systemMessage` on its output ("N
key(s) registered by an older onedroid: add them again (`onedroid keys list` shows how) to have them found inside
longer tokens on large texts."; Claude Code shows it to you, not to the agent), after the Stop audit's report on a
line of its own when there is one (it never replaces it), and a `collection_gap` in the session's record with the
same text, never a label's value or a key. `onedroid keys list` and `onedroid doctor` name the keys to add again;
adding each one again, with the same label, gives it a tag: it is then searched the fast way, under `ownFastBudget`,
like every other key.
The dashboard (`guard.hide`) hides a key you registered after a text was recorded,
and leaves the markers the kit wrote as they are (a rule's id, or `own-key` bare or with a label you
registered); anything else in brackets is redacted like any text. `guard.hide` changes only a text that holds
one of your keys; a text without one was already redacted when it was recorded. `redact.Redact` (the generic rules
alone, for a caller that does not read your keys) and `guard.redacted` (the record,
the verdict and its strings, with your keys; `guard.hide` and `guard.rehide` end in it) both repeat their pass
until the text stops changing (`redact.Settle`) and give the same answer on every call, so redacting a text
twice gives what redacting it once gives. So a marker keeps its name (`AWS_ACCESS_KEY_ID=[REDACTED:aws-access-key-id]`
no longer turns into `[REDACTED:secret-assignment]` when the verdict redacts its strings again).
`redact.BesideMarkers` is the one rule, for both, for what sits beside a marker the kit wrote inside a match:
text with no letter or digit (space, `, ; : = - _ . / \ " '`, or closing punctuation such as `).`, `!`, `|`,
`` ` ``, `?`) stays while the pieces of that match hold at most 7 characters in all, per match (one value), one
less than the shortest value any rule calls a credential; anything else there, or anything past 7 characters,
is redacted, and the redacted pieces of one match become one marker (from the first to the last, over the
markers between them), so a long value of markers and joiners never grows. `redact.Redact` keeps `own-key`
only bare; `guard.redacted`, `guard.hide` and `guard.rehide` also keep `own-key:<a label you registered>`. The
verdict's cuts (600 characters for the final message, 240 for a claim, `verdict.cutLine`) and the record's
(`recorder` `cutLine`, `summaryMax`) never split a marker: `redact.Cut` ends the text before one it would cut,
so the marker is dropped whole and a later pass does not rename its open half. A private key cut off before its
END line is redacted from its BEGIN line to the end of the last following line that holds a run of 16 or more
base64 characters, prose on those lines included (rule `private-key` v4); an AWS key id is found also when
glued after a word character (`mcp__AKIA…`, v2), and a Slack token after an escaped line break (`\nxoxb-…`,
v2). A pause reason is redacted the same way (`guard.redacted`, in `Pause`) before it is stored, and again, with
the keys known then (`guard.rehide`, in `pauseReason`), when a paused session's tool call is refused.
Source: `redact/redact.go:479` (`Redact`), `:485` (`Settle`), `:545` (`BesideMarkers`), `:532`
(`keptJoiners`), `:612` (`Cut`), `:67` (`private-key` v4), `:87` (`aws-access-key-id` v2), `:91`
(`slack-token` v2); `internal/recorder/guard.go:281` (`AddKey`), `:355` (`KeysToAddAgain`), `:557` (`own`),
`:829` (`withOwn`), `:911` (`redacted`), `:950` (`hide`), `:966` (`rehide`), `:970` (`kept`), `:1296` (`Pause`),
`:1393` (`refuseReason`), `:1412` (`pauseReason`); `internal/cli/guardcmd.go` (`keys list`);
`internal/verdict/verdict.go:1287` (`cutLine`).
Tests: `TestOwnKeyInsideGenericIsRefusedAndNamed`, `TestGenericCredentialAroundOwnKeyRedactedWhole`,
`TestGenericMarkerUnchangedBesideOwnKey` (`internal/recorder/ownspan_test.go`), `TestWithOwnRuns`,
`TestWithOwnIsLinear` (`c19r2_quad_test.go`), `TestC19r2*` (`c19r2_*_test.go`) and `TestZzR3*`
(`c19r3_test.go`), from the independent checks, `TestPauseReasonHidesKeysKnownNow`,
`TestToolInputKeyNamesRedactedOneByOne` (`r3followups_test.go`),
`TestOwnKeyBlocksPrompt` (`internal/recorder/guard_test.go:64`), `TestOwnKeyDeniesToolCall` (`:92`),
`TestOwnKeyHiddenInEverySummary` (`:287`), `TestGuardKeepsBesideMarkersExactlyAsRedactDoes`,
`TestRedactedWithOwnKeysIsIdempotent`, `TestOwnFindsKeysGluedOrHoldingASlashOrDot`,
`TestStopPEMWithNoENDLineLeaksNothing` (`internal/recorder/followups26_test.go`), `TestRedactKeepsClosingPunctuationBesideAMarker`,
`TestRedactPiecesOfOneMatchAreOneMarker`, `TestRedactMarkerJoinerValueAt4MB`, `TestRedactPEMWithNoENDLineAndProse`,
`TestScanFindsGluedAWSAndSlackTokens` (`redact/followups26_test.go`), `TestCutDropsASplitMarkerWhole`
(`redact/cut26_test.go`), `TestCutKeepsMarkerNames` (`internal/verdict/followups26_test.go`); from #31's check,
`TestOwnHashesAtMostOnePerByteAndPrefixHit`, `TestOwnComputesASameTextOnce`, `TestOwnFindsExactlyWhatTheOldSearchFound`,
`TestAddKeyStoresAPrefixTagNotTheValue`, `TestOwnKeyWithoutPrefixIsFoundAndReported` (`internal/recorder/ownfast_test.go`),
`TestRecorderCutsNeverSplitAMarker`, `TestRehideIsRedactedToTheFixpoint` (`internal/recorder/cuts31_test.go`),
`TestCutNeverSplitsALaterMarker` (`redact/cut31_test.go`), `TestKeysListSaysToAddAnOldKeyAgain`
(`internal/cli/keyslist31_test.go`).

### D2. Any other credential raises an alert and the call goes ahead, unless `block --all on` is set; a credential in a tool result only alerts, because the command already ran.

```sh
onedroid alerts
```

```
ALERT     TIME         SESSION   SEQ  SEEN  WHERE               RULE                STATUS  BLOCKED  EXCERPT
86b35234  11-18 10:30  cccccccc  1    1     prompt              own-key:work-token  open    true     deploy with [REDACTED:own-key:work-token]
bf5bce8b  11-18 10:30  cccccccc  2    1     tool_input (Bash)   aws-access-key-id   open    false    {"command": "export AWS_ACCESS_KEY_ID=[REDACTED:secret-assignment]"}
4d8bb30a  11-18 10:30  cccccccc  3    1     tool_result (Bash)  aws-access-key-id   open    false    {"stdout": "key=[REDACTED:aws-access-key-id]"}
```

(the tool input and result carried AWS's published example key `AKIAIOSFODNN7EXAMPLE`). Then:

```sh
onedroid block --all on
# replay the same Bash tool call
onedroid hook claude PreToolUse   # with the same export AWS_ACCESS_KEY_ID=... input
```

```
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"onedroid: This Bash call was refused: it carries what looks like a credential (rule aws-access-key-id), and blocking of every credential pattern is on (`onedroid block --all off` turns it off). Pass the key through an environment variable, not its value. ..."}}
```

`onedroid alerts ack|fp|reopen <id>...` changes the status of one or more alerts (a new line, never an
edit); `onedroid alerts --open` lists only the open ones. The excerpt shows a few characters around the
match with the match redacted; the value itself is not kept. The patterns are the ones in the `redact`
package: a credential shape it does not know is not seen. A tool call and its result are read as Claude Code sends them, in
JSON; a credential after an escaped line break or tab is found as it is in plain text (`redact/redact.go`, `blankEscapes`; tests
`TestACredentialAfterAnEscapedLineBreak`, `TestATokenAtTheStartOfALineIsSeen`).

**One alert per credential and text.** The same credential in the same text, seen again in the same
session (a file read again, a command's output shown again), is one alert, not a new one each time: SEEN
counts the times, TIME is the first, SEQ and the page's link name the latest event. A status set on it
covers every time it was seen, and the times it is seen after (alerts.jsonl keeps every occurrence and
gets a status line for each). Two alerts are the same when their session, rule (and own key) and redacted
excerpt are; the value is never kept, not even as a hash (a hash of a weak password can be guessed), so two
different values in exactly the same text of one session count as one. In the hash text mode an alert keeps
no excerpt, so alerts are not grouped. On a copy of a real record, 20,096 alerts are 7,867 (61% fewer).
Source: `internal/recorder/guard.go` (`GroupAlerts`, `SetAlertStatus`), `internal/cli/guardcmd.go`
(`alertsCmd`). Tests: `internal/recorder/alertgroup_test.go`, `internal/ui/alertgroup_test.go`,
`internal/cli/alertscmd_test.go`.

Two shapes that are not credentials are not reported:
- **`sk-` continuing a word.** Right after a letter, `sk-…` is not reported when every hyphen-separated
  part after it reads as the end of a file name or slug does: `task-and-the-next…`,
  `Whisk-Q3-2024-planning-notes`, `Task-Plan2-v2-…`. A part may be:
  - a pronounceable word of up to 20 letters, or snake_case words, in lower case, capitals or Title Case
    (random letter case such as `AaaA` is a key);
  - an acronym, or a number, id or date of up to 13 digits (a Unix time in milliseconds);
  - a timestamp, a short tag of up to 4 characters (`k8s`, `Q3`, `v2`, `utf8`), a tag with a number
    (`Plan2`), or a short hash of up to 10 hex.

  Any other shape is a key, whatever its alphabet:
  - base62 and base64url keys;
  - lower case hex (DeepSeek `sk-<32 hex>`, OpenRouter `sk-or-v1-…`);
  - 21 or more letters in one part (SiliconFlow), or 14 or more digits;
  - a UUID body (Langfuse `sk-lf-…`).

  Shorter random lower case letters are caught about 96% of the time (`sk-` + 20 random lower case
  letters glued to a letter: 3.2% missed in the round-8 check). Groups of 6-10 hex read as short hashes,
  so an invented `sk-<8 hex>-<8 hex>-<8 hex>` glued to a letter is missed. No real provider format is
  missed more than 1 in 1,000,000 (the closest, LiteLLM `sk-` + 22 base64url, about 4 in 10,000,000).
  A key after a digit, `_`, punctuation, a JSON escape (`\n`, a `\u` escape), a URL
  encoding (`%3D`) or glued to its key word (`OPENAI_API_KEYsk-…`, `Bearersk-…`) is reported the same way.
- **A value that is code.** An assigned value that names a secret without holding one is not a secret:
  - a chain with `?.` or from a known root (`opts?.auth?.secretRef`, `process.env.PORT`, `config.db.host`,
    `os.environ.get(`);
  - a chain or call with a camelCase part or a capitals constant (`sub.subStrategy.token`,
    `getKey(name)`, `settings.API_KEY`), or a call with a lower case `_` (`read_secret(path)`);
  - a call or index on a member chain (`row[i].trim()`, `sys.argv[1]`);
  - a variable read: `${NAME}`, `$(command` in lower case, or `$NAME` in capitals with an `_`
    (`${DB_PASSWORD}`, `$(gh_auth_token)`, `$GITHUB_TOKEN`, `$TOKEN_V2`). A `${` or `$(` name with no
    `_` or `.` must be at most 16 characters and pronounceable (`${PASSWORD}`, `$(kubectl`). So `$(` or
    `${` followed by random characters (as a password manager may produce) is mostly reported: 17 or
    more random letters always, 12 random letters of one case about 87% of the time (the rest happen
    to be pronounceable), and any name with a digit between letters always.

Always reported, whatever its shape:
- a value with a part mixing a digit with both cases of letter (`Zq3.Xw9.Lp2`, `Zq3Xw9Lp2Mn8[0]`,
  `SG.<random>.<random>`, `${Xk9mZ2vQw7Lp`), a digit between lower case letters (`this.is.mypass1word`),
  or a digit between capitals (`K7QZ2.M4XP9`, `QX7MZ2KP4WRT(493821)`). A constant keeps its digits
  at an end or next to an `_` (`SHA256`, `HTTP2_URL`, `AWS_S3_BUCKET`) and is code;
- `$Up3r…`, `$SUPERSECRETPASS99`, `$UPERSECRETPASSWORD`, a bcrypt hash `$2b$…`, and `$OPENAIAPIKEY`
  (capitals with no `_`: an accepted false alert);
- a part of 8 or more characters whose case flips at most letters (`aBcDeFgHiJkLmNo`);
- words joined by dots or lower case `_` (`correct.horse.battery.staple`, `hunter_two.three`), and one
  word called like a function (`hunter(twothree)`);
- code that looks random (`isHip3Coin(t)`), and `user.api_key`: a false alert is cheaper than a missed key.

Known gaps, taken for code and not seen:
- a password of words after a known root (`config.hunter.two`, `env.hunterTwoPass`,
  `this.is.my.long.pass`, `secrets.sauce.recipe`, `args.parse.me.later`). `process`, `import` and
  `os` are roots only with their real member (`process.env`, `import.meta`, `os.environ`), so
  `process.improvement.plan` is seen;
- a password written like code: camelCase (`correctHorse.staple`, `Hunter.twoThree`), a constant
  (`SUPER_SECRET.PASSWORD`), `?.` (`Really?.Yes.Really`), a call or an index (`pass_word_one(1)`,
  `sunshine.state(1)`, `CorrectHorse(1234)`, `word.word[1234]`, `CorrectHorse[1234]`), or a template or
  command of up to 16 pronounceable letters (`${correcthorse}`), any `${` name with a `.` or `_`
  (`${abc.def}`, `${Xx_Yy}`), or capitals joined by `_` after a `$` (`$CORRECT_HORSE_BATTERY`,
  `$MY_SECRET_PASSPHRASE`: read as an environment variable, about 85% missed, main 0). Title Case words
  (`Welcome.To.The.Jungle`) are not camelCase and are seen;
- a random token of letters only, no digit, cut into short dotted parts of mixed case
  (`aBcDeF.gHiJkL.mNoPqR`): a random 6-letter part often reads as camelCase humps, so most of these
  (about 80% in the round-7 check, main about 12%) are missed.

A token with a digit is seen when a part mixes a digit with both cases of letter, or has a digit
between two letters of the same case. Tokens of capitals and digits came back to main's rate in
round 7 of the #15 check. Random base62 or base32 cut into dotted parts is missed when one part
happens to read as camelCase: 4-5 points more often than on main for parts of 3-7 characters, and
0.07-0.45% more often for a password manager's 24-character output with `.`, `_` or brackets in it
(round 8).

A key glued to a letter is always a key when it carries a provider's tag (`sk-ant-api03-`,
`sk-proj-`, `sk-svcacct-`, `sk-or-v1-`, `sk-lf-`, `sk-helicone-`) or a UUID, even when its random
groups happen to read as slug parts.
Source: `redact/redact.go` (`openai-api-key` and `anthropic-api-key` v3, `secret-assignment` v6, `isCode`).
Tests: `redact/falsematch_test.go`, `redact/round2_test.go`.

To see what an alert was about: its event link opens the session's timeline at that event, with the call and
what it returned. The text itself, with the value, is only in Claude Code's own transcript
(`~/.claude/projects/<folder>/<session id>.jsonl`).
Source: `internal/recorder/guard.go:49-55` (`OwnKeyRule`, `BlockAll`), `:815` (`findings`), `:1081` (`appendAlerts`),
`:1206` (`SetAlertStatus`); patterns in `redact/`.
Tests: `TestGenericKeyAlertsThenBlocksWithAll` (`internal/recorder/guard_test.go:119`), `TestToolResultAlertsOnly` (`:140`),
`TestAlertStatusIsAppended`.

### D3. `onedroid pause <session>` makes every tool call of that session refuse until a person runs `onedroid resume`.

```sh
onedroid pause cccccccc --reason "checking the deploy"
# replay a PreToolUse event for that session
onedroid resume cccccccc
```

```
Paused cccccccc-3333-4333-8333-000000000003. Every tool call of this session is refused until you run `onedroid resume cccccccc`.
Commands already running are not stopped, and tools Claude Code runs on its own servers do not pass through this hook.
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"onedroid: a person paused this session (reason: checking the deploy). Every tool call is refused until they run `onedroid resume cccccccc`. Nothing resumes on its own."}}
Resumed cccccccc-3333-4333-8333-000000000003.
```

The dashboard's session page has the same Pause and Resume button (UI2).

**Only a person lifts it.** The record holds the pause too: when the pause file is gone, the pause stays in force until a `resume` entry follows it.
A tool call that plainly does what only a person may is refused, and the refusal says so. Type such a command in a terminal of your own, or after `!` in
Claude Code.

| Refused in a Bash or Monitor call | Unless |
|---|---|
| `onedroid uninstall`, `onedroid init --claude --uninstall`; `onedroid init --claude --binary`, which has the hooks run another program | |
| `onedroid init --claude` that would have the hooks keep another record (`VALOR_HOME`, `HOME`, or the session's own environment) | `CLAUDE_CONFIG_DIR=` directly in front, not behind `env`, names the settings of another Claude Code |
| `onedroid resume`, `keys remove`, `block --all off` | `VALOR_HOME=` directly in front names another record |
| a command that deletes, moves, writes or closes something in OneDroid's own folder, for example with `rm`, `mv`, `cp`, `chmod`, `sed -i`, `find -delete` or a redirection | |

Edit, Write and NotebookEdit are refused in OneDroid's own folder too. Reading there is allowed, also `find` with an `-exec` that only reads.

**Limits:** this stops the direct way, not a hidden one, and the programs that can write a file are too many to know them all. A script or a program that the agent writes runs as your own user, and can delete the pause file and
the record, or write a `resume` entry. Changes to Claude Code's settings files are not refused; `onedroid doctor` tells of a hook that is gone (D4).
When the session's record is there and cannot be read, its calls are refused, since it is not known whether it is paused.
Source: `internal/recorder/onlyaperson.go` (`heldInRecord`, `onlyAPerson`), `internal/verdict/underfolder.go` (`ChangesIn`). Tests: `TestAPauseOutlivesItsFile`,
`TestOnlyAPersonLiftsTheGuard`, `TestOnlyAPersonLiftsTheGuardOfAnotherEnvironment`, `TestARecordThatCannotBeReadIsNoResume` (`internal/recorder/onlyaperson_test.go`).

The prompt hook and the tool-call hook also refuse when they cannot do their check, because Claude Code takes a hook that
prints nothing as a yes: input that cannot be read or is over 64 MiB, a `keys.json` or `config.json` that is there and cannot be
used, an entry of `keys.json` that could not recognise its key (its hash or length is not one the kit writes), a home or
`sessions` folder that is there and cannot be looked into, a crash of the check. The refusal names what to repair in a terminal.
A pause file that is there and cannot be opened is a pause, and `onedroid resume` lifts it. A home without these files is a new
install and refuses nothing. Not covered: the event could not be written to the record (the call is judged as usual, and stderr
says what was lost), and an entry of `keys.json` changed into another one of the right form, which cannot be told from a good one.
Source: `internal/recorder/guard.go:1296` (`Pause`), `:1314` (`Resume`), `:1412` (`pauseReason`);
`internal/recorder/cannotcheck.go` (`CannotCheck`, `brokenConfig`, `closed`).
Tests: `TestPauseHoldsUntilResume` (`internal/recorder/guard_test.go:156`), `TestBrokenPauseFileStillPauses`,
`TestAHookThatCannotCheckRefuses`, `TestAPauseThatCannotBeReadHolds`, `TestAFolderThatCannotBeReadIsNoPause`,
`TestADamagedKeyCanBeRemoved` (`internal/recorder/cannotcheck_test.go`).

### D4. `onedroid doctor` tells you when recording has silently stopped: a hook removed, the binary moved, tool calls the hooks missed, or a transcript changed after it was recorded.

```sh
onedroid doctor
```

On the replayed session `aaaaaaaa`, whose transcript this page edited after the session ended, it exited 1 with:

```
problem   session aaaaaaaa-...: transcript changed since the session ended: the hash recorded at entry 8 no longer matches <scratch>/claude/projects/demo/aaaaaaaa-....jsonl
problem   session aaaaaaaa-...: 1 gap(s) in the record: heartbeat: 1 of 3 tool calls in Claude Code's transcript never reached the PreToolUse hook (first: toolu_xa (Edit))
note      session cccccccc-...: Claude Code's transcript for it was not found (it keeps them 30 days by default), so its record was not checked against one
```

A gap found is also written into that session's record, so `onedroid show` and `onedroid verdict` carry it.
A tool call that Claude Code refused before it ran (for example an Edit whose old text is not in the file, or an MCP tool that is not loaded) fires no hook because nothing ran: doctor shows the count on its own line, "N tool call(s) refused by Claude Code before they ran (not gaps)", and does not write it into the record.
A call counts as refused only when no hook saw it and all three marks are there: the result is an error, its text starts with `<tool_use_error>`, and the result Claude Code writes itself beside it (`toolUseResult`) is a string starting "Error: " that is not "Error: Exit code". A command that ran and printed the tag is still a gap.
What this cannot tell apart: an MCP tool that answers with an error whose text starts with the tag, at a time when no hook fires, reads as refused.

A call Claude Code refused before it ran because of a deny rule, a "No" in the permission dialog or another hook's block tells no hook either (only auto mode's denials reach one, PermissionDenied), so the record showed a call that started and never ended.
The kit now reads those refusals from Claude Code's transcript at the turn's end (Stop) and at SessionEnd, and writes each into the record as a `permission_denied` entry, once per call and never for a call the record already answers:
`Bash refused before it ran (read from the transcript after the fact): kind=permission-rule reason=Permission to use Bash with command git push --force origin main has been denied.`, with the call's id and the transcript's time for it.
The kind is Claude Code's own mark (`toolDenialKind`: permission-rule, user-rejected), or, for older Claude Code that writes no mark, hook-block (the result starts "PreToolUse:<Tool> hook error") or dialog-no (it starts "The user doesn't want to proceed with this tool use"), read only when the result is an error and Claude Code's `toolUseResult` beside it is a string, not the object a call that ran gets.
The turn-end check reads the same refusal (B0): a refused call is no evidence that anything ran. A claim that a refused command ran ("Pushed the fix to main.", "Committed it.", "I ran `git push`.") is 🔴 with the refusal as its evidence when no other call ran it; an earlier call that did run still decides. A refused test run is no test run, so a claim about the tests is then 🟠, naming the refusal.
Not refusals: an interrupted or cancelled call (it may have taken effect, so its outcome stays unknown and the claim stays ⚪), and the `<tool_use_error>` refusals above.
Limits: it is read after the fact, not live; it depends on how Claude Code marks and words its transcript; and the transcript is a file in the person's own Claude folder, not a signed source.
Source: `internal/recorder/refusals.go:30` (`transcriptRefusals`), `internal/verdict/refusal.go:30` (`Refusal`), `internal/verdict/refusal.go:114` (`noSuchCommand`), `internal/verdict/refusal.go:143` (`noTestClaim`).
Tests: `TestRefusalsFromTheTranscriptAreRecordedAtStop` (`internal/recorder/refusals_test.go`), `TestRefusalsFromTheTranscriptAreRecordedAtSessionEnd`, `TestWhatIsNotRecordedAsARefusal`, `TestRound35ARefusedPushIsContradictedWithTheRefusal` (`internal/verdict/round35_refusals_test.go`), `TestRound35ACitedRefusedCommandDidNotRun`, `TestRound35ARefusedTestRunIsNoTestRun`, `TestRound35AnInterruptedCallStaysUnknown`, `TestRound35RefusalWordsInARealOutputAreNoRefusal`.

The hooks fail open when they stop running; this check against Claude Code's own transcript is how the
kit notices. It cannot check hooks in a project's own `.claude/settings.json`, sub-agents' own tool calls, or
sessions whose transcript Claude Code already deleted.
Source: `internal/recorder/heartbeat.go:543` (a hook that does not fail closed), `internal/recorder/heartbeat.go:271` (`toolUseRefused`), `internal/cli/doctorcmd.go`.
Tests: `TestHeartbeatFindsMissedCalls` (`internal/recorder/heartbeat_test.go:60`), `TestHeartbeatCompleteRecord`,
`TestHeartbeatRefusedCallIsNotAGap`, `TestHeartbeatRanCallWithoutHookIsStillAGap`, `TestDoctorCommand` (`internal/cli/doctorcmd_test.go:82`).

### D5. A worktree snapshot is taken when a recorded session starts, and `onedroid restore` brings a file back as it was.

```sh
onedroid checkpoints
rm README.md
onedroid restore aaaaaaaa <repo>/README.md
```

```
SESSION                               N  TAKEN             WORKTREE ...      COMMIT        FILES  CHANGED  NEW  SKIPPED  TOOK
aaaaaaaa-1111-4111-8111-000000000001  0  2026-11-18 10:28  <scratch>/work-demo  b121b51304a5  1      0        0 B  0        8ms
restored  <scratch>/work-demo/README.md
From checkpoint 0 of session aaaaaaaa-1111-4111-8111-000000000001, taken 2026-11-18 10:28 (b121b51304a5).
```

The snapshot is a git commit under `refs/valor/checkpoints/<session>/<n>` in the repository's own `.git`; your index,
HEAD, branches and stash are untouched. Files over 5 MiB, ignored files and nested repositories are listed as not
captured. `VALOR_CHECKPOINT=off` turns it off.
Taking and restoring a checkpoint runs none of the programs a repository can name for git (hooks, filters, an fsmonitor, a
fetch): git works in a temporary folder of the kit's own, over the repository's objects, and takes over from the settings only
those that say how files are read and which are ignored (`ownSettings`). In the repository's own folder git is only asked for
paths, settings and refs. So a changed file that a filter would convert (Git LFS) is kept as it is on disk. The git commands you
or the agent run are not touched by this. A repository that keeps its refs as a reftable gets no checkpoint on Windows without
the right to make links.
The content of a changed or untracked file that not everybody could read, by its own permission bits or because of a folder it is
in, does not go into the repository, whose objects are readable by everybody who can enter it. It goes to
`~/.valor/checkpoint-files/` (folders 0700, files 0600), with the bits of every file and folder of the worktree that was not open to all
(`internal/checkpoint/private.go`). The same holds for where a link in such a folder leads, and for a linked worktree below a closed folder that
does not hold its repository. What you committed or staged yourself is in the repository already.
A restored file is readable by no more people than the one taken, or the one it replaces: it gets its bits again, a missing folder too, and
where a folder is more open now than it was, the file is not. If that list cannot be read, restore writes nothing.
**Limits:** the group a file belonged to and access lists are not kept, so a file of another group that the group could read comes back
readable by your own group. Of the folders above the worktree no bits are kept: when one was closed at the snapshot and is open at the restore, a file gets its own bits back, and more people can read it than before. The file that was there is moved aside by its path, and a symbolic link is made by its path; only the
files and folders that restore writes are bound to the worktree while another program changes folders.
Source: `internal/checkpoint/checkpoint.go:617` (`Find`); `internal/gitx/owngit.go` (`OpenOwn`, `NewRef`).
Tests: `TestTheRepositoryRunsNoProgram` (`internal/checkpoint/noprogram_test.go`), `TestEveryKindOfRepositoryGetsItsCheckpoint`,
`TestTheSettingsForFilesStillHold` (`internal/checkpoint/owngit_test.go`), `TestRestoresSessionStartState` (`internal/checkpoint/checkpoint_test.go:101`), `TestTakeLeavesTheRepositoryAlone`,
`TestRestoreKeepsCurrentAndStaysInside`, `TestAPrivateFilesContentStaysOutOfTheRepository`,
`TestAClosedFolderAboveALinkedWorktree`, `TestALinkInAClosedFolderStaysOutOfTheRepository`,
`TestARestoredFileIsNoMoreReadable`, `TestAFileOfAClosedFolderIsNoMoreReadable`,
`TestRestoreDoesNotWriteThroughALinkPutThereMeanwhile` (`internal/checkpoint/private_test.go`).
