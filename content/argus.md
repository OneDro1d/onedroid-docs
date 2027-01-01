---
title: Argus — automated end-to-end testing for AI-written code
nav: What Argus is
description: Automated end-to-end tests for AI-written code, run against your deployed system from a process next to it. A separate tester writes the checks, and the builder's credential cannot read them.
section: OneDroid Argus
order: 10
---

OneDroid Argus is automated end-to-end testing for AI-written code. It runs end-to-end tests
against a deployed system, from a process that runs next to it, and checks HTTP responses,
database state, message flow and log lines. The agent fixing the system gets a report of what its
system did. It is not shown what would be checked.

## Is it end-to-end testing?

Yes. It exercises the running system you point it at. Three things to know:

- **Plain scenarios.** A [tester](/argus-tester-guide), your QA engineer or
  an agent but never the builder, writes the scenarios from the ticket and the acceptance
  criteria, before the build. A scenario is a Markdown file. They stay as regression checks.
- **The builder cannot read the checks.** A builder's credential can ask for a run and read the
  report, and cannot read a scenario or its expected values ([the holdout](#the-holdout)).
- **Load and continuous runs use the same scenarios.** They run under load against a
  message broker or an HTTP target ([Load testing](/argus-tester-guide#load-testing)), and on a
  schedule ([the two ways to start a run](#the-two-ways-to-start-a-run)).

## Why it exists

Capgemini's World Quality Report found that 18% of IT budget was spent on testing when it first
measured it, which it called
["an indication of insufficient attention on quality"](https://www.capgemini.com/insights/expert-perspectives/15-years-of-world-quality-report-a-journey-in-quality-engineering-and-testing/).
The same article says the spending on testing later rose sharply to 35% of IT budget. An agent
that tests its own work tests its own reading of the ticket.

No test proves code free of bugs. What Argus keeps fixed is the record: which checks ran,
against which build, sealed before the run. Once the author reveals the checks, anyone can
replay them against a build they deploy themselves.

## The holdout

Argus separates two roles, deliberately, and keeps them apart:

- **A tester** writes and runs scenarios — plain-Markdown contracts that say what to trigger
  and what a healthy response looks like.
- **A builder** — the agent (or person) who owns the system under test — fixes what's broken
  and re-runs the tests to check the fix. The builder gets a pass/fail report of what its system
  *actually did*: for a failed check, a description of the observed behaviour and, for an HTTP
  check, the status it returned. That report leaves out the scenario's expected values, and the log lines and
  response-body excerpts a tester sees, since those can carry what the check looks for. Its credential cannot
  read what it is being judged against.

For logs it matters how Argus is set up. A builder who works through the control plane
has no tool that reads logs. Where Argus runs next to the app, a builder can read the app's own log lines for
one request (`get-sagas` and `tail-logs`, see [What you may call](/argus-builder-guide#what-you-may-call)).
Those are the same lines a tester gets, so if your app logs a value that a check looks for, that builder can
see it.

The holdout rests on two things. Argus enforces the first: what a builder's credential is allowed to
call. The second is how you set it up: the checks are kept in the tester's own environment, not in
the builder's ([Set up a tester and a builder](/argus-session-setup)). A builder that
already knows the answer isn't proving anything by going green.

If you write and run tests, start with the **[Tester guide](/argus-tester-guide)**. If you are
the agent whose system is under test, start with the **[Builder guide](/argus-builder-guide)**
— and read the holdout section first, because the most common mistake is asking a tester
agent's question from a builder session.

## What gets checked

A scenario is a `TRIGGER` (what to do — an HTTP call, a message, a database read, an MCP tool
call), a `VERIFY` (where to look), and an `EXPECT` (what "healthy" means there). Argus judges
across whichever of these layers your scenario declares: HTTP ingestion, message flow,
database state, external delivery, error paths, rate limiting, and permissions — plus MCP
tool-call testing and UI flows for systems that expose them. The assertions
run against your system's logs and state, correlated by a `correlation_id` that
propagates through it.

## Two planes

A **control plane** holds the scenario catalog, the run history, and the workspace that scopes
who can see what. An **execution plane** runs next to your system — inside its own network or
namespace — and calls it. The execution plane connects out only: it needs no inbound route.

## The two ways to start a run

| Mode | Runs | For |
|---|---|---|
| **Run** | whichever scenarios you ask for, once | authoring and iterating |
| **Monitor** | your reviewed scenario set, on a schedule | watching a live system stay healthy |

These are the two ways to start Argus; the site's three uses (holdout acceptance, under load, continuous) all run through them. They are not the `mode` a run request names: a run you
start by hand has mode `build` (to iterate) or `final`, `rehearsal` or `scheduled` (to certify),
and comparing two builds is its own call, `author_run_comparison` ([Comparing](/argus-compare)).

`Monitor` is a schedule: set it once and your system is tested continuously without you
driving it by hand. Each tick queues a `build` run of your reviewed set, marked with the intent `monitor`. See [Tester guide § Monitor schedules](/argus-tester-guide#monitor-schedules)
for the exact call — set `mode` to `"monitor"` on every schedule you create.

## Certify, and let anyone check it

Beyond running and monitoring, a tester can **certify** a build: commit to what is being
certified, write and seal a set of tests the builder's credential cannot read, then run them once as a `final`
run. Argus anchors each step on a chain as it happens: the sealed set before the run, the
verdict after it, and the moment the tests are revealed. The result is a **certificate** that a
third party checks against the chain themselves, with no Argus account and without seeing a
single test. A certificate proves what was reported and anchored. It does not prove the runner
was unmodified ([Ledger and certificates](/argus-ledger#what-the-chain-does-not-prove)). See **[Ledger and certificates](/argus-ledger)**.

## What changed recently

These pages describe Argus v0.3.81. Each note below links to the section that has the detail.

- **The requested url keeps its path** (v0.3.81):
  - `request.url` shows the whole address: a long hex id in the path no longer cuts it to the host, and token-shaped
    path segments stay hidden. `auth` also recognises more key names, such as `Ocp-Apim-Subscription-Key`. See
    [What each step requested](/argus-tester-guide#what-each-step-requested-v0380-or-later).

- **What each step requested** (v0.3.80):
  - Each chain step in the author's report now says what it asked for (`request`): for an `http` step the method, the
    url as sent with secret-looking values hidden, how a credential was sent (`auth`, never its value) and the header
    names. Author-only. See
    [What each step requested](/argus-tester-guide#what-each-step-requested-v0380-or-later).
  - An `http` answer over the 1 MiB read limit with a body claim now says so, instead of "SUT unreachable".

- **What the API answered, on a passed check** (v0.3.79):
  - A passed chain `http` step now carries the first 2 KB of the answer (`body_excerpt`) and, for each body
    `contains` claim that held, about 200 characters on each side of its first match (`claim_matches`). Both are
    redacted and author-only. See
    [What the API answered, on a passed http step](/argus-tester-guide#what-the-api-answered-on-a-passed-http-step-v0379-or-later).
  - `argus secrets set`: Ctrl-Z at the hidden prompt now stops and resumes cleanly in a shell, and asks again under a
    wrapper (Linux and macOS).
  - Named sign-in identities: a session another check signed in is no longer taken as this check's own, so a check
    signs in again instead of failing.

- **Named sign-in identities, and Clerk values per tier** (v0.3.78):
  - Update the executor first. An older executor ignores the new `identities:` block.
  - A config can declare named Clerk users under a top-level `identities:` block. A check writes
    `${identity.<name>}` where the application wants the token. A new type, `clerk_session_frontend`,
    signs in through Clerk's Frontend API on development instances only. See
    [Testing a system behind Clerk](/argus-tester-guide#testing-a-system-behind-clerk-v0372-or-later).
  - On k3d and managed Kubernetes, Clerk values reach the executor only through
    `argus secrets set --key <NAME> … --restart`. A Clerk value in `.env` is ignored, with a warning.
    Docker compose keeps `.env`. `argus secrets set` now asks for the value with a hidden prompt.
  - Before each run, every Clerk user in the config must have its values set and must sign in. A gap
    stops the whole run before its first check, with one message.
  - Fix: `type: clerk_session` got a `415` from Clerk when it asked for the token, so every check that
    used it ended `error`. It now works.
  - A Playwright run that dies before it writes its report now ends `error`, not `failed`.
  - `report_note` now shows in the `argus run` output for any report note, not only one from stage 1.

- **Name what a check tests, and see it on a Coverage tab** (v0.3.77):
  - A check can carry `- **Covers**: R4.1 Data export, Login page` in its `## Metadata`: the requirements, parts
    or features it tests. The v0.3.77 CLI accepts the line. An older CLI refuses it as an undefined key, so update
    the CLI before you add it. See
    [Name what a check tests](/argus-tester-guide#name-what-a-check-tests-v0377-or-later).
  - The **Checks** page in the app has a **Coverage** tab: each name, the checks that cover it and their latest
    result, with an export to PDF. See [What the Argus app shows](/argus-tester-guide#what-the-argus-app-shows).
  - Fix: the teardown of an AMQP connection to a broker that stopped answering now closes the socket. Update the
    executor to v0.3.77 for this one.

- **Fixes in v0.3.76**:
  - `body has <field> equals null` now holds when the field holds JSON `null`. `body has <field>` still fails on a
    `null`, and a missing field still fails `equals null`. Update the executor to v0.3.76 for this one.
  - "Run this schedule now" refuses, with `run_refused`, a set your executor is too old to run, as an ordinary run
    request already did. Nothing is queued.
  - From step 5 of 8 on, Ctrl-C or a stop signal during onboarding stops it at once and starts the automatic
    cleanup. It exits 130 (Ctrl-C) or 143 (stop signal).
  - `argus certificate verify` prints a certificate's text quoted when it holds control, bidi or invisible
    characters ([Ledger and certificates](/argus-ledger)).

- **Paced loads, an executor CPU request, and clearer load and money-guard rules** (v0.3.75):
  - A load can be paced with `**Think Time Ms**` or `**Target Rate Per Minute**`, and the load record counts
    requests answered 429 as `rate_limited`. Update the executor first. See
    [Pacing a load](/argus-tester-guide#pacing-a-load-v0375-or-later).
  - `--executor-cpu-request` sets the executor's CPU request (it was fixed at 150m). See the render options in
    [the tester guide](/argus-tester-guide).
  - In a `## LOAD` check a body line is judged on 2xx samples, and an undeclared 1xx or 3xx sample is a failure. See
    [What a LOAD check judges](/argus-tester-guide#what-a-load-check-judges-v0375-or-later).
  - The money guard reads a url's path and query, not its host.
  - A run whose targets are all `outside_cluster: true` records its measurement as not applicable.

- **Checks that depend on the environment** (v0.3.72): a check declares `- **Preconditions**: id=kind`
  and `- **Depends on**: id` in its `## Metadata`. If the cluster does not enforce NetworkPolicy, the
  dependent checks end `not_applicable` instead of `failed`, and a run where every check is
  `not_applicable` has the verdict `not_applicable`. A run with any `not_applicable` check, or with
  precondition results, gets a version 5 certificate. Update the
  executor and re-render with `argus render-k8s`. See
  [Checks that depend on something the environment may not have](/argus-tester-guide#checks-that-depend-on-something-the-environment-may-not-have-v0372-or-later).
- **Testing a system behind Clerk** (v0.3.72): `targets.auth` takes `type: clerk_session`, and a named
  http target can carry its own `auth:`. The executor mints a short-lived session per run. See
  [Testing a system behind Clerk](/argus-tester-guide#testing-a-system-behind-clerk-v0372-or-later).
- **An `mcp` step shows its claims as written** (v0.3.72): the author's report no longer carries a value
  your system returned. See [Smaller changes in v0.3.72](/argus-tester-guide#smaller-changes-in-v0372).
- **Allow entries for `cleanup`, `ui` and `fault`** (v0.3.71): on an instance that declares
  `money_handling`, `money_writes.allow` can allow a runnable `## CLEANUP` by form, a `ui` spec, and
  `fault` steps. A refused scenario does not run its `## CLEANUP`. See
  [Allow entries for cleanup, ui and fault](/argus-tester-guide#allow-entries-for-cleanup-ui-and-fault-v0371-or-later).
- **Two chain fixes** (v0.3.71): an `http` step whose response body is over 1 MiB reads `error` when it
  has a body claim or a `save`, and the chain's deadline now adds each polled step's `poll.timeout`. See
  [Smaller changes in v0.3.71](/argus-tester-guide#smaller-changes-in-v0371).

- **More claim forms on chain steps** (v0.3.70): `body has total == 42`, `within 2% of`,
  `body not contains`, `body has no <field>`, `body every <list> has …`, and `elapsed < 500ms` on an
  `http` step. See
  [More claim forms](/argus-tester-guide#more-claim-forms-for-chain-steps-v0370-or-later).
- **Running counts, JSON saves and text bodies** (v0.3.70): a run that is going shows the counts so far
  and `planned`; a step can save a JSON value and send it in a later step; a chain `http` step under a
  non-JSON `Content-Type` sends a string body as text; `## TIMEOUT` governs a browser check, up to
  300 s. See
  [Running counts](/argus-tester-guide#running-counts-in-run-status-v0370-or-later),
  [Save a JSON value](/argus-tester-guide#save-a-json-value-and-send-it-in-a-later-step-v0370-or-later) and
  [Smaller changes in v0.3.70](/argus-tester-guide#smaller-changes-in-v0370).
- **Two new chain steps: `db` and `logs`** (v0.3.70): read one row of the system's PostgreSQL database
  with a read-only SELECT, or ask its Loki whether a log line exists, does not exist, or how many. Both
  need an executor at v0.3.70 or later. See
  [A database step](/argus-tester-guide#a-database-step-v0370-or-later) and
  [A logs step](/argus-tester-guide#a-logs-step-v0370-or-later).
- **amqp `listen`, `queue_bind` and `decode: gzip`** (v0.3.70): read the message a request caused
  without taking it from the system's own consumer. See
  [Listen without taking](/argus-tester-guide#listen-without-taking-amqp-v0370-or-later).
- **Allow entries for every engine** (v0.3.70): on an instance that declares `money_handling`, the
  owner's `money_writes.allow` list can name an HTTP route, an amqp operation, an `mcp` tool, a `db`
  step or a `logs` step. See
  [Allow entries for every engine](/argus-tester-guide#allow-entries-for-every-engine-v0370-or-later).
- **An `mcp` step can read data a gateway wraps in text** (v0.3.70): `extract`, claims written
  `body extracted …`, `unavailable` and `poll`. See
  [Answers a gateway wraps](/argus-tester-guide#mcp-steps-answers-a-gateway-wraps-v0370-or-later).
- **Collect the system's pod logs through the Kubernetes API** (v0.3.70):
  `argus render-k8s --collect-sut-logs --sut-logs-via api`, for a cluster that refuses host mounts.
  See [Collecting pod logs through the Kubernetes API](/argus-tester-guide#collecting-pod-logs-through-the-kubernetes-api-v0370-or-later).

- **Fault steps: break the system under test during a run** (v0.3.69): a `fault` step in a chain
  scenario can stop, start or scale a Deployment, wait for it, or delay, cut or truncate a connection
  through a Toxiproxy. Argus undoes every fault, and nothing runs unless an operator lists it under
  `fault_allowed_targets`. A run with faults gets certificate format `argus-certificate/v4`. It needs
  an executor at v0.3.69 or later. See
  [Fault steps](/argus-tester-guide#fault-steps-v0369-or-later).
- **Enroll by workspace id, and create a workspace from the CLI** (v0.3.69):
  `argus cloud-enroll --workspace <id>` and `argus cloud-create-workspace --name <name>`. See
  [Enroll by workspace id](/argus-tester-guide#enroll-by-workspace-id-and-create-a-workspace-from-the-cli-v0369-or-later).
- **Four `argus doctor` fixes** (v0.3.69): a new `router-wiring` check, `--tester` runs the cluster
  checks without a tester.env, `argus-config` names hosts your scenarios call by full URL that the
  config does not list, and `executor-version` knows the fixes up to v0.3.68. See the
  [Quickstart](/argus-quickstart#4-prove-read-access-before-wiring-anything-else).

- **HTTP load: a stepped ramp that measures a limit** (v0.3.66): a new `HTTP Load` layer raises
  users step by step against one http target you allowed, stops at the first step that is not
  comfortable, and the Capacity page shows the limit in users. Update the executor before you list
  an http target under `load_allowed_targets`. See
  [HTTP load](/argus-tester-guide#http-load-a-stepped-ramp-v0366-or-later).
- **Three fixes in v0.3.66:** a chain scenario's `http` steps now send the run's `X-Correlation-Id`
  (see [Reading a red](/argus-tester-guide#reading-a-red)); native onboarding wires both agent
  folders to the router it started, even when another router holds the usual port; and a workspace
  account no longer sees a misleading "context was not found" line. See
  [Onboarding notes](/argus-tester-guide#onboarding-notes-v0363-or-later).
- **A connection that must fail is now a claim, and `argus calm import`** (v0.3.65):
  `- step <name>: unreachable` passes only when the connection could not be made, and
  `argus calm import` turns a CALM architecture into checks. Both need executor v0.3.65 or later
  for the claim. See [Connections that must fail](/argus-tester-guide#connections-that-must-fail-v0365-or-later)
  and [Checks from a CALM architecture](/argus-tester-guide#checks-from-a-calm-architecture-v0365-or-later).
- **Two fixes in v0.3.65:** an MCP check against a server that sends notifications before its
  result (on a `text/event-stream` answer) now judges the result, not the first notification. And
  `validate-config` no longer asks for `targets.mcp.base_url` for a chain check that also carries an
  `mcp` tag: it decides by the engine that runs the check, chain before mcp.
- **Clearer onboarding** (v0.3.63 and v0.3.65): credential files are created 0600, a full Docker
  address pool is named, and a workspace-bound token says it cannot onboard. See
  [Onboarding notes](/argus-tester-guide#onboarding-notes-v0363-or-later).
- **Load checks keep connections open, and the load record says why requests failed** (v0.3.63):
  see [Connections and the load record](/argus-tester-guide#connections-and-the-load-record-v0363-or-later).
- **A target that runs in no cluster** (v0.3.63): `outside_cluster: true`. Update the executor before
  you add the key. See
  [Several test targets](/argus-tester-guide#several-test-targets-v0352-or-later).
- **Logs and metrics survive a pod recreate on Kubernetes** (v0.3.62): the Loki and Pushgateway
  now keep their data on volumes, and `--obs-storage-class` picks the class. Existing instances get
  them when you onboard again or run `argus upgrade --apply`. See
  [Storage for logs and metrics](/argus-tester-guide#storage-for-logs-and-metrics-v0362-or-later).
- **`check_env`, `${INGESTION_URL}` and clearer onboarding errors** (v0.3.62): declare the names a
  check needs, use the base URL in a chain step, and read why a config was refused. See
  [Values a check uses](/argus-tester-guide#writing-a-scenario).
- **A target can be declared never load tested** (v0.3.60): `load_test: never`. Update the executor
  before you add the key. See
  [Several test targets](/argus-tester-guide#several-test-targets-v0352-or-later).
- **`argus validate-config --scenarios` reports the scenario writers' rules** (v0.3.59), and a
  load step the broker blocked is no longer flagged `generator_limited`. See
  [Writing a scenario](/argus-tester-guide#writing-a-scenario) and
  [Load testing](/argus-tester-guide#load-testing).
- **A blocked broker reads as what it is** (v0.3.55 and v0.3.56): the run fails with
  `blocked by broker: <reason>`. See [Load testing](/argus-tester-guide#load-testing).
- **A failed numeric claim shows the number** (v0.3.54): `failed_claims[].observed` holds the value
  the field held, not the saved-value placeholder. See [Running](/argus-tester-guide#running).
- **Comparing systems** (v0.3.57): see [Comparing systems](/argus-compare).
- **A new web app** (v0.3.53): five places, **Overview**, **Capacity**, **Runs**, **Checks** and
  **Proof**, one run drawer, and **Needs a person** items you file with `author_file_attention`.
  Hand-started runs can say what they are for with `intent`, `expect` and `note`. See
  [What the Argus app shows](/argus-tester-guide#what-the-argus-app-shows) and
  [Running](/argus-tester-guide#running).
- **A least-privilege AMQP load login, and metrics retention** (v0.3.53): `queues.load` sets the
  queue name prefix, and `observability.pushgateway.group_retention` limits how long a run's
  metrics stay. See [Load testing](/argus-tester-guide#load-testing) and
  [How long a run's metrics are kept](/argus-tester-guide#how-long-a-run39s-metrics-are-kept-v0353-or-later).
- **`argus doctor`** (v0.3.53): a working cloud tester no longer fails, and `sut-reachable` tells a
  fresh reading from a stale one. See the [Quickstart](/argus-quickstart#4-prove-read-access-before-wiring-anything-else).
- **Proof page** (v0.3.53): certified releases first, filters and search, and an **Anchored** filter
  on Runs. See [Ledger and certificates](/argus-ledger#for-people-the-proof-page).
- **AMQP load testing is open** (v0.3.52): a load run against a broker you list under
  `load_allowed_targets`. See [Load testing](/argus-tester-guide#load-testing).
- **`## LOAD` durations work again.** From v0.3.37 to v0.3.51 every load duration was ignored, so
  load numbers taken in that range are not measured: re-run them on v0.3.52. See
  [Load numbers taken before v0.3.52](/argus-tester-guide#load-numbers-taken-before-v0352).
- **Log queries take a whole correlation id** (v0.3.52), for every role. See
  [Reading a red](/argus-tester-guide#reading-a-red) and the
  [Builder guide](/argus-builder-guide#triage-blind).
- **Your own dashboard, several test targets, summary numbers** (v0.3.52): see
  [Configuring what your environment shows](/argus-tester-guide#configuring-what-your-environment-shows).
- **`argus preflight` checks Docker and host ports** on a Docker machine, and `--obs none`
  renders no observability (v0.3.52): see
  [Installing into a Kubernetes cluster](/argus-tester-guide#installing-into-a-kubernetes-cluster)
  and the [Quickstart](/argus-quickstart#4-prove-read-access-before-wiring-anything-else).
- **Reports and checks** (v0.3.51 and v0.3.52): `observed_status`, an exact HTTP `equals`, and the
  failed body check named for the tester. See [Running](/argus-tester-guide#running).
- **Install the CLI from a release** and the `argus doctor` fixes: see the
  [Quickstart](/argus-quickstart#1-get-the-argus-cli).
- **Where things moved in the web app** (v0.3.53): Proof was called Ledger. **Environments**,
  **API Tokens**, **My workspaces** and **Onboarding & setup** are in the **Settings** menu at the top
  right. Old links still open.

## Where to go next

- **Get an account** — sign up at [argus-dev.onedroid.ai](https://argus-dev.onedroid.ai) (e-mail,
  Google or Microsoft). It is the evaluation control plane: a test environment with no promise that
  data is kept, so keep production data out of it. The runner and CLI are open source at
  [github.com/OneDro1d/argus-runner](https://github.com/OneDro1d/argus-runner). Stuck at any step?
  `argus doctor` names the cause and prints the fix ([quickstart](/argus-quickstart)).
- **[Set up a tester and a builder](/argus-session-setup)** — the order to set the two sessions up
  in, and the tokens each one holds.
- **[Argus quickstart](/argus-quickstart)** — the CLI, the credentials, and the first read-only
  command to prove your setup before you trust anything else.
- **[Tester guide](/argus-tester-guide)** — write a scenario, run it, monitor a live system, and
  read a red.
- **[Builder guide](/argus-builder-guide)** — what you may call, what you cannot see and why,
  and how to read a redacted verdict.
- **[Argus on GitHub](/argus-github)**: install the GitHub app, link a repository, and every
  successful deployment runs your checks and puts the verdict on the commit.
- **[Comparing systems](/argus-compare)**: run one sealed set of checks against an old system and
  its rewrite, or two versions of one system, and read where their outputs differ.
- **[Ledger and certificates](/argus-ledger)** — certify a build, see every anchor on the Proof
  page, and check a certificate as a third party.
