---
title: OneDroid Evidence walkthrough — audit a public page, get signed records, check one yourself
nav: Walkthrough
description: Step by step, from no account to a checked web page with public, signed records that anyone can verify on their own computer. Every command and what it prints. About 45 minutes, most of it waiting.
section: OneDroid Evidence (claim witness)
order: 44.2
---

OneDroid Evidence answers one question about a sentence on a web page: **is it backed by published
evidence?** You name a page. `onedroid audit` lists the claims the page makes, looks for published evidence
for the most important ones, and sends each to the claim witness. The witness gives back a **signed record**
per check, with its own page at `https://onedroid.ai/evidence/r/<record id>`, that anyone can verify on
their own computer.

This walkthrough has five steps. Each gives the exact commands and what you should see. Steps 1 and 5 need
no account and cost nothing.

| Step | What you see | Time |
| --- | --- | --- |
| 1. Read a public record | A signed answer about a claim on a real page, with its evidence, seal and limits | 3 min |
| 2. Prepare | An account with 1,000 free credits, a key, and the `onedroid` command | 15 min |
| 3. Audit a page | The page's claims listed and ranked, each one graded, the cost printed before anything is sent | 5–30 min, mostly waiting |
| 4. Read the report and the records | Each claim `EVIDENCED`, `CONTRADICTED` or `NO EVIDENCE PUBLISHED`, with the witness's answer and a link | 5 min |
| 5. Check a record yourself, on your own computer | `RESULT: PASS`: the signature, the seal and the anchor on a public chain | 3 min |

> **Live demo?** Run step 3 once before the audience arrives, and show its report in step 4. Then start a
> second run on stage, so people see it list and grade claims while you talk. For `EVIDENCED` verdicts and
> judged records, pick a page that links its own evidence (a pricing page with a price list, a page citing a
> filing); a privacy policy mostly comes back `NO EVIDENCE PUBLISHED`.

## 1. Read a public record (no account)

Every public record is listed at https://onedroid.ai/evidence/records, and can be searched at
https://onedroid.ai/evidence/search. Open any record, for example:

https://onedroid.ai/evidence/r/f75b8a2258bc4af10ad5b5115a8532c454be1a2ef8e3a8719bd107356a7c3967

The page shows:

- the **claim** and the **method** that checked it (here `quote.in-source`: is this passage in the page?);
- the **outcome**: `SUPPORTED`, `NOT_SUPPORTED` or `CANNOT_WITNESS` (the witness could not decide, which is
  not a finding that the claim is false);
- the **seal**: the record's fingerprint is in a batch anchored on Base, a public chain, about once an hour;
- **"What this does not prove"**: the record says what the evidence shows, not that the claim is true.

Agents read the same record as markdown or JSON: add `.md` or `.json` to the address.

## 2. Prepare

You need:

- [Claude Code](https://docs.claude.com/en/docs/claude-code/setup), installed and signed in (`claude` in your
  terminal). The audit runs its graders as a Claude Code session on your own subscription or key.
- Python 3.12 or newer (`python3 --version`) and `git`.
- Linux or macOS. On Windows, use a WSL Ubuntu shell.

### 2.1 Make an account and a key

1. Open https://evidence.onedroid.ai/account and sign up. A new account starts with **1,000 credits**, given
   once. (1 credit is US$0.001.)
