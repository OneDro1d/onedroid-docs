---
title: Claim witness — a signed answer to "is this claim backed by this evidence?"
nav: What the claim witness is
description: Your agent sends one claim and its evidence; the claim witness runs a fixed check and returns a signed record, SUPPORTED, NOT_SUPPORTED or CANNOT_WITNESS, that anyone can verify offline.
section: Claim witness
order: 44
---

What can I do with it? See [What you can do](/claim-witness-use-cases).

Agents say things like "the tests pass", "the file says X", or "this page is live". The claim
witness checks one such claim against the evidence your agent sends, with a fixed method, and
returns a **signed record** of what it found. Your agent reaches it as an MCP server or as a plain
HTTP API.

- [Set up](/claim-witness-setup): account, credits, key, and connecting your agent. About 10 minutes.
- [Daily use](/claim-witness-daily-use): which check to use, examples, keeping and sharing records,
  verifying them offline, and what each refusal means.
- [Agent keys](/claim-witness-agent-keys): optional. Your agent signs what it sends, so each record
  and action names the agent, not just the account.

> **Preview.** The claim witness is new. Records are signed by the witness `witness:onedroid`.
> Its keys change when they are rotated: the current key list, signed by the witness, is at
> https://evidence.onedroid.ai/api/witness/keys. Public records are listed at
> https://onedroid.ai/evidence/records.

## The three answers

| Outcome | Meaning |
| --- | --- |
| `SUPPORTED` | The method found what the claim says, in the evidence you sent. |
| `NOT_SUPPORTED` | The method found the opposite: the quote is absent, a test failed, the files differ. |
| `CANNOT_WITNESS` | The method could not decide, for example a test log in a format it cannot read. This is **not** a negative finding. |

Every answer also carries a `finding` and a `reason` (for example `tests-failed`, `unreadable`)
and one plain sentence saying what was checked.

## What it proves, and what it does not

The witness checks **the bytes you send**. It never reads your repository, your machine or your
accounts. So it catches a claim that does not match its evidence: the quoted line is not in the
file, the test log shows a failure, the language models say the evidence does not support the
sentence. It cannot tell whether the evidence itself is genuine: a test log your agent made up
will be read like a real one. Each record says this in its `limits` field.

## The checks

Ten of the twelve methods are plain code. Two use language models: `judge.supports` asks them
to judge, and `match.image-text` asks them only to transcribe an image, then compares by rule.

| Method | Checks | Evidence |
| --- | --- | --- |
| `match.exact` | two files are byte-identical | two files |
| `quote.in-source` | a quoted passage is in a file | one file and the quote |
| `tests.pass` | a test log reports at least one test and no failures (Jest `--json`, `go test -json`, JUnit XML, or pytest's summary line) | the log |
| `judge.supports` | one to five language models read the evidence and judge one sentence | 1 to 5 files |
| `page.live` | a web page answers | its address |
| `match.text` | a file holds the same text as a whole web page (equal, or at least 97% similar; not a phrase on the page, which is `quote.in-source` over a saved copy) | a file and the page |
| `match.screenshot` | a screenshot is consistent with a web page (private checks only) | an image and the page |
| `match.image-text` | an image shows a given text: a vision model transcribes it, the witness compares (private checks only) | an image and the text |
| `compute.figure` | a stated figure is recomputed from chosen cells of a table (sum, difference, ratio, percentage, average or count) | the table (a file or an observation), the operation, the stated figure and the columns |
| `post.by-author` | a Bluesky post was published by a handle | the post's address |
| `record.valid` | an earlier record is validly signed and sealed | its id and the key list |
| `record.disclose` | publishes an earlier private record unchanged | its id and disclosure |

`claim_methods` (or `GET https://evidence.onedroid.ai/api/witness/methods`, no key needed) lists
every method with its slots, parameters and limits.

## Signed, sealed, and kept only if you ask

- **Signed at once.** Every check returns a record signed by the witness key, in the in-toto/DSSE format.
- **Sealed within about an hour.** The record's fingerprint goes into a batch. Batches are sealed about
  once an hour. Since 5 December 2026 they are anchored on Base, a public chain; older records are
  anchored on Base Sepolia. Until then the seal reads `pending`. Only the fingerprint goes on a chain,
  never content. Every check is sealed, private records included, and this cannot be turned off. A
  check paid from credits pays a seal charge for it (see [Price](#price)).
- **Kept only when you ask.** The witness holds the answer, encrypted, for 24 hours so that a retry
  gets the same answer. After that, only the record's fingerprint and its seal stay with OneDroid.
  Your agent holds the record. To keep it with OneDroid (to share it or list it later), call
  `claim_keep`. Evidence files are stored only if you ask for that as well.
- **Private by default.** A private record shows anyone only fingerprints. You can share it with a
  link, or publish it later. A public record is readable and searchable by anyone.

## Price

Credits pay for checks. 1 credit is US$0.001. A new account gets 1,000 credits once, at sign-up; to get more,
email michal@onedroid.ai. You can
also save your own OpenRouter key on the account's Model key page
(https://evidence.onedroid.ai/account/model-key): when your credits cannot cover a judged check,
the models run on your key and are not charged in credits, except one run fee of 2 per check when you name
models that are not on the price list.

| What | Credits |
| --- | --- |
| A check with no model over files you send (`match.exact`, `quote.in-source`, `tests.pass`, …) | 1 |
| A check with no model over a page or an observation (`page.live`, `match.text` on a url or an observation id) | only its fresh observations: 0 when it reuses an observation |
| `judge.supports` | Priced per claim, not per model: twice what all of the claim's model calls cost on OpenRouter, with its 5.5% fee, at least 10 credits, plus a run fee of 2, that is max(10, ceil(sum of usage.cost × 1.055 × 2 / US$0.001)) + 2. Today's listed models usually cost the minimum, so a check costs 12 credits, with one model or with five, unless their calls together cost more than about US$0.0047. A model not on the list counts the same way; its share is never more than `max_credits_per_run`. A check that stops before any model is asked costs the run fee (2) |
| `match.image-text` | 1 (the transcription is not billed apart) |
| A fresh page observation | 5. There is no free daily allowance. Reusing a page the witness already read is free |
| The seal of a check paid from credits | 3 times its share of the Base chain fee, at least 1, taken once its batch is anchored. Private records pay it too. A check run on your own model key pays none |

`claim_price` (or `GET https://evidence.onedroid.ai/api/witness/price`) gives the current list and
the models a judged check can use.
