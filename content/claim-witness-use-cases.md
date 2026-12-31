---
title: What you can do with the claim witness
nav: What you can do
description: Problem and solution case studies by role, each with the exact steps to get a signed, checkable answer to "is this claim backed by its evidence?".
section: OneDroid Evidence (claim witness)
order: 44.1
---

The claim witness checks one claim against the evidence you send. It gives back a signed record that says
`SUPPORTED`, `NOT_SUPPORTED` or `CANNOT_WITNESS` (the witness could not decide). Anyone can check that record later on their own computer, with
open code and no account.

## Start from your problem

Find your role and your problem, then follow its link. The last column says when another case fits better. The table for all
three products is on the [overview](/#start-from-your-problem).

| You are | What you want | Use this instead when |
|---|---|---|
| **Developer** | [Check a test claim before you believe it](#developer-check-a-test-claim-before-you-believe-it) | You use Claude Code and want every turn checked automatically: [Indie: catch the agent saying done when it is not](/indie-use-cases#developer-catch-the-agent-saying-done-when-it-is-not). |
| **Product owner** | [A signed record of what each agent claimed](#product-owner-a-signed-record-of-what-each-agent-claimed) | Your agents run on Claude Code and you want the whole session record in one folder: [Indie: a record of agent work that someone else can check](/indie-use-cases#product-owner-a-record-of-agent-work-that-someone-else-can-check). |
| **Knowledge worker** | [Check an AI report against its sources](#knowledge-worker-check-an-ai-report-against-its-sources) | The report is published as a web page: [Indie: check a report that is published on the web](/indie-use-cases#knowledge-worker-check-a-report-that-is-published-on-the-web). |
| **Content manager** | [Write so agents can check you](#content-manager-write-so-agents-can-check-you) | Your agents should answer from today's version of a page: [Engram: answer from today's version of a page](/engram-use-cases#agent-builder-answer-from-todays-version-of-a-page). |
| **Anyone with a witness record** | [Check a record yourself, offline](#anyone-with-a-witness-record-check-it-yourself-offline) | |

**What you need.** Every case except "Anyone with a witness record" needs an account, credits and an API key. [Set up](/claim-witness-setup)
takes about 10 minutes. A new account starts with 1,000 credits, given once when the account is made. Reading and
checking public records needs none of these.

**What a check costs.** A check with no AI model (`tests.pass`, `quote.in-source`, `compute.figure`) costs 1 credit. A
`judge.supports` check costs at least 12 (10, plus a run fee of 2). Every record the witness signs goes into a batch that is
sealed about once an hour and anchored on Base, a public chain. As the price list says, a public record sealed in a batch
anchored on Base mainnet costs a seal charge: 3 times its exact share of the anchor's gas fee, at least 1 credit. Records
sealed only on Base Sepolia or on OneDroid's own chain, and own-tier records, cost 0 for sealing. The live prices are at
https://evidence.onedroid.ai/api/witness/price, readable with no key.

**Words used below.** A *slot* is the name of one piece of evidence in a check, such as `log` or `source`. An
*observation* is the witness's own signed copy of a web page.

## Developer: check a test claim before you believe it

**The problem.** "My coding agent tells me it is done and the tests pass. Sometimes they don't."

**What the claim witness does about it.** It reads the test log you send and decides, with no AI model, whether the
log shows at least one test and no failures. A failing log gets `NOT_SUPPORTED`, with the names of the failing tests when the log lists them.

**With Claude Code, at every turn end.** OneDroid Indie has an optional, experimental check, off until you turn it on. When it is on, Indie sends each test claim to the witness at the end of each turn (one prompt and the agent's reply), and in `fix` mode sends a
claim back to the agent when the witness does not support it. Follow the
[Indie developer case](/indie-use-cases#developer-catch-the-agent-saying-done-when-it-is-not).

**With any MCP agent, one claim at a time.**

1. Connect the agent ([Set up](/claim-witness-setup#4-connect-your-agent)).
2. Have your tests write output the witness reads: `go test -json`, `jest --json`, JUnit XML (`pytest --junitxml`) or
   the `pytest -rA` summary.
3. Have the agent call `claim_check` with these arguments:

   ```json
   {"method": "tests.pass",
    "evidence": [{"slot": "log", "kind": "object", "media_type": "text/plain", "name": "test.log", "content_b64": "<the log, base64>"}],
    "idempotency_key": "build-<N>-tests"}
   ```

   Add `"params": {"expect_commit": "<git sha>"}` to also require the log to name that commit. Send no `statement`
   with this method: a check with no model that carries a `statement` is refused with `422 statement-not-allowed`.
   `statement` is for `judge.supports` only.
4. Read the answer's `outcome`, `finding` and `record_id`.

**How you know it worked.**

| Log ends with | Answer |
| --- | --- |
| `===== 5 passed in 0.31s =====` | `SUPPORTED`, finding `tests-passed` |
| `===== 1 failed, 4 passed in 0.40s =====` | `NOT_SUPPORTED`, finding `tests-failed`, and the failing tests the log lists in `failing_tests` |
| `Tests: 5 passed, 5 total` (Jest's plain-text summary) | `CANNOT_WITNESS`, reason `unreadable`, no finding (`finding` is null): not a format this method reads |

**What it costs.** 1 credit, plus the seal charge where one applies.

**Limits.**
- The witness reads the bytes it is sent. It cannot tell whether the log is genuine: a log the agent made up is
  read like a real one. The record's `limits` field says "The log's origin was not verified."
- `CANNOT_WITNESS` means the witness could not decide. It is not a finding that the claim is false.

## Product owner: a signed record of what each agent claimed

**The problem.** "Our AI workflows act on their own. When something goes wrong I need to show what the agent
claimed, what the evidence showed, and which agent said it, in a form nobody can quietly edit later."

**What the claim witness does about it.** Every check returns a record signed by the witness. Records are sealed in
batches about once an hour: the batch's hash goes on Base, a public chain, so the time can be read from the chain. With an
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
3. Have the agent send each claim it makes to `claim_check`. Include its evidence, a `label` that names the workflow,
   and an `idempotency_key` (one per check, so a retry is charged once). Sign it with the agent key if there is one. The arguments are `method`, `params`, `statement`
   (`judge.supports` only), `evidence`, `options`, `label` and `idempotency_key`.
4. Keep the records you need: `claim_keep` with `record_id`, `envelope` and, for a private record, `disclosure`, all
   from the check's answer. Without `claim_keep`, the witness keeps only the fingerprint and the seal after 24 hours, and only
   your agent holds the record.
5. Share a private record with a reviewer: `claim_share_create` with `record_id` and `days`. The link and token
   are shown once. To end a share, call `claim_share_revoke` with `record_id` and `share_id`. The `share_id` is the
   `token_id` (`tok_...`) that `claim_share_create` returned.
6. List your kept private records with `claim_records`. Read a record's receipts with `claim_record`, part `actions`.

**How you know it worked.** The record page `https://onedroid.ai/evidence/r/<record_id>` shows the outcome, the
seal and the list of actions. The offline verifier ([below](#anyone-with-a-witness-record-check-it-yourself-offline)) prints
`PASS agent-signature: ak_…` for a signed record and a `PASS action-signature` line for each receipt.

**What it costs.** The check's own price (1 credit with no model, 12 or more with models), plus the seal charge
where one applies.

**Limits.**
- The record proves what was sent and what the method found, at that time. It cannot prove that the evidence is
  genuine.
- Until the seal is anchored, the verifier shows `SKIP seal: pending` and the record's time is not yet proven.
- A revoked agent key stops new signatures at once. Records it signed before stay valid.
- Private is the default. Anyone who has the id of a kept private record can read its outcome, finding, method, limits
  and settings, and details such as counts and positions. The claim and the evidence are there only as commitments
  (fingerprints), until you share or publish the record.

## Knowledge worker: check an AI report against its sources

**The problem.** "My AI agent wrote a report with quotes, figures and conclusions. I want to know quickly which
sentences its sources really back, without re-reading everything."

**What the claim witness does about it.** You, or your agent, send one check per sentence, with the source it rests
on. Quotes are matched word for word, with no model. Figures are recomputed from the table, with no model. Other
sentences are read by language models. A chat model must quote the source, and the witness checks each quote; a
decision model answers with probabilities and no quotes. You get one signed answer per sentence.

**How to do it.**

1. Set up an account, a key and your agent ([Set up](/claim-witness-setup)).
2. Save each source the report relies on as a file. The witness checks only what you send.
3. For a quoted sentence, call `claim_check` with:

   ```json
   {"method": "quote.in-source",
    "params": {"quote": "<the exact quoted words>"},
    "evidence": [{"slot": "source", "kind": "object", "media_type": "text/plain", "name": "source.txt", "content_b64": "<the file, base64>"}],
    "idempotency_key": "report-<N>-sentence-<M>"}
   ```

   Quote word for word. The match is case-sensitive.
4. For a figure, use `compute.figure`, with the table as a CSV file (the first row is the header) in slot `table`.
   The params are `operation` (`sum`, `difference`, `ratio`, `percentage`, `average` or `count`), `stated` (the figure
   as written), `columns`, and optionally `rows`, `decimals` or `significant`. For a table with `Q1` = 100 and
   `Q2` = 112:

   | params | Result |
   | --- | --- |
   | `{"operation": "percentage", "stated": "89", "columns": ["Q1", "Q2"]}` | matches: the first cell as a percent of the second |
   | `{"operation": "difference", "stated": "-12", "columns": ["Q1", "Q2"]}` | matches: the first cell minus the second |

   The order of the columns matters. Growth ("grew 12%") is not one operation: check the figures it is made from.
   Ask `claim_methods` for every parameter.
5. For a sentence that sums up or paraphrases, use `judge.supports`:

   ```json
   {"method": "judge.supports",
    "statement": "<the sentence from the report>",
    "evidence": [{"slot": "evidence", "kind": "object", "media_type": "text/plain", "name": "source.txt", "content_b64": "<the file, base64>"}],
    "options": {"allow_provider": true, "models": {"count": 1}}}
   ```

   `allow_provider: true` says you agree that the evidence goes, through OpenRouter, to the AI models the
   witness has selected. Without it the check is refused and nothing is charged.
6. Send no `statement` with `quote.in-source` or `compute.figure`: it is refused with `422 statement-not-allowed`.
7. One sentence is one check: there is no batch call. Give each check its own `idempotency_key`, so a retry
   returns the same record and is charged once.
8. Keep the records you want to show others: `claim_keep` with `record_id`, `envelope` and `disclosure`
   from each answer (see [Daily use](/claim-witness-daily-use#keep-share-delete)).

**How you know it worked.** Each sentence has an outcome and a finding: `quote-found` or `quote-absent`,
`computed-matches` or `computed-differs`, `judged-supports`, `judged-contradicted`, `judged-partly-supported`
(only part of the sentence is backed) or `judged-silent` (the source does not say).

**What it costs.** `quote.in-source` and `compute.figure` over a file: 1 credit each. `judge.supports` with one model:
12 credits. A seal charge applies where the price list says so.

**Limits.**
- `SUPPORTED` means the source you sent backs the sentence. It does not mean the source is right.
- A model that finds the source does not say can answer `judged-silent` (`CANNOT_WITNESS`). Send the passage that
  settles the sentence, not the whole document.
- If the evidence looks like instructions to an AI model, it is not sent to one. The answer is `CANNOT_WITNESS` with
  finding `possible-injection`, and you pay the run fee (2 credits), not the models.
- `compute.figure` recomputes from the cells you name. It does not check that the table is right, or that
  these are the cells the sentence means.

## Content manager: write so agents can check you

**The problem.** "AI agents read our website and repeat what it says. I want our pages written so that an agent can
check our claims, not just take our word or ignore us."

**What the claim witness and Indie do about it.** They do not write or rewrite your pages, and they cannot make an
agent trust them. They do two things:

1. `onedroid audit`, from OneDroid Indie, reads a public page, lists the claims it makes, looks for published evidence
   for the most important ones, and has the claim witness judge each one. Its report shows the claims with no
   published evidence, which you then fix.
2. A public witness record has its own page that agents can read as HTML, markdown or JSON, and check offline. You
   can link it next to the claim.

**Write so agents can check you.** Each rule below follows from what the audit does.

- **Publish the evidence where a reader can open it.** Pages behind a sign-in, in other languages, or outside the
  run's source list are not read.
- **Back a claim with something other than the claim.** A claim's own words are never sent as its evidence. A claim
  with no published evidence is marked `NO EVIDENCE PUBLISHED` and is not judged.
- **Back every part of a sentence.** A sentence that holds several facts can be split into parts. Then it is
  `EVIDENCED` only when every part is, and `CONTRADICTED` when any part is.
- **Keep facts apart from opinions, goals and forecasts.** Those are listed as "not a fact" and never checked. A
  promise about your conduct ("we never sell your data") is still a claim that can be checked.
- **Name the third party a claim rests on** ("certified by Acme Labs"). For a claim with no evidence, the report names
  that third party as the one who could publish it, or "the publisher" when none is named.
- **Answer your readers' questions on the page.** A question no claim on the page answers shows as "not shown on these
  pages".
- **Say who the product is not for.** The report has a "Who this is not for" line, which says "not stated by the
  publisher" when the page does not say.

**How to do it.**

1. Install OneDroid Indie ([Before you start](/indie-use-cases#before-you-start)). `onedroid audit` also needs
   Claude Code (`claude`, signed in) and Python 3.12 or newer (`python3`), both runnable from your terminal. Native Windows is not supported.
2. Make a claim witness key ([Set up](/claim-witness-setup)) and store it:
   `printf '%s\n' 'odk_<your key>' | onedroid claims remote key`.
3. Write the questions your readers ask in `questions.txt`, one per line, at most 20.
4. Audit one page:
   ```sh
   onedroid audit https://www.example.com/pricing --questions questions.txt
   ```
   In a terminal it asks for your consent once and prints the least the run can cost before anything is sent.
   `--max-credits <N>` sets a ceiling for the claims and the page observations together (default 330).
5. Read `audit-report.md` or `audit-report.html` in the run folder. Each claim is `EVIDENCED`, `CONTRADICTED` or
   `NO EVIDENCE PUBLISHED`, with the witness's answers beside it. "Your questions" lists each question with the claims
   that answer it.
6. Fix the page: publish the evidence a claim needs (a policy, a price table, a test report), reword a claim that is
   contradicted, and run the same command again.
7. To make the records public, run the audit with `--public`. It asks you to confirm "I confirm the claim and
   evidence use only public information, or information I am legally allowed to publish." every time.
8. Link each public record next to its claim: `https://onedroid.ai/evidence/r/<record_id>`. Agents can add `.md`
   or `.json` to that address, or call `claim_record` on https://evidence.onedroid.ai/mcp with no key.
   https://onedroid.ai/evidence/agents explains the address patterns to agents.

**How you know it worked.** In the new report, the claims you fixed show `EVIDENCED`, and your questions show the
claims that answer them. The record page shows the outcome, the method, the seal and "What this does not
prove". `https://onedroid.ai/evidence/search?q=<words>` finds it by the words of its claim.

**What it costs.** A default run costs at least 330 credits: 25 claims, each with a quote check (1 credit) and a judged
claim (at least 12), plus one fresh observation of the page (5). A check that reuses an observation pays nothing for it. A
seal charge applies where the price list says so. The audit prints its estimate first, and nothing is sent when the estimate is
over `--max-credits`.

**Limits.**
- A witness `SUPPORTED` says that your evidence shows the claim, not that the claim is true.
- "Not shown on these pages" means no claim the audit found answers the question. It is not a finding that you do not
  do it.
- A public check may not hold personal data (`422 personal-data`) or an image or PDF (`422 media-not-allowed`).
  The witness looks for personal data in the claim's words and in file names and addresses, not inside a file or on a page:
  look through those yourself.
- On prose the AI models may answer `judged-silent`.

## Anyone with a witness record: check it yourself, offline

**The problem.** "Someone sent me a witness record, or an agent cited one. I don't want to take their word that it
says what they say."

**What the claim witness does about it.** Each public record comes as a bundle: the signed record, its seal, the
witness's key list and the code of the method. A short Python program, `verify.py`, checks it on your computer.
Reading public records is free and needs no login. (`verify.py` checks one witness record. Indie's `check.py` is a
different program: it checks an Indie claims bundle.)

**How to do it.**

1. Find the record: its page is `https://onedroid.ai/evidence/r/<record_id>`. All public records are listed at
   https://onedroid.ai/evidence/records and can be searched at https://onedroid.ai/evidence/search.
2. Download its bundle:
   ```bash
   curl -fsSLo bundle.tar https://evidence.onedroid.ai/api/witness/records/<record_id>/bundle
   ```
3. Get the verifier at a fixed commit, and run it:

   ```bash
   git clone https://github.com/OneDro1d/onedroid-witness
   git -C onedroid-witness checkout 86559bbc7c04a2c0d1cb7352d60d5e7f112d8955
   mkdir bundle
   tar -xf bundle.tar -C bundle
   python3 onedroid-witness/claim_witness/verify.py --bundle bundle \
     --trust onedroid-witness/trust/witness-onedroid-key-list-seq4.json
   ```

4. To also read the anchor on the public chain, add a public node address for the chain (its RPC address): `--rpc base=https://mainnet.base.org` for
   records sealed on Base, `--rpc base-sepolia=https://sepolia.base.org` for older records
   sealed on Base Sepolia. You can give both.
5. For a private record that was shared with you, also give the disclosure and the evidence files:
   `--disclosure disclosure.json --evidence a.txt --evidence b.txt`. That re-runs the method on the evidence.

**How you know it worked.** Each check prints `PASS`, `FAIL` or `SKIP` with its name, and the last line is
`RESULT: PASS` or `RESULT: FAIL`. Without `--trust` a pass ends with `RESULT: PASS (key list not pinned)`: the
verifier then used only the key list inside the bundle, which a forged bundle could replace with its own.
On a sealed public record you see, among others, `PASS signature`, `PASS seal: …`, `PASS key-validity: …`, and with `--rpc` a `PASS seal-chain: <chain> tx …` line.

**What it costs.** Nothing. No account, no key, no credits.

**Limits.**
- Without the evidence bytes the verifier cannot re-run the method (`SKIP method-rerun`). It still checks the
  signature, the ids and the seal.
- A record less than about an hour old shows `SKIP seal: pending`.
- After the witness changes its key, newer records need the newer key list from the
  [`trust` folder](https://github.com/OneDro1d/onedroid-witness/tree/main/trust).
- With `--trust`, the key list comes from GitHub, not from the bundle, so a forged bundle cannot bring its own. That
  does not protect you from someone who controls both the GitHub repository and the witness.
- A valid record proves what the witness found in the evidence it was sent, not that the evidence is genuine.

## See also

- [What the claim witness is](/claim-witness): the three answers, the methods, signing and sealing, prices.
- [Daily use](/claim-witness-daily-use): every refusal and what to do about it.
- [Indie claims](/indie-claims): the turn-end check and `onedroid audit` in full.