2. Open **API keys** (https://evidence.onedroid.ai/account/api-keys) and create a key. Name it, for example,
   `laptop audit`. You can give it a spend limit per day, week or month: a check that would go over it is
   refused and nothing is charged.
3. The key is shown **once**. It starts with `odk_`. Copy it into your password manager.

More detail, with every field: [Set up](/claim-witness-setup).

### 2.2 Install the `onedroid` command

`onedroid audit` ships in OneDroid Indie. Pick one:

```bash
brew install --cask OneDro1d/tap/onedroid          # macOS
```

```bash
go install github.com/OneDro1d/onedroid-indie/cmd/onedroid@latest   # Go 1.24 or newer
export PATH="$(go env GOPATH)/bin:$PATH"
```

Then check:

```bash
onedroid version
```

It prints one line starting `onedroid 0.6.` and the number of the release.

### 2.3 Give the command your key, without showing it

In the terminal you will run the audit in, type the key hidden. Nothing is printed or written to disk:

```bash
read -rs ONEDROID_WITNESS_KEY
export ONEDROID_WITNESS_KEY
```

Paste the key and press Enter. The variable lasts as long as this terminal. (To store it instead, for every
terminal: `printf '%s\n' "$ONEDROID_WITNESS_KEY" | onedroid claims remote key`. A key in the variable wins
over a stored one.)

> Never paste the key into a prompt, a file you commit, or a screen you share.

## 3. Audit a page

Make a working folder. The run writes its files under it, in `argus-claims-runs/<run id>`.

```bash
mkdir -p ~/evidence-demo
cd ~/evidence-demo
```

### 3.1 Optional: ask your own questions

Write the questions a reader of the page would ask, one per line, at most 20. A claim that answers one of them
is checked first. A question that ends with words from the page in brackets and quotes, such as
`How long do you keep it ("we keep it for 30 days")?`, **pins** those exact words: they must be on the page,
and that sentence is always checked first.

```bash
cat > questions.txt <<'EOF'
Who can see the data you collect?
How long do you keep it?
EOF
```

### 3.2 Run it

```bash
onedroid audit https://onedroid.ai/privacy --questions questions.txt --max 5 --max-credits 150 --public --run demo-privacy --print
```

What each flag does:

| Flag | Meaning |
| --- | --- |
| `--questions questions.txt` | Your questions (3.1). Leave it out to rank claims by importance alone. |
| `--max 5` | Check at most the 5 most important claims. The default is 25. |
| `--max-credits 150` | A ceiling: if the estimate is over it, **nothing is sent**. The default is 330. |
| `--public` | Make the records public, with a page anyone can open. Leave it out and the records are private, with a share link. |
| `--run demo-privacy` | Name the run. The folder is `argus-claims-runs/demo-privacy`. |
| `--print` | Run the Claude Code session without its full-screen view, printing as it goes. |

It asks two things in the terminal before anything is sent:

1. **Consent**, once: the page's text and its claims go to the claim witness at
   https://evidence.onedroid.ai/mcp, and on to AI models. Answer `y`.
2. With `--public`, this sentence, every time: "I confirm the claim and evidence use only public information,
   or information I am legally allowed to publish." Answer `y` only if that is true.

With this command it printed (v0.6.27, 11 December 2026):

```
The least this check can cost, before it starts: 5 claim(s) x (1 quote check + 12 judged claim at the least (price list)) = 65 credits, plus 1 page observation x 5 credits each (price list) for match.text = 5 credits when the witness observes the page fresh (a reused observation costs 0). Total: at least 65 credits, 70 if the page is observed fresh; a judged claim costs more when its models' reported cost passes the minimum.
```

Then it works, for 5 to 30 minutes (5 claims of `onedroid.ai/privacy` took 4). In order:

1. **Fetch** the page and read it as its visible text.
2. **List** every claim in it, and **rank** them by how much a reader would act on each, before any evidence is
   looked at. Opinions, goals and forecasts are listed as "not a fact" and never checked.
3. **Split** a claim that holds several facts into one checkable statement per fact.
4. **Grade** each: a prove grader looks for published evidence, a disprove grader for evidence against it. Each
   gets `EVIDENCED`, `CONTRADICTED` or `NO EVIDENCE PUBLISHED`.
5. **Witness**: each graded claim goes to the claim witness. A quote check (1 credit) confirms the claim's words
   are on the page. A claim with evidence is also judged by AI models against that evidence (12 credits or
   more). The page itself gets one `match.text` record (5 credits for a fresh observation).
6. **Report**: `audit-report.md` and `audit-report.html` in the run folder.

### If it stops before sending

When the exact estimate is over your ceiling, it says so, sends nothing and writes no report (exit 4). The
command above, run with `--max-credits 1` on 11 December 2026, took 4 minutes: it listed 44 claims, selected 5,
graded all 5 `NO EVIDENCE PUBLISHED`, and stopped at:

```
onedroid audit witness: the estimate, 10 credits (5 for the claims + at most 5 for page observations), is over the ceiling, 1. Nothing was sent. Raise it with --max-credits when you start the check, or edit max_credits in demo-privacy.onedroid.json
```

A claim with no published evidence gets only a quote check (1 credit), never a judged one, so that run would
have cost 10 credits, not 70. Starting with `--max-credits 1` on purpose is a safe way to see what a run would
cost: it lists and grades the claims, sends nothing, and you decide after the dry run below.

Look at what it would send, at no cost:

```bash
onedroid audit witness argus-claims-runs/demo-privacy --dry-run
```

It prints the estimate and one line per call it would send, then `dry run: Nothing was sent, and nothing in the
run folder was written.` If you accept the figure, raise `"max_credits"` in `argus-claims-runs/demo-privacy.onedroid.json`
and send:

```bash
onedroid audit witness argus-claims-runs/demo-privacy
onedroid audit report argus-claims-runs/demo-privacy
```

If the run stopped for another reason, `onedroid audit resume demo-privacy --print` goes on from where it
stopped.

> The ceiling is checked against the **estimate**. A judged check costs what its models actually cost, at
> least 12 credits; on a very long page that can be more than the estimate. Start with an ordinary page.

## 4. Read the report and the records

```bash
onedroid audit report argus-claims-runs/demo-privacy
```

It prints where the report is:

```
report: /home/you/evidence-demo/argus-claims-runs/demo-privacy/audit-report.md and /home/you/evidence-demo/argus-claims-runs/demo-privacy/audit-report.html
```

Open `audit-report.html` in a browser. It has:

- **Your questions**: each question with the claims that answer it and their verdicts. A question no claim
  answers says "not shown on these pages".
- **Pages**: the page's own `match.text` record: the witness's copy matches the text that was graded.
- **Totals**: claims listed and selected, the verdicts, and **credits spent**, item by item.
- **Claims**: each claim with its verdict, the evidence the graders cite, and the witness's answer with a link to
  its record.

What each verdict means for the publisher:

| Verdict | Meaning | What the publisher can do |
| --- | --- | --- |
| `EVIDENCED` | Published evidence backs it, and the witness checked it | Link the record next to the claim |
| `CONTRADICTED` | Published evidence says otherwise | Reword the claim, or fix what it describes |
| `NO EVIDENCE PUBLISHED` | Nothing a reader can open backs it. Not a finding that it is false | Publish the evidence (a policy, a price table, a test report) |

Open any record link in the report. With `--public`, it opens for anyone, signed in or not. Search finds it by
the words of its claim: `https://onedroid.ai/evidence/search?q=<words>`.

## 5. Check a record yourself, on your own computer (no account)

Anyone can check a record on their own computer, with open code. Take the record id from its address (the 64
characters after `/r/`). Download the record's bundle and the verifier (this needs a network connection):

```bash
cd ~/evidence-demo
curl -fsSLo bundle.tar https://evidence.onedroid.ai/api/witness/records/<record id>/bundle
mkdir bundle
tar -xf bundle.tar -C bundle
git clone https://github.com/OneDro1d/onedroid-witness
git -C onedroid-witness checkout 86559bbc7c04a2c0d1cb7352d60d5e7f112d8955
```

Then check it. This step reads only the files you downloaded, and needs no network:

```bash
python3 onedroid-witness/claim_witness/verify.py --bundle bundle \
  --trust onedroid-witness/trust/witness-onedroid-key-list-seq4.json
```

On the record from step 1 (run on 23 December 2026) it printed, among others:

```
PASS signature: by witness:onedroid:20261204-1
PASS record-id: f75b8a2258bc4af10ad5b5115a8532c454be1a2ef8e3a8719bd107356a7c3967
PASS seal: leaf 15 of batch 4c6e6c7cae341d84... (size 32) gives its root; header signed by witness:onedroid:20261204-1; notary over matches; anchored on base, lab-qbft at 2026-12-11T11:16:28Z
SKIP seal-chain: the anchor transaction itself was not read: give --rpc CHAIN=URL ...
PASS key-validity: witness:onedroid:20261204-1 valid at 2026-12-11T10:56:24Z, anchored at 2026-12-11T11:16:28Z before any revocation
SKIP method-rerun: evidence bytes not given for 21b6c1a4c09c
RESULT: PASS
```

To also read the anchor transaction on Base, the public chain, add a public Base node's address. This reads the
chain, so it needs a network connection:

```bash
python3 onedroid-witness/claim_witness/verify.py --bundle bundle \
  --trust onedroid-witness/trust/witness-onedroid-key-list-seq4.json \
  --rpc base=https://mainnet.base.org
```

The seal-chain line then reads:

```
PASS seal-chain: base tx 0xb36532ca75ff34355a628ca0c330eee97d87589a530915baa0e4f15a6e3e81c5 in block 68987063, ...
```

- `PASS signature` and `PASS record-id`: the record is exactly what the witness signed.
- `--trust` pins the witness's key list to the copy published on GitHub. Without it, the verifier uses the list
  inside the bundle, which a forged bundle could replace with its own, so a pass then ends with
  `RESULT: PASS (key list not pinned)`. After the witness changes its key, newer records need the newer list from
  the [`trust` folder](https://github.com/OneDro1d/onedroid-witness/tree/main/trust).
- `PASS seal`: its fingerprint is in a batch the witness signed and anchored. With `--rpc`, `PASS seal-chain`
  shows that batch's hash on Base, so the record's time can be read from the public chain.
- `SKIP method-rerun`: you did not give the evidence files, so the method was not run again. Give them with
  `--evidence <file>` to re-run it.
- A record less than about an hour old shows `SKIP seal: pending`: its batch is not anchored yet.

## What it does not prove

- `SUPPORTED` says the evidence the witness was given shows the claim, not that the claim is true or that the
  evidence is genuine.
- `NO EVIDENCE PUBLISHED` and "not shown on these pages" are not findings that the claim is false, or that the
  publisher does not do something.
- Only the page's visible text is read: the `<head>`, scripts, styles and comments are not.

## If something goes wrong

| Symptom | Fix |
| --- | --- |
| `onedroid: command not found` | `export PATH="$(go env GOPATH)/bin:$PATH"` after `go install`. |
| It says `python3` or `claude` is missing, or python is too old | Install Python 3.12+ or Claude Code, then run the same command again. |
| It stops at the witness step for want of a key | Step 2.3 in this terminal, then `onedroid audit witness argus-claims-runs/<run>`. |
| `402 insufficient_credits` or `402 key_spend_limit` | Your credits, or the key's own limit, cannot cover the check. Nothing was charged. |
| `422 personal-data` on a public check | The claim holds personal data: run without `--public`. |
| The estimate is over the ceiling | See [If it stops before sending](#if-it-stops-before-sending). |
| `... is not a run folder` | Give the path `argus-claims-runs/<run id>`, from the folder you started in. |
| `no witness.jsonl (run onedroid audit witness first)` | The run stopped before the witness step: see [If it stops before sending](#if-it-stops-before-sending). |
| `no consent is on record and this is not a terminal, so nothing was sent` | The first run must be typed in a terminal, to answer the consent question. Not from a script or with its input redirected. |

## See also

- [What the claim witness is](/claim-witness): the three answers, every method, signing, sealing, prices.
- [What you can do](/claim-witness-use-cases): the same tools by role, including checking a single claim from
  any MCP agent.
- [Indie claims](/indie-claims#b10-onedroid-audit-urlfile-urlfile-lists-the-claims-the-pages-and-files-you-name-make-checks-the-most-important-ones-for-published-evidence-and-has-the-claim-witness-check-each-it-says-what-it-can-cost-before-anything-is-sent-and-the-records-are-private-unless-you-choose-otherwise):
  `onedroid audit` in full: several sources, resuming, regrading.
