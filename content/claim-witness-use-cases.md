---
title: What you can do with the claim witness
nav: What you can do
description: Problem and solution case studies by role, each with the exact steps to get a signed, checkable answer to "is this claim backed by its evidence?".
section: Claim witness
order: 44.1
---

The claim witness checks one claim against the evidence you send. It gives back a signed record that says
`SUPPORTED`, `NOT_SUPPORTED` or `CANNOT_WITNESS`. Anyone can check that record later, on their own computer,
without an account and without trusting OneDroid. Pick the case closest to yours and follow its steps.

- [I'm a software developer and I want my coding agent's "the tests pass" checked before I believe it](#software-developer-check-your-agents-test-claims-before-you-believe-them)
- [I'm a knowledge worker and I want to check the report my AI agent prepared, quickly](#knowledge-worker-check-an-ai-report-against-its-sources)
- [I'm a product owner and I want a signed record of what our agents claimed and what the evidence showed](#product-owner-a-signed-record-of-what-each-agent-claimed)
- [I'm a content manager and I want agents to be able to check what our website says](#content-manager-make-your-sites-claims-checkable-by-agents)
- [I was given a record and I want to check it myself, without trusting OneDroid](#anyone-check-a-record-yourself-offline)

Every case except the last needs an account, credits and an API key. [Set up](/claim-witness-setup) takes
about 10 minutes, and a new account starts with 1,000 credits. Reading and checking public records needs none
of these. Every check is paid from your credits; the live prices are at
https://evidence.onedroid.ai/api/witness/price, readable with no key.

## Software developer: check your agent's test claims before you believe them

**The problem.** "Claude Code tells me it is done and the tests pass. Sometimes they don't. Sometimes it says
things about the code that it never checked."

**What the claim witness does about it.** It reads the test log your agent ran and decides, with no AI model,
whether the log shows at least one test and no failures. A failing log gets `NOT_SUPPORTED` and the names of the
failing tests. Other claims, such as "this function now handles empty input", can go to language models that must
quote the evidence. With OneDroid Indie this happens at the end of every turn, and a claim the witness does not
support goes back to the agent to fix.

**How to do it (with Indie, at every turn end).** This is marked experimental in Indie.

1. Install Indie, for example `go install github.com/OneDro1d/onedroid-indie/cmd/onedroid@latest`.
   See [Indie](/indie) for Homebrew and release archives.
2. Turn on claims for your Claude Code: `onedroid init --claude --claims-ask`. From then on the agent hands over
   its claims at the end of each turn that changed something.
3. Make a claim witness API key ([Set up](/claim-witness-setup), steps 1 to 3). It starts with `odk_`.
4. Store the key in Indie: `printf '%s\n' odk_... | onedroid claims remote key`. Indie never prints or logs it.
5. Turn the check on: `onedroid claims remote fix --yes` (or `show` to see the answers without sending
   anything back to the agent).
6. Have your tests write machine-readable output: `go test -json`, `jest --json`, JUnit XML
   (`pytest --junitxml`) or the `pytest -rA` summary. A claim with `expect: "pass"` that points at such
   output goes to `tests.pass`.
7. Work as usual. At the turn end each claim gets a witness line next to Indie's own mark, for example:

   ```
   🟢 C-002 the parse tests pass
        witness: NOT SUPPORTED (tests-failed, tests.pass, failing: example.com/parse.TestQuotes, ...)
   ```

   In `fix` mode the agent gets that claim back, with the failing test names, and must fix the code or the claim.
8. To stop: `onedroid claims remote off`.

**How to do it (any MCP agent, one claim at a time).** Connect the agent ([Set up](/claim-witness-setup#4-connect-your-agent)),
then ask it in words:

> Use the onedroid-claims tool `claim_check` with method `tests.pass`. Evidence: the test log, slot `log`.
> Tell me the outcome, the finding and the record id.

Add `"params": {"expect_commit": "<git sha>"}` to also require the log to name that commit.

**How you know it worked.**

| Log ends with | Answer |
| --- | --- |
| `===== 5 passed in 0.31s =====` | `SUPPORTED`, `tests-passed` |
| `===== 1 failed, 4 passed in 0.40s =====` | `NOT_SUPPORTED`, `tests-failed` |
| `Tests: 5 passed, 5 total` (npm/vitest text) | `CANNOT_WITNESS`, `unreadable`: not a format this method reads |

**What it costs.** A `tests.pass` check is a check with no model: `check` in the
[price list](https://evidence.onedroid.ai/api/witness/price), 1 credit. A judged claim (`judge.supports`)
costs at least 10 plus a run fee of 2, so 12 credits or more. A public record also pays for its seal (below).

**Limits.**
- The witness reads the bytes it is sent. It cannot tell whether the log is genuine: a log the agent made up is
  read like a real one. The record says so in its `limits` field ("The log's origin was not verified.").
- Plain `go test` or npm text is not read by `tests.pass`. Indie then sends the claim to the models instead
  (12 credits or more), and `CANNOT_WITNESS` is possible.
- `CANNOT_WITNESS` means the witness could not decide. It is not a finding that the claim is false.

## Knowledge worker: check an AI report against its sources

**The problem.** "My AI agent wrote a report with quotes, figures and conclusions. I want to know quickly which
sentences its sources really back, without re-reading everything."

**What the claim witness does about it.** Each sentence of the report becomes one check against the source it
cites. Quotes are matched word for word, with no model. Figures are recomputed from the table. Other sentences
are read by language models, which must quote the source, and the witness checks each quote. You get one
signed answer per sentence.

**How to do it.**

1. Set up an account, a key and your agent ([Set up](/claim-witness-setup)).
2. Save each source the report relies on as a file (text, a table, a document). The witness checks only
   what you send.
3. For a quoted sentence, ask your agent:

   > Use `claim_check` with method `quote.in-source`, param `quote` set to the exact quoted words, and the
   > source file in slot `source`.

   Quote word for word. The match keeps letter case.
4. For a figure ("revenue grew 12%"), use `compute.figure` with the table in slot `table` and the params
   `operation` (`sum`, `difference`, `ratio`, `percentage`, `average` or `count`), `stated` (the figure as
   written) and `columns`, and optionally `rows`. Ask `claim_methods` for every parameter.
5. For a sentence that sums up or paraphrases, use `judge.supports`:

   ```json
   {"method": "judge.supports",
    "statement": "<the sentence from the report>",
    "evidence": [{"slot": "evidence", "kind": "object", "media_type": "text/plain", "name": "source.txt", "content_b64": "…"}],
    "options": {"allow_provider": true, "models": {"count": 1}}}
   ```

   `allow_provider: true` says you agree that the evidence goes, through OpenRouter, to the AI models the
   witness has selected. Without it the check is refused and nothing is charged.
6. One sentence is one check: there is no batch call. Give each check an `idempotency_key`, so a retry
   returns the same record and is charged once.
7. Keep the records you want to show others: `claim_keep` with `record_id`, `envelope` and `disclosure`
   from each answer (see [Daily use](/claim-witness-daily-use#keep-share-delete)).

**How you know it worked.** Each sentence has an outcome and a finding: `quote-found` or `quote-absent`,
`computed-matches` or `computed-differs`, `judged-supports`, `judged-contradicted`, `judged-partly-supported`
(only part of the sentence is backed) or `judged-silent` (the source does not say).

**What it costs.** `quote.in-source` and `compute.figure` over a file: 1 credit each. `judge.supports`: at
least 12 credits per sentence. The models' current list and prices are at
https://evidence.onedroid.ai/api/witness/price, with no key needed.

**Limits.**
- `SUPPORTED` means the source you sent backs the sentence. It does not mean the source is right.
- The models often answer `judged-silent` (`CANNOT_WITNESS`) on prose. Quote checks and figure checks carry
  more weight. Send the passage that settles the sentence, not the whole document.
- Evidence that looks like instructions to a model is not sent to one: `CANNOT_WITNESS`,
  `possible-injection`, and only the run fee (2 credits) is charged.
- `compute.figure` recomputes from the cells you name. It does not check that the table is right, or that
  these are the cells the sentence means.

## Product owner: a signed record of what each agent claimed

**The problem.** "Our AI workflows act on their own. When something goes wrong I need to show what the agent
claimed, what the evidence showed, and which agent said it, in a form nobody can quietly edit later."

**What the claim witness does about it.** Every check returns a record signed by the witness. Within about an
hour the fingerprint of a public record is sealed on Base, a public chain, so its time can be proven. With an
agent key, the record also names the agent that sent the claim, not only the account. Every later action (keep,
share, delete) gets its own signed receipt.

**How to do it.**

1. Make the account and one API key per workflow ([Set up](/claim-witness-setup)). Give each key a
   **Spend limit in credits** per day, week or month. A check over the limit is refused (`402 key_spend_limit`)
   and nothing is charged.
2. Optional, to name the agent: make an Ed25519 key on the agent's machine (`onedroid claims remote agent-key init`
   with Indie, or `ssh-keygen -t ed25519 -N "" -f ~/.config/onedroid/agent_ed25519`). Paste the `.pub` line at
   https://evidence.onedroid.ai/account/agent-keys. The private key never leaves the agent's machine. See
   [Agent keys](/claim-witness-agent-keys).
3. Have the agent send each claim it makes to `claim_check`, with its evidence, signed with its agent key, and with
   an `idempotency_key`.
4. Keep the records you need: `claim_keep`. Without it the witness keeps only the fingerprint and the seal after
   24 hours, and your agent holds the record.
5. Share a private record with a reviewer: `claim_share_create` with `record_id` and `days`. The link and token
   are shown once. `claim_share_revoke` ends it.
6. List your kept private records with `claim_records`. Read a record's receipts with `claim_record`, part `actions`.

**How you know it worked.** The record page `https://onedroid.ai/evidence/r/<record_id>` shows the outcome, the
seal and the list of actions. The offline verifier ([below](#anyone-check-a-record-yourself-offline)) prints
`PASS agent-signature: ak_…` for a signed record and a `PASS action-signature` line for each receipt.

**What it costs.** The check's own price (1 credit with no model, 12 or more with models). A public record also
pays for its seal on Base: 3 times its share of the chain fee, at least 1 credit, so 1 credit in practice. A private
record pays no seal. Agent keys and receipts cost nothing extra.

**Limits.**
- The record proves what was sent and what the method found, at that time. It cannot prove that the evidence is
  genuine.
- Until the seal is anchored, the verifier shows `SKIP seal: pending` and the record's time is not yet proven.
- A revoked agent key stops new signatures at once. Records it signed before stay valid.
- Private is the default. A private record shows others only fingerprints until you share or publish it.

## Content manager: make your site's claims checkable by agents

**The problem.** "AI agents read our website and repeat what it says. I want them to find our claims, see the
evidence, and be able to check it, instead of taking our word or ignoring us."

**What the claim witness does about it.** Two things exist today. `onedroid audit` reads a page, lists the claims
it makes, finds which ones your own published pages back, and has the witness check each. Its report shows the
claims with no published evidence, which you then fix. Second, a public witness record has a page that agents can
read as HTML, markdown or JSON, and check offline. You can link it next to the claim.

**How to do it.**

1. Install Indie (`go install github.com/OneDro1d/onedroid-indie/cmd/onedroid@latest`). `onedroid audit` also
   needs `claude` (Claude Code, signed in) and `python3` 3.12 or newer on your PATH. Native Windows is not supported.
2. Store a claim witness key: `printf '%s\n' odk_... | onedroid claims remote key`.
3. Audit one page: `onedroid audit https://www.example.com/pricing`. In a terminal it asks for your consent once
   and prints the least the run can cost before anything is sent. `--max-credits N` sets a ceiling (default 325).
   `--questions FILE` (one question per line, at most 20) puts first the claims that answer your readers' questions.
4. Read `audit-report.md` or `audit-report.html` in the run folder. Each claim is `EVIDENCED`, `CONTRADICTED` or
   `NO EVIDENCE PUBLISHED`, with the witness's answers beside it.
5. Fix the page: publish the evidence a claim needs (a policy, a price table, a test report), reword a claim that is
   contradicted, and run the audit again. A rerun sends nothing already answered.
6. To make the records public, run the audit with `--public`. It asks you to confirm "I confirm the claim and
   evidence use only public information, or information I am legally allowed to publish." every time.
7. Link each public record next to its claim: `https://onedroid.ai/evidence/r/<record_id>`. Agents can add `.md`
   or `.json` to that address, or call `claim_record` on https://evidence.onedroid.ai/mcp with no key.
   https://onedroid.ai/evidence/agents explains the address patterns to agents.

**How you know it worked.** The record page answers with the outcome, the method, the seal and "What this does not
prove". `https://onedroid.ai/evidence/search?q=<words>` finds it by the words of its claim.

**What it costs.** Each claim is at least one quote check (1 credit) and, for an evidenced or contradicted claim,
one judged check (12 credits or more). A fresh page observation is 5 credits; a check that reuses one pays nothing
for it. A public record also pays its seal, 1 credit in practice. The audit prints its estimate first, and nothing
is sent when the estimate is over `--max-credits`.

**Limits.**
- A witness `SUPPORTED` says that your evidence shows the claim, not that the claim is true.
- Pages behind a sign-in are not read. Neither are pages in other languages or outside the run's source list.
- Opinions, goals and forecasts are listed with their reason but never checked.
- A public check may not hold personal data (`422 personal-data`) or an image or PDF (`422 media-not-allowed`).
- On prose the judge often answers `judged-silent`. The quote and page checks carry the weight.

## Anyone: check a record yourself, offline

**The problem.** "Someone sent me a witness record, or an agent cited one. I don't want to take their word, or
OneDroid's, that it says what they say."

**What the claim witness does about it.** Each public record comes as a bundle: the signed record, its seal, the
witness's key list and the code of the method. A short Python program checks it on your computer. Reading
public records is free and needs no login.

**How to do it.**

1. Find the record: its page is `https://onedroid.ai/evidence/r/<record_id>`. All public records are listed at
   https://onedroid.ai/evidence/records and can be searched at https://onedroid.ai/evidence/search.
2. Download its bundle:
   `curl -o bundle.tar https://evidence.onedroid.ai/api/witness/records/<record_id>/bundle`
3. Get the verifier and run it:

   ```bash
   git clone https://github.com/OneDro1d/onedroid-witness
   mkdir bundle
   tar -xf bundle.tar -C bundle
   python3 onedroid-witness/claim_witness/verify.py --bundle bundle
   ```

4. To also read the anchor on the public chain, add the chain's RPC: `--rpc base=https://mainnet.base.org` for
   records sealed on Base (from 5 December 2026), `--rpc base-sepolia=https://sepolia.base.org` for older records
   sealed on Base Sepolia. You can give both.
5. For a private record that was shared with you, also give the disclosure and the evidence files:
   `--disclosure disclosure.json --evidence a.txt --evidence b.txt`. That re-runs the method on the evidence.

**How you know it worked.** Every line is `PASS`, `FAIL` or `SKIP` with its name, and the last line is
`RESULT: PASS` or `RESULT: FAIL`. On a sealed public record you see, among others, `PASS signature`,
`PASS seal: …`, `PASS key-validity: …`, and with `--rpc` a `PASS seal-chain: <chain> tx …` line.

**What it costs.** Nothing. No account, no key, no credits.

**Limits.**
- Without the evidence bytes the verifier cannot re-run the method (`SKIP method-rerun`). It still checks the
  signature, the ids and the seal.
- A record less than about an hour old shows `SKIP seal: pending`.
- A valid record proves what the witness found in the evidence it was sent, not that the evidence is genuine.

## See also

- [What the claim witness is](/claim-witness): the three answers, the methods, signing and sealing, prices.
- [Daily use](/claim-witness-daily-use): every refusal and what to do about it.
- [Indie claims](/indie-claims): the turn-end check and `onedroid audit` in full.
