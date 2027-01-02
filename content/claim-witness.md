---
title: Claim witness — a signed answer to "is this claim backed by this evidence?"
nav: What the claim witness is
description: Your agent sends one claim and its evidence; the claim witness runs a fixed check and returns a signed record, SUPPORTED, NOT_SUPPORTED or CANNOT_WITNESS, that anyone can verify offline.
section: OneDroid Evidence (claim witness)
order: 44
---

What can I do with it? See [What you can do](/claim-witness-use-cases).
Did you find `OneDroidWitness` in your website's log? See
[If our page reader visited your site](#if-our-page-reader-visited-your-site).

Agents say things like "the tests pass", "the file says X", or "this page is live". The claim
witness checks one such claim against the evidence your agent sends, with a fixed method, and
returns a **signed record** of what it found. Your agent reaches it as an MCP server or as a plain
HTTP API.

**See it first, without an account:** a [2-minute video](https://youtu.be/ZS6IivEwylA), or
[a real signed record](https://onedroid.ai/evidence/r/f75b8a2258bc4af10ad5b5115a8532c454be1a2ef8e3a8719bd107356a7c3967),
explained in [step 1 of the walkthrough](/claim-witness-walkthrough#1-read-a-public-record-no-account).

- [Walkthrough](/claim-witness-walkthrough): step by step, audit a public page with `onedroid audit`, read its
  signed records, and check one yourself on your own computer.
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

Every answer says in one plain sentence what was checked. A decided answer carries a `finding`
(for example `tests-failed`). When the method cannot decide, there may be no finding, and a
`reason` says why (for example `unreadable`).

## What it proves, and what it does not

The witness checks **the evidence you send**: the files you attach, or a web page you name. So it
catches a claim that does not match its evidence: the quoted line is not in the file, the test log
shows a failure, the language models say the evidence does not support the sentence. It cannot
tell whether the evidence itself is genuine: a test log your agent made up will be read like a
real one. A record's `limits` field says what its method did not check. For `tests.pass` it reads
"The log's origin was not verified."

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
  The signed text names its own type, such as `https://onedroid.ai/witness/claim/v1` for a checked claim and
  `https://onedroid.ai/witness/observation/v1` for a page the witness read. These are names for programs. To
  check a record yourself, see [Verify a record offline](/claim-witness-daily-use#verify-a-record-offline).
- **Sealed in batches, about once an hour.** The record's fingerprint goes into a batch. A batch
  closes when it holds 100,000 records or its oldest record is 3,600 seconds old. The witness's key
  list names a Base sealer from 4 December 2026 and a Base Sepolia sealer for older records. Until the
  batch is anchored the seal reads `pending`. What goes on a chain is the hash of the signed batch
  header, never content. Every record the witness signs goes into a batch, private records included.
  A check paid from credits can pay a seal charge for it (see [Price](#price)).
- **Kept only when you ask.** The witness holds the answer, encrypted, for 24 hours so that a retry
  gets the same answer. After that, a record you did not keep is only in the witness's signing log.
  Your agent holds the record. To keep it with OneDroid (to share it or list it later), call
  `claim_keep`. Evidence files are kept only if you ask for that as well.
- **Private by default.** Anyone who has the id of a kept private record can read its signed payload.
  It holds the outcome, finding, reason, method, limits and time, the settings of the check, and
  details such as counts, positions and fixed words. The claim and the evidence are in it only as
  commitments (fingerprints). You can share the full record with a link, or publish it later. Search
  covers kept public records.

## If our page reader visited your site

Somebody asked the witness to check a claim against a page of your site, so the witness opened that page.
It opens the page named in the check and what that page loads, such as images and scripts. It does not
follow links to your other pages.

Its user agent ends with `OneDroidWitness/1.0 (+https://onedroid.ai/witness)`.

**To keep it out**, add these two lines to your `robots.txt`:

```
User-agent: OneDroidWitness
Disallow: /
```

It reads `robots.txt` before it opens the page named in the check, and does not open that page when the file
closes it. It asks again for every address that page leads to, by a redirect or by a script, and opens none that
is closed. The record names the address the page ended up at. The images and scripts a page loads are not
covered. To close only a part of your site, name that folder instead of `/`. Rules for everybody (`User-agent: *`) count for it too,
unless the file has a group for `OneDroidWitness`: then only that group counts. If your server answers the
request for `robots.txt` with an error of its own (a 5xx status), the witness goes on and opens the page.

**The witness keeps a copy of a page it read**, as the evidence for its answer. The copy is deleted after 24
hours, unless somebody keeps a record that uses it. When the check was public, anybody can open the copy while
it is there. New lines in `robots.txt` count for later visits. They do not remove a copy made before.

**If you see `ArgusClaims` instead**, somebody ran [`onedroid audit`](/claim-witness-walkthrough) on their own computer.
It lists the claims of a page and looks for published evidence, so it may open more than one page of your site.
Its user agent is `Mozilla/5.0 (compatible; ArgusClaims/1.0; +https://onedroid.ai/evidence/method)`. To keep it
out, name `ArgusClaims` in the same two lines. It asks `robots.txt` about every address it opens, redirects
included, and opens nothing on your site while the request for `robots.txt` fails with a 5xx status. What it read
is saved on that person's computer. The text goes to the AI models that grade the claims and, if the person agrees,
to the witness, which may then visit your page under its own name.

Questions about a visit or a copy: [michal@onedroid.ai](mailto:michal@onedroid.ai?subject=OneDroidWitness).
Please name the page and the time.

## Price

Credits pay for checks. 1 credit is US$0.001. A new account starts with 1,000 credits, given once
when the account is made; to get more, email michal@onedroid.ai. You can
also save your own OpenRouter key on the account's Model key page
(https://evidence.onedroid.ai/account/model-key): when your credits cannot cover a judged check,
the models run on your key and are not charged in credits, except one run fee of 2 per check when you name
models that are not on the price list. Prices are provisional.

| What | Credits |
| --- | --- |
| A check with no model over files you send (`match.exact`, `quote.in-source`, `tests.pass`, …) | 1 |
| A check with no model over a page or an observation (`page.live`, `match.text` on a url or an observation id) | only its fresh observations: 0 when it reuses an observation |
| `judge.supports` | Priced per claim, not per model: twice what all of the claim's model calls cost on OpenRouter, with its 5.5% fee, at least 10 credits, plus a run fee of 2, that is max(10, ceil(sum of usage.cost × 1.055 × 2 / US$0.001)) + 2. So a check costs 12 credits, with one model or with five, when their calls together cost less than about US$0.0047. A model not on the list counts the same way; its share is never more than `max_credits_per_run`. A check that stops before any model is asked costs the run fee (2) |
| `match.image-text` | 1 (the transcription is not billed apart) |
| A fresh page observation | 5. There is no free daily allowance. Reusing a page the witness already read costs 0 |
| The seal | As the price list says: a public record sealed in a batch anchored on Base mainnet costs 3 times its exact share of the anchor's gas fee, at least 1 credit. Records sealed only on Base Sepolia or on OneDroid's own chain, and own-tier records, cost 0 for sealing |

`claim_price` (or `GET https://evidence.onedroid.ai/api/witness/price`) gives the current list and
the models a judged check can use.
