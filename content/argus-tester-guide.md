---
title: Argus tester guide
nav: Tester guide
description: Write a scenario, enroll an execution plane, run it, monitor a live system, and read a red.
section: OneDroid Argus
order: 12
---

This is for whoever authors and runs Argus scenarios against a system — a person, or the test
agent in a two-agent loop. [What Argus is](/argus) covers the holdout — the separation that
this guide's other half, the [Builder guide](/argus-builder-guide), lives behind.
[Argus quickstart](/argus-quickstart) gets your CLI and tokens working; this page assumes both.
An app gets a tester and a builder session, and you are the first of them: [Set up a tester and a
builder](/argus-session-setup) has the order (tester first: enroll, run once by hand, turn the
schedule on; then the builder is wired with a runner id) and the token table.
If anything on this page refuses you, run `argus doctor --control-plane <url>` (CLI v0.3.45 or
later) before anything else: it names the cause and prints the fix.

## Your workspace

Everything you author and run is scoped to a **workspace** — one per system under test, in the
common case. Your **author token** (`ARGUS_CP_AUTHOR_TOKEN`) is bound to it: `argus cloud-list-workspaces` shows what you can
reach, and `argus cloud-switch-workspace` changes which one later commands act on.

A token bound to one workspace acts only inside that workspace. It cannot onboard or tear down an
instance. For that, use the workspace owner's sign-in or a token that covers all workspaces.

## Enrolling an instance

To see one real app taken through onboarding from start to finish, with its config and scenarios,
read [Onboarding examples](/argus-onboarding-examples).

An **instance** is one execution plane, running next to one system, identified by an
`instance_id`. Standing one up is an operator-level step — it needs somewhere to run the
execution plane (a compose stack, a container namespace, or a cluster namespace next to your
system) and, for a cloud-registered instance, a short-lived **enrollment token**:

```bash
argus cloud-enroll --control-plane "$ARGUS_CP_URL" --instance-id <instance-id> --token-dir <a-private-dir>
```

`--token-dir` is required: the token is written to `<a-private-dir>/<instance-id>.enrollment` and
is never printed. The enrollment token this mints is deliberately short-lived — it authorizes the execution
plane's *first* introduction to the control plane, nothing after. Once the instance is up,
check it the same way every time, because registered and reachable are different claims:

```bash
argus cloud-executor-status --control-plane "$ARGUS_CP_URL" --instance-id <instance-id>
```

`"registered": true` alone is not enough — an instance can register once and then be refused on
every later poll. Want both to be true before you trust anything else about the instance.

### Enroll by workspace id, and create a workspace from the CLI (v0.3.69 or later)

If your token covers all workspaces, name the workspace you are enrolling into with `--workspace`:

```bash
argus cloud-enroll --control-plane "$ARGUS_CP_URL" --workspace <workspace-id> --instance-id <instance-id> --token-dir <a-private-dir>
```

- The workspace must be one you own. The control plane checks that. If it cannot check, it does not
  mint a credential.
- A token that covers all workspaces has no workspace of its own, so `--workspace` is required with
  it. A session you signed in with is already bound to one workspace. If you name a different one,
  the call is refused: switch workspace first.
- A token bound to one workspace still cannot enroll an instance. See
  [Your workspace](#your-workspace).
- The credential is written to `<a-private-dir>/<instance-id>.enrollment`. It works once and expires
  after 15 minutes. It is never printed.

To make a new workspace without the website:

```bash
argus cloud-create-workspace --control-plane "$ARGUS_CP_URL" --name <name>
```

It needs your sign-in or a token that covers all workspaces. A token bound to one workspace is
refused. The control plane checks the name: a name that is not allowed, or that you already use for
another workspace, is refused. On success it prints `created`, the new `workspace_id` and the `name`.
Use that id with `cloud-enroll --workspace`.

### Onboarding notes (v0.3.63 or later)

- **Credential files are created 0600.** On the Docker (compose) path, `deploy/compose/env.<id>`,
  the secrets file and the identity key file used to be readable by every user on the machine. They
  are now created readable by you only, and tightened where they already exist. A kit you onboarded
  earlier is fixed only when it onboards again. Until then run
  `chmod 600 <kit>/deploy/compose/env.*`.
- **A workspace-bound token is refused with a plain message.** The first refused call says that
  such a token cannot onboard or tear down. Use the owner's sign-in or a token that covers all
  workspaces. See [Your workspace](#your-workspace).
- **Docker has no address range left (v0.3.65 or later).** Each Docker (compose) instance has its
  own network. At about the 31st on one machine, Docker answers "all predefined address pools have
  been fully subnetted". Onboarding now names that as the cause. It is not a problem with your
  system or your files. To free a range, run `docker network prune` (it removes networks no
  container uses), or give Docker a wider `default-address-pools` in its `daemon.json`, restart
  Docker and onboard again.
- **Native onboarding wires both agent folders to the router it started (v0.3.66 or later).** If
  another Argus router already holds 127.0.0.1:9765 (for example one you started by hand from an
  older kit), onboarding used to point the product folder at that one. Now one line names the other
  router (its pid and binary), says it was left running, and both folders are wired to the router
  this onboarding started. Step 9/9 lists every folder with the port its `.mcp.json` names, and says
  PARTIALLY SET if one points elsewhere. On an older kit, check that `product-agent/.mcp.json` and
  your scenarios folder's `.mcp.json` name the same port. Use the `argus` binary that came with the
  kit (or a newer one): with an older binary the router never reports its port, and native
  onboarding stops after 15 seconds with a warning that says so.
- **No "context was not found" line on a workspace account (v0.3.66 or later).** When the cluster
  does not let your account check for the PodMonitor CRD, onboarding includes the PodMonitor, says
  so once, and no longer prints a second, misleading "could not check kube-context … context was not
  found" line.

### Installing into a Kubernetes cluster

You do not need Docker for this. The execution plane runs as a pod in its own namespace, in
any cluster that can reach your system, and it talks to the control plane **outbound only**
over HTTPS. Nothing has to reach into your cluster. It does not have to run next to your
system either: an execution plane in one cluster can test an app hosted somewhere else, as
long as it can reach that app's endpoints.

You need `kubectl` access to create a namespace in that cluster, and the `argus` CLI.

**1. Check the cluster first.** This creates nothing, and it names the fix for anything missing:

```bash
argus preflight --tier <tier> --kube-context <your-kube-context> --control-plane "$ARGUS_CP_URL"
```

The tier picks the storage class for the results volume and how the observability services
are exposed. `argus preflight --tier` takes `aks`, `k3d` or `managed`; `argus render-k8s --tier`
takes those and `eks` and `gke` (`argus preflight --help` and `argus render-k8s --help` list them):

| Tier | Use it for | Storage class it uses |
|---|---|---|
| `k3d` | a local k3d cluster. Use it for kind and minikube too: it renders identically | `argus-rwx`, a shared class you install first (preflight says how) |
| `aks` | Azure Kubernetes Service | `azurefile-csi` |
| `managed` | any other cluster, including one you run yourself (k3s, kubeadm) | `local-path`, unless you pass `--storage-class` |
| `eks`, `gke` | Amazon EKS and Google GKE (`render-k8s` only) | the same as `managed` |

`kind`, `minikube` and `k3s` are **not** tiers. `render-k8s` refuses them before it writes
anything, and `preflight` reports the tier as blocking. The refusal says which tier to use
instead: `k3d` for kind and minikube, `managed` for k3s.

On a `managed` cluster, pass `--storage-class <a class your cluster has>` in step 3.
`kubectl get storageclass` lists them. ⚠️ Passing `--storage-class` on its own requests
ReadWriteMany. Most cloud block-storage classes only support ReadWriteOnce, so with one of
those also pass `--results-access-mode ReadWriteOnce`, or the volume never binds. ReadWriteOnce
limits the execution plane to one replica. That works, but the pod doesn't survive losing its
node.

Always pass a tier. An empty tier, or a class your cluster doesn't have, leaves the volume
unbound, and the pod waits for it forever.

**2. Mint the enrollment token.** From here to step 5 you have 15 minutes before the token
expires. If it does, nothing breaks: mint a new one and start again from here.

```bash
argus cloud-enroll --control-plane "$ARGUS_CP_URL" --instance-id <instance-id> --token-dir <a-private-dir>
```

The instance id becomes the namespace `argus-inst-<instance-id>`, so it must be a valid
Kubernetes name. `<system>-<tier>` works well.

**3. Render the manifests.** Run this as a small script, so the token goes from its file into
the environment and never appears on a command line:

```bash
#!/bin/sh
set -eu
export ARGUS_ENROLLMENT_TOKEN="$(cat <a-private-dir>/<instance-id>.enrollment)"
export ARGUS_RUNNER_TOKEN="$(python3 -c 'import secrets;print(secrets.token_hex(32))')"
export ARGUS_EXECUTOR_SECRET="$(python3 -c 'import secrets;print(secrets.token_hex(32))')"
export ARGUS_CP_URL=<your-argus-control-plane-url>
export ARGUS_WORKSPACE_ID=<your-workspace-id>

argus render-k8s --config <your-kit>/argus-config.yaml \
  --instance-id <instance-id> --sut-namespace <your-system-namespace> \
  --image <execution-plane-image> --tier <tier> --kube-context <your-kube-context> \
  --replicas 1 --out <out-dir>
```

On a `managed` cluster, add `--storage-class <class>`, plus `--results-access-mode ReadWriteOnce`
if that class needs it. `--kube-context` is recorded on the instance, so later updates target the
right cluster.

`ARGUS_RUNNER_TOKEN` and `ARGUS_EXECUTOR_SECRET` are the execution plane's own two local secrets,
not a person's token (see [the token table](/argus-session-setup#the-tokens)). They go only into
the Secret it renders.

Your control plane's operator gives you the execution-plane image. Name it by its release tag,
**`v<version>-slim`**, where `<version>` is the version your control plane recommends (the
**Environments** page (under **Settings**) shows it, and so does `min_recommended_version` in the
`author_get_executor_status` MCP tool). Never use the plain `:slim` tag: it moves, so an instance
installed from it has a version nobody can state, and the version checks and the Update button
cannot rank it.

These render options decide what else lands in your cluster:

| Option | Default | What it does |
|---|---|---|
| `--obs <mode>` | `bundled` | Where the execution plane's logs and metrics go: `bundled`, `adopt`, `export`, `shared` or `none`. `none` renders no observability objects at all, for an environment that already has its own; pair it with [your own dashboard link](#your-own-dashboard-link-v0352-or-later). On the Docker (compose) path `--obs none` also starts no shared observability stack (v0.3.52 or later), and from v0.3.62 it starts no Loki, promtail or Pushgateway for the instance either, and onboarding does not ask for `observability.grafana.public_url`. Pass the same `--obs` to `argus preflight`. |
| `--obs-storage-class <name>` | the tier's default | The storage class for the volumes that keep the execution plane's logs and metrics (v0.3.62 or later). See [Storage for logs and metrics](#storage-for-logs-and-metrics-v0362-or-later). |
| `--podmonitor auto\|on\|off` | `auto` | The PodMonitor object in `obs.yaml`. `auto` includes it only if the cluster has the Prometheus Operator's PodMonitor type (it checks, read-only, through `--kube-context`). Use `off` on a cluster without the Prometheus Operator, where `kubectl create` would otherwise fail on that object. |
| `--collect-sut-logs` | off | Also collect your system's own pod logs. Off by default, because those logs may carry user or agent content. When you turn it on, the render names the namespace it will read. |
| `--executor-cpu-request <quantity>` | `150m` | The CPU the execution plane's pod asks the node for (v0.3.75 or later; also on `onboard.sh` and `argus up`). `--executor-cpu` sets only the limit, so on a busy node a high limit alone does not stop the pod being starved: raise the request too. It takes the same quantities as `--executor-cpu` and is refused if it is not a quantity, is below `50m`, or is above the limit (`--executor-cpu`, else 1). Each autoscaler replica reserves the request, so the node pool needs that much unreserved CPU or the extra replica stays Pending. On the Docker (compose) tier it is ignored, with a note. |

**4. Create the objects. Use `create`, never `apply`:**

```bash
kubectl --context <your-kube-context> create -f <out-dir>/executor.yaml -f <out-dir>/obs.yaml
```

`executor.yaml` contains a Secret. `kubectl apply` copies a Secret's data into an annotation on
the object, so anyone who can read the object sees the value a second time.

⚠️ `executor.yaml` holds that Secret's values in plain text, and the render says so when it
writes the file. **Delete `executor.yaml` once `kubectl create` has succeeded, and never commit it.**

**5. Confirm it enrolled:**

```bash
argus cloud-executor-status --control-plane "$ARGUS_CP_URL" --instance-id <instance-id>
```

You want `"registered": true` **and** `"poll_accepted": true`. Once both are true, load your
scenarios and run them once by hand before you put them on a schedule.

**Adding a credential later.** When a new scenario needs a value the execution plane doesn't
have yet, set one key on its Secret without re-rendering. The value is read from standard input
only, never from a flag:

```bash
printf '%s' "$VALUE" | argus secrets set --key DB_PASSWORD --namespace argus-inst-<instance-id> \
  --kube-context <your-kube-context> --restart
argus secrets list --namespace argus-inst-<instance-id> --kube-context <your-kube-context>
```

If your kubeconfig is not the default one (for example `~/.config/argus/<app>.kubeconfig`), add
`--kubeconfig <path>` to both commands (v0.3.47 or later). It goes to every `kubectl` call they
make, and to the restart command they print. `export KUBECONFIG=...` does not last between an
agent's separate shell calls.

`secrets list` prints key names only. The execution plane reads its Secret when its pod starts,
so a new value does nothing until the pod restarts: `--restart` does that for you, and without it
the command prints the restart to run. ⚠️ The value is a **copy**. If your system rotates the
original, the copy goes stale without any warning: run `secrets set` again after every rotation.

**Updating.** A person always decides when an execution plane updates. On Kubernetes you press
**Update** on the **Settings → Environments** page, and the execution plane changes its own Deployment's image.
It can change that Deployment and nothing else in the namespace. Before it changes anything, it
checks that the cluster can pull the new image. The image it moves to is the recommended
`v<version>-slim` release. The copy-paste update command on that page is
for compose (Docker) installs only.

**Picking up a newer kit.** Update changes the image and nothing else. To bring the rest of a
Kubernetes instance up to date (config, environment, access rules), run `argus upgrade` with
the same flags and environment you rendered with (v0.3.48 or later):

```bash
argus upgrade --instance <instance-id> --config <argus-config.yaml> --tier <tier> \
  --sut-namespace <your-system-namespace> --kube-context <your-kube-context>
```

That is a dry run. It writes nothing and shows, object by object, what would change. Read it,
then add `--apply`: it creates what the newer kit adds and patches only the objects that differ.
It never removes anything, never touches a Secret's value, and leaves the executor image alone.
A change that restarts the executor pod is announced with a `=> POD RESTART:` line. With one
replica the executor has no pod while it rolls, and a run in flight is cut.

### Collecting pod logs through the Kubernetes API (v0.3.70 or later)

`--collect-sut-logs` has two ways to read your system's pod logs, picked with `--sut-logs-via`:

- **`node`** (the default, unchanged) renders promtail. It mounts the node's `/var/log/pods` and two
  more host paths as `hostPath` volumes and runs as a DaemonSet, and on a local tier it also binds a
  cluster-wide ClusterRole. Pod Security `baseline` refuses `hostPath`, and an account that is
  namespace-admin only cannot create the ClusterRole.
- **`api`** reads the logs through the Kubernetes API instead. Use it on a cluster that refuses the
  `node` way.

```bash
argus render-k8s ... --collect-sut-logs --sut-logs-via api --emit-sut-access-role --out <out-dir>
```

`api` renders, in `obs.yaml` and in place of promtail, a ServiceAccount `argus-sut-logs` and a
one-replica Deployment `sut-logs` that runs `argus collect-logs`. It has no `hostPath`, no
`hostNetwork`, no DaemonSet and nothing cluster-scoped. It follows each running container's log over
the Kubernetes API and ships the lines to the executor's Loki with the labels and the line text
promtail gives them. It renders in the same three modes as promtail: bundled, `export` to a hosted
Loki, and shared. `api` without `--collect-sut-logs` is refused by name, and so is any value but
`node` or `api`.

**The grant is the system owner's.** With `--emit-sut-access-role`, `sut-access-role.yaml` holds a
second Role and RoleBinding, `argus-sut-logs-read`, after the existing `argus-load-environment-read`.
Its rules are exactly `pods` get and list, and `pods/log` get, and its subject is the ServiceAccount
`argus-sut-logs` in the instance namespace. It lets Argus read every container's log lines of every
pod in that namespace. The owner of `--sut-namespace` applies it in their own namespace. Until they
do, the collector prints one JSON line a minute on its stderr naming the namespace and this command,
collects nothing, and keeps trying. No restart is needed once the Role exists.

**Pod Security.** The collector pod passes `baseline`. It does not pass `restricted`: the image runs as
root, and `runAsNonRoot` and `seccompProfile` are not set. It does set `allowPrivilegeEscalation: false`
and drops all capabilities.

**When no collector is rendered.** With `--obs adopt`, `--obs none` or `export` to BetterStack, no
collector is rendered at all, as with promtail. In `adopt` your own pipeline ships the logs. `render-k8s`
says so in one sentence on stderr, names the mode, and still exits `0`.

**What `api` does not do.**

- A container instance that crashed and was replaced before the collector saw it is not read, because
  the API serves the current instance only.
- It keeps no durable cursor. After the collector pod restarts, it resumes from five minutes back, not
  from where it stopped. Lines older than that, written while it was down, are not collected.
- When Loki refuses a batch for good (400, 413 or 422, after three tries), every entry in that push is
  dropped and counted, including the entries of other streams in the same push. The count is printed
  on stderr once a minute.
- Init and ephemeral containers are not followed.
- A line longer than 1 MiB is shipped cut there, and a line that is not valid UTF-8 is shipped with the
  replacement character in place of the bad bytes.
- It polls the pod list every five seconds, so a container's first seconds can be missed if it also
  dies within them.
- The log-field names are read as plain dotted paths. Promtail reads them as JMESPath expressions.

**Moving from `node` to `api`.** `argus upgrade --instance <id> ... --collect-sut-logs --sut-logs-via api --apply`
creates the collector and does not remove promtail, because `upgrade` never removes anything. Until
you delete promtail, every line is shipped twice. `upgrade` prints the three commands:

```bash
kubectl -n argus-inst-<id> delete daemonset/promtail
kubectl -n argus-inst-<id> delete configmap/promtail-config
kubectl -n argus-inst-<id> delete serviceaccount/promtail
```

Teardown of an instance deletes `deployment/sut-logs` and `serviceaccount/argus-sut-logs` beside the
promtail names. The Role the system owner applied is theirs: they delete it themselves to withdraw the
access.

### Storage for logs and metrics (v0.3.62 or later)

On Kubernetes, the Loki that holds the execution plane's logs keeps them on a volume called
`loki-data` (5Gi), and each Pushgateway saves its metrics to a volume called `pushgateway-data`
(1Gi). A pod that is deleted or recreated no longer takes the logs and metrics with it. The
Docker (compose) Loki has a named volume too. Run reports in the control plane were never
affected: they do not live in the pod.

- **The class.** On `--tier aks` the volumes use `managed-csi`. On every other tier they use your
  cluster's default storage class. `--obs-storage-class <name>` picks another one. It is a
  separate flag from `--storage-class`, which is the results volume. The flag works on
  `onboard.sh`, `argus up`, `argus render-k8s` and `argus render-obs-shared`. On the Docker tier
  there are no storage classes, and onboarding says the flag is ignored.
- **A class that is missing.** Onboarding refuses before it applies anything when the class you
  named is not in the cluster, or when the cluster has no default class. It lists the classes the
  cluster does have.
- **An instance you already run.** Run `onboard.sh` again, or `argus upgrade --apply`, to add the
  volumes. `argus update` does not add them. The change from the old in-pod storage loses the
  logs and metrics held in the pod at that moment, once.
- **A shared Loki that already exists** is not changed by onboarding again, and onboarding prints
  a note. To move it onto a volume, delete its Deployment and onboard again. That drops every
  tenant's logs once.
- **You cannot change a volume's class or size after it is bound.** Onboarding again with a
  different class is refused, and the message names both classes and the two ways out. The
  Pushgateway saves about once a minute, so a node crash can lose up to a minute of metrics.
- **Teardown** of an instance deletes its own namespace, `argus-inst-<instance-id>`.

### Reading an environment's shared Loki (v0.3.74 or later)

Some environments already ship every cluster's pod logs into ONE Loki. Their promtail labels only
`cluster`, `namespace`, `pod`, `container`, `node` and `app`, with no per-instance labels. To read
the system's logs from there instead of from a Loki of the instance's own, say which cluster the
instance runs on:

```yaml
observability:
  loki:
    url: http://loki.observability.svc:3100
    shared_cluster: cluster-a      # the shared promtail's `cluster` label for this cluster
```

The executor then selects lines with `{cluster="cluster-a", namespace="<the SUT namespace>"}`.
It works out `level`, `correlation_id` and the saga marker from each line when it queries,
for `logs` steps, `get_sagas`, `tail_logs` and the saga-presence check. In a `logs` step's
`labels`, `service` selects the container. `cluster` and `namespace` are refused, because the
instance's configuration already fixes them.

**Declare the line format.** Those fields exist only if the query can parse the system's lines.
The default parser is JSON. `log_format: logfmt` selects logfmt. For a system that logs plain
text, give `log_regex`: an RE2 expression with named groups, of which `level`, `correlation_id`
and `saga_marker` are read.

```yaml
    # 10:06:24.852569 main-engine WARN: [Tick] skipping duplicate ack
    log_regex: '^(?P<time>\S+) (?P<service>\S+) (?P<level>[A-Z]+): '
```

The level value is what the system writes: `labels: {level: WARN}`, not `warn`. When a `logs`
step that filters on such a field finds no line, OneDroid Argus asks Loki once how many lines the
window holds and how many the parser reads. If there are lines but none parsed, the step is
`error`, and the message gives the format and the line count, never a line's content. Otherwise
a `count == 0` claim would pass on lines the format cannot read.

**What `argus validate-config` refuses and warns about.** Observed with the v0.3.74 CLI:

- `log_regex` without `shared_cluster` is refused: *"observability.loki.log_regex is only read in
  shared-Loki mode (observability.loki.shared_cluster)"*. The pipelines an instance runs itself
  parse JSON and logfmt only, so the key would otherwise be ignored silently.
- A `log_regex` with no named group is refused: *"needs at least one named group"*.
- With `shared_cluster` set, the config is valid and two warnings are printed. First, a shared
  promtail drops lines above its per-node read rate, and OneDroid Argus cannot see a drop, so keep
  the system's log volume under that rate during a check. Second, it batches pushes, so a line
  reaches Loki seconds after it was logged. Keep a `logs` step's settle at 2 s or more, and use
  `poll` for a claim that a line exists.

A `logs` step whose selector finds no stream at all in its window is `error`, never a
`count == 0` pass. Not covered: the Grafana dashboards still filter by the per-instance labels,
so they show nothing for a shared-Loki instance.

## Configuring what your environment shows

Three optional blocks in `argus-config.yaml` change what the Argus app shows for your
environment. They need an execution plane on v0.3.52 or later: an older one ignores them, and the
Argus app shows nothing for them (one implicit test target, no summary numbers).
`observability.dashboard_link` sits under `observability:`. `test_targets` and `summary_metrics`
are **top-level** keys, beside `targets:`. Never put either inside `targets:`: that block is
checked strictly, and an older execution plane would refuse the whole config. A fourth setting,
the Pushgateway retention, is the last subsection and needs v0.3.53.

### Your own dashboard link (v0.3.52 or later)

If your environment already has dashboards (Grafana, Zabbix, Datadog, an internal page), say where
a run's dashboard lives. The control plane then renders a link for every run, past runs included,
with no re-run:

```yaml
observability:
  dashboard_link:
    template: "https://grafana.lab.example/d/shop?var-run={run_id}&from={from}&to={to}"
    label: "Open in Grafana"        # optional; default "Open dashboard"
```

The template may use `{run_id}`, `{correlation_id}` (the run's prefix, `tr-<run_id>`), `{instance}`,
`{target}`, `{from}` and `{to}` (epoch milliseconds: the run's start minus 5 minutes, and its finish
plus 5 minutes). Anything else in braces, a credential in the URL (`user:pass@host`), a `${VAR}`,
or a URL that is not `http` or `https` is refused when the config loads: a link is shown to
people, so it never carries a secret. With a template declared, a missing per-tier `public_url`
is no longer a warning. With neither a template nor a link from the run itself, the Argus app says
no dashboard is linked for that environment.

### Several test targets (v0.3.52 or later)

One instance can test more than one thing in the same environment, for example a live system and
its lab copy. Name them, and every run is stamped with the targets it tested:

```yaml
test_targets:
  - name: live                      # lower-case, unique; "unassigned" is reserved
    label: shop live
    namespace: shop                 # never used to dial anything; a load run reads its environment from it
    match: { scenario_prefixes: [NHB-], tags: [heartbeat] }
    load_test: never                # optional (v0.3.60 or later): never put this target under load
  - name: lab
    label: shop lab
    namespace: shop-lab
    match: { scenario_prefixes: [NLB-], tags: [lab] }
    dashboard_link_template: ""     # optional per-target override of the link above
```

At most 8 targets, each with a non-empty `match`. A check belongs to the first target (in file
order) whose `scenario_prefixes` match its id; failing that, to the first whose `tags` intersect
its tags; otherwise it is `unassigned`. Targets come from your declaration and the ids of the
checks that ran, never from anything your system says. A run is stamped when it ends; changing the
declaration later does not re-stamp past runs. With no `test_targets` there is one implicit target,
as before. This is not the connection `targets:` block (http, database, message_broker).

**A target that must never be loaded (v0.3.60 or later).** Add `load_test: never` to the entry of
a system you must not load, for example a live message bus. It is a guard, not a label:

- `argus validate-config` reports an error for a load check that belongs to that target. A load
  check is an AMQP Load check, or any check with a `## LOAD` section.
- The executor refuses to fire such a check, before it opens any connection. The check ends
  `error`, and its `Observed` line says `refused before firing` and `Nothing was sent.`
- The Capacity page says "<target> is not load tested, by declaration." instead of "not measured
  yet", and the Overview no longer lists the target as a gap.
- `never` is the only accepted value. Any other value is refused by name.

⚠️ **Upgrade the executor before you add the key.** An executor at v0.3.59 or older refuses the
whole config with `unknown key "load_test" under test_targets`. Take the key out again before you
roll an executor back.

**A target's own namespace (v0.3.60 or later).** A load run records the environment it ran
against. When its load checks belong to targets that declare a `namespace`, it reads that
namespace, not only the instance's one namespace. With no `namespace` declared, nothing changes.
With load checks in more than one namespace, nothing is read, and the reason says why: run one
target's load checks per run. The executor needs the same read Role in each target's namespace
that it has in the instance's namespace. Argus does not grant it. Render it with `argus
render-k8s --sut-namespace <that namespace> --emit-sut-access-role` and apply it yourself.

**A target that runs in no cluster (v0.3.63 or later).** Add `outside_cluster: true` to the entry of
a system that runs in no cluster, for example a hosted service:

```yaml
test_targets:
  - name: hosted
    label: hosted API
    outside_cluster: true           # optional (v0.3.63 or later); cannot be combined with namespace
    match: { scenario_prefixes: [HOS-] }
```

A run whose checks all belong to such targets asks Kubernetes nothing and says so. Before, it
reported `environment.captured: false` with a `forbidden` error. It cannot be combined with
`namespace` on the same target. ⚠️ **Upgrade the executor before you add the key.** An executor older
than v0.3.63 refuses the whole config.

From v0.3.75, such a run records its measurement of the system as `not_measured`, with
`not applicable: the target(s) … are declared outside the cluster`, instead of listing the
execution plane's own pods as the system under test; the version readings do the same. A run that
mixes these targets with in-cluster ones is measured as before. `argus render-k8s` takes no
`--sut-namespace` when every test target is outside the cluster. An executor whose
`--sut-namespace` is its own namespace no longer measures that namespace either: the record says
`not measured: the SUT namespace … is this executor's own namespace`.

### Summary numbers from your environment's own metrics (v0.3.52 or later)

A few named numbers, such as agents connected now or broker headroom, can reach the Argus app from
the metrics your environment already has. The executor reads them on its own clock and reports the
latest value of each. It never sends a series:

```yaml
summary_metrics:
  every: 5m                          # 1m to 60m; default 5m
  source:
    type: prometheus                 # or metrics_endpoint
    url: http://prometheus.example:9090   # no credential and no query string in the URL
    credential: ${METRICS_CREDENTIAL}     # optional: a ${VAR} for user:password, never a literal
  readings:                          # 1 to 12
    - name: agents_connected         # ^[a-z][a-z0-9_]{0,39}$, unique
      unit: agents
      query: sum(connected_agents)
      comfortable_limit: 400         # optional display aid, never a gate
```

A `prometheus` query must return one number. A `metrics_endpoint` query is a series name with an
optional `{label="value"}` matcher; matching samples are summed. A reading that could not be read
is reported as an error with no value, never as `0`, so "no agents" cannot be mistaken for "could
not ask". A value older than three intervals is marked stale. Only an author sees these numbers;
a builder token cannot read them. `argus validate-config` refuses a mistyped key inside the block
by name.

### How long a run's metrics are kept (v0.3.53 or later)

Every run pushes its `argus_*` metrics to the Pushgateway as its own group. The Pushgateway never
forgets a group by itself, so it grew without bound. From v0.3.53 the executor deletes its own
instance's older run groups after a retention window. It never deletes another instance's groups
or the run it just pushed. Prometheus keeps what it already scraped.

```yaml
observability:
  pushgateway:
    url: http://pushgateway:9091
    group_retention: 15m             # optional; a Go duration, 1m to 720h; 0 keeps every group for ever
```

Leave it out and the window is `15m`. A negative, unparseable or out-of-range value, or a
mistyped key under `observability.pushgateway`, is refused when the config loads. Keep the value
well above your Prometheus scrape interval. An older executor ignores the key and keeps every
group.

### Testing a system behind Clerk (v0.3.72 or later)

A system behind Clerk accepts a session token that lives about 60 seconds, so a static
`bearer_token` is stale before the first scenario ends. With `type: clerk_session` the executor mints
a session itself and sends the token where the static bearer token goes: `Authorization: Bearer
<token>` on every plain-HTTP scenario. The config holds only the **names** of two environment
variables. Their values come from the executor's secret (`argus secrets set --key CLERK_SECRET_KEY …`),
never from the file.

How the values reach the executor depends on where it runs (v0.3.78 or later):

- **Docker compose:** put them in the product folder's `.env`. Onboarding copies them to the executor.
- **Local k3d and managed Kubernetes:** only through `argus secrets set --key <NAME> … --restart`.
  A Clerk value in `.env` is ignored. Onboarding warns, and at its end it prints one
  `argus secrets set` line for each value. Run the lines, with the executor restarted after the last.

`argus secrets set` asks for the value with a hidden prompt when you run it in a terminal. It
shows `Value for <KEY>:` and nothing you type. An empty answer changes nothing. A value piped in on
stdin still works. Never write a Clerk variable name under `check_env`: it is refused when the config
loads.

```yaml
targets:
  http:
    base_url: http://api.example.svc:8080
  auth:                                    # the default for every plain-HTTP scenario
    type: clerk_session
    secret_key_env: CLERK_SECRET_KEY       # NAME of the variable holding the Clerk secret key
    user_id_env: CLERK_TEST_USER_ID        # NAME of the variable holding the Clerk user id
    jwt_template: argus-test               # optional: a Clerk JWT template (longer-lived, custom claims)
    # allow_clerk_session_on_prod: true    # optional, default false: see "Production" below
  http_targets:
    admin:
      base_url: http://admin.example.svc:8080
      auth:                                # a named target's own auth wins for scenarios that select it
        type: clerk_session
        secret_key_env: CLERK_SECRET_KEY
        user_id_env: CLERK_ADMIN_USER_ID
```

- **Use a dedicated test user.** A minted session is a real login as that user. Never use a person's
  own account.
- **One block, one answer.** `bearer_token` and `clerk_session` are two answers to one header, and a
  block takes one. A named target may also carry `auth: {type: bearer, bearer_token: ${VAR}}`. An
  `auth:` on the plain `targets.http` slot is refused: its credentials are `targets.auth`.
- **What is minted, and when.** At the first scenario that needs it, once per run per identity. Before
  each scenario the executor checks the token and mints a fresh one on the same session when less than
  15 seconds, or a quarter of its life, is left. A stepped HTTP load ramp checks before each step. When
  the run ends, also after an error or a cancel, the session is revoked.
- **Your own `Authorization` wins.** A scenario whose TRIGGER sets an `Authorization:` header (a
  different token, or an empty line to send none for a permission check) keeps it, and no session is
  minted for that scenario.
- **Chain steps do not send the default auth**, and never did. A request that must carry the session
  identity belongs in a plain-HTTP scenario, or the chain step names an identity (see
  "Named sign-in identities" below).
- **Production.** Because the session is a real login, `argus validate-config` and a run refuse
  `clerk_session` on an instance that looks like production: a `prod`, `production`, `prd` or `shared`
  segment in an `http` `base_url` the block covers, or a Clerk key that starts with `sk_live_`. The
  refusal names `allow_clerk_session_on_prod`; setting it to `true` next to the type is the explicit
  opt-in. The default is `false`.
- **When it fails.** A refused session or token (for example `clerk_session: could not create a
  session: HTTP 401`) makes every affected scenario `error`, never `failed`, and nothing is sent to your
  system. The message names a stage and a status, never a key or a token. `argus validate-config` also
  refuses a missing `secret_key_env` or `user_id_env`, a value written where a name belongs, and a
  variable that is unset.
- **Limits.** The token is checked per scenario (per step in a ramp), not per request inside one JMeter
  plan. A single scenario or load step that runs longer than the token lives sends an expired token and
  gets 401s: use a `jwt_template` with a longer lifetime. A killed executor cannot revoke its session,
  which then ends on Clerk's own timer.
- **Older executors.** An executor older than v0.3.72 refuses a config with `clerk_session`, or with a
  named target's `auth:`, by name when it loads the config. Update the executor first.
- **Before v0.3.78.** `type: clerk_session` asked Clerk for the token and Clerk
  answered `415`, so every check that used it ended `error`. From v0.3.78 the request sends
  `Content-Type: application/json` and body `{}`, and the token is issued.

#### Named sign-in identities (v0.3.78 or later)

A check that must act as a signed-in user names that user. Declare the user once, under a top-level
`identities:` block, beside `targets:` and never under it. The check writes `${identity.<name>}` where
the application wants the token. The run signs the user in and fills in a fresh token at each use.
Update the executor first: an older executor ignores `identities:`, and the check never fills the
token.

```yaml
identities:
  tester_a:
    type: clerk_session_frontend           # or clerk_session
    secret_key_env: CLERK_SECRET_KEY       # NAME of the variable holding the Clerk secret key
    user_id_env: CLERK_USER_A             # NAME of the variable holding the Clerk user id
    origin: http://localhost:3000          # the address of the app the token is made for
```

A chain `http` step then sends the token, for example as a cookie:

```json
{"steps":[
  {"type":"http","name":"list","method":"GET","url":"${INGESTION_URL}/api/items",
   "headers":{"Cookie":"__session=${identity.tester_a}"}}
]}
```

- **Two types.** `clerk_session` makes a session through Clerk's Backend API, as the block above does.
  `clerk_session_frontend` signs in through Clerk's Frontend API, the way a browser does. It needs
  an `origin`, and it works with Clerk **development** instances only. A key that does not start with
  `sk_test_` is refused when the config loads, and there is no opt-in.
- **Names, never values.** `secret_key_env` and `user_id_env` hold variable names. A value written
  where a name belongs is refused, and the refusal does not print it.
- **Where it is filled.** In a chain `http` step's own `headers` and `body`, on every attempt, and in a
  single-request check's own headers, its `Authorization` line and its TRIGGER body.
- **Where it is refused.** Everywhere else, with one sentence that names the place: a URL, a chain's
  TRIGGER headers, a chain step that is not `http`, a path, a check with `## LOAD`, a Message Flow
  check, `## VERIFY` and `## CLEANUP`. A name that is not declared under `identities:` is refused too.
- **Every Clerk user signs in before each run.** Every Clerk value of every Clerk user in the config
  must be set, also for a user no selected check uses. Then every Clerk user signs in. Each user gets
  up to 3 attempts, with waits of 2 s and 5 s. If a value is missing or a user cannot sign in, the whole
  run stops before its first check and nothing is sent. One message lists every missing value and every
  user that failed. During the run, a failing sign-in is retried up to 3 times per user for each
  check. If it still fails, only that check ends `error`.
- **Unset Clerk values.** `argus validate-config` lists them under `clerk_values_unset`, and a config
  with any is not valid. Add `--clerk-values-later` to list them without counting them, when the
  values will reach the executor after onboarding. `argus doctor` gives them their own line.
  `argus upgrade --apply` prints the `argus secrets set` lines.
- **Limits.** `clerk_session_frontend` does not support production Clerk instances. A token is not
  filled in a URL, in a load check, or in a chain step that is not `http`.

## Writing a scenario

A scenario is one Markdown file, one contract, in a fixed shape:

```markdown
# Scenario: <one line — what healthy looks like>

## Metadata
- **ID**: HTTP-001
- **Layer**: HTTP Ingestion
- **Tags**: http, smoke

## TRIGGER
GET `<the endpoint, from your execution plane's network vantage>`

## VERIFY
N/A — the HTTP layer judges the response directly.

## EXPECT

### Runnable
- status=200
- body contains ready

## TIMEOUT
10s

## CLEANUP
N/A — read-only.
```

**Probe the endpoint yourself before writing its `EXPECT`.** Write down what you actually got,
from the vantage your execution plane has — not your laptop's. A scenario that asserts against
what you assumed the response would be, rather than what it is, is the most common kind of red
that turns out to be the scenario's fault, not the system's.

Every scenario declares a **layer** — HTTP ingestion, message flow, database state, external
delivery, error paths, rate limiting, or permissions — and only the layers your scenarios
actually use need a target configured. An HTTP-and-database system with no message bus is a
complete, ordinary thing to test.

In an HTTP body check, `equals` is exact from v0.3.51: `currentPage equals 1` no longer passes on
`10`, and an operator Argus does not know fails the check instead of passing it. On v0.3.50 and
earlier `equals` was checked as "contains".

**Values a check uses (v0.3.62 or later).**

- **`${INGESTION_URL}` in a chain `http` step.** A step whose `url` starts with `${INGESTION_URL}`
  takes the scheme, host and port of `targets.http.base_url`. The path of `base_url` is not
  added. The marker wins over an environment variable of the same name. Any other `${NAME}` in a
  chain `url` that has no value fails the step at preflight and names it. A chain cannot pick a
  named `http_targets` entry, so for another host write the full url.
- **`check_env` declares the names a check needs.** A password that appears only inside a check
  (an HTTP body, a step header) is not in any field Argus scans for secrets. List its name in a
  **top-level** list in `argus-config.yaml`, beside `targets:` and never under it:

  ```yaml
  check_env:
    - SOME_PASSWORD        # the check writes ${SOME_PASSWORD}; the value stays in your .env
  ```

  Names only, never values: an entry that is not a variable name is refused without being printed
  back. Names that would change how the executor itself runs are refused too (`ARGUS_*`, `LD_*`,
  `KUBERNETES_*`, `PATH`, the proxy variables and others). You can list up to 64. The names reach
  the executor with the credentials, and `argus secrets set --key SOME_PASSWORD` rotates a value
  later. A value you declare is removed from recorded outputs the way a credential is. A name that
  is missing or empty in your `.env` stops onboarding and fails `validate-config`. ⚠️ `check_env`
  decides what is **delivered**, not what a check may use: any name set in the executor's
  environment is substituted into a check, declared or not. An executor older than v0.3.62
  ignores the key, so update the executor first, or `${SOME_PASSWORD}` reaches your system as
  literal text.
- **A value filled into a chain spec is data.** A quote, a backslash or a newline in it arrives
  byte for byte and cannot add a key to the request.

Author with the dedicated tools, not by hand-editing files on disk: `propose-scenario` turns
plain English into a draft, `validate-scenario --file <draft.md>` checks its shape before
anything is written, and `write-scenario --file <draft.md> --path <ID>-<slug>.md` validates
again and commits it to the catalog — the catalog, not a local folder, is the source of truth
for what your scenario set *is*.

`argus validate-config --scenarios <dir>` also reports every rule the scenario writers enforce
(v0.3.59 or later). It used to apply two of them, so it said `valid: true` for a file the
control plane then refused on write, for example `## TIMEOUT 60s` on an HTTP Ingestion check,
where the ceiling is 30 s. Each such problem is now a warning that names the file and the line
and says a scenario write will refuse the file. `valid` does not change, and a problem that is
already an error is not repeated as a warning.

```bash
argus list-scenarios
argus read-scenario --scenario HTTP-001
```

`read-scenario` and `list-scenarios` are author-scoped — they refuse with `not permitted for
the product scope` on a runner token, naming exactly which token they need
(`ARGUS_EXECUTOR_SECRET`, formerly `ARGUS_AUTHOR_TOKEN`). That refusal is the holdout enforcing itself on the tester's own tools,
not just the builder's.

## Running

```bash
argus run --config <your-argus-config.yaml>
```

or, against an already-enrolled instance, request a run and poll its status until it's
terminal. However you run it, the report tells you what was actually checked:

```bash
argus get-report
```

Each scenario in the report carries `assertions_enforced` — what was actually checked, not
just what you intended — and, on a fail, `failure.observed`: the real value that didn't match.
**Check `assertions_enforced` after any change to a scenario.** It is how you know a re-run
actually picked up your edit rather than replaying a stale copy.

A status-only check shows `assertions_enforced` count `0`, which is not "nothing was checked".
From v0.3.51 the report also carries `observed_status`, the HTTP status the system returned (when
several requests fired it also carries `observed_status_codes`, each distinct code once), for
both the tester and the builder. And when an HTTP check fails on a body bullet, the tester's report
names which one in `failure.failed_body_check` (v0.3.52 or later): the bullet's number and its text
as you wrote it. If several bullets would fail, it names the first. A builder's report never
carries it, because the bullet holds the expected value.

When a step in a chain fails on its claims, it carries `failed_claims` (v0.3.49 or later):
each claim that did not hold, as written, with the value the system showed on the step's last
attempt. Only an author sees it. A numeric claim may compare against a value an earlier step
saved (`body has messages > ${saved.n}`), and `save` accepts a regex for a text body. From v0.3.54
a failed numeric claim that compares against a saved value shows the number the field held in
`failed_claims[].observed`. Before, it showed the placeholder, and a saved `5` could turn an
observed `15` into `1${saved.acks}`. The verdict was always right. Every other saved value is
still hidden from reports, and a claim that is not numeric (such as `contains ${saved.token}`)
still shows the placeholder. The `scenario-author` skill that ships with Argus has the details.

### Fault steps (v0.3.69 or later)

A `fault` step makes the system under test fail while a chain scenario runs. It can stop, start or
scale a Deployment, wait for it to be ready, or delay, cut or truncate one connection. Argus puts
everything back, and the report and the certificate say what was done.

Nothing can be faulted unless an operator lists it. With no `fault_allowed_targets` block in
`argus-config.yaml`, no fault step can run.

**The actions.** Set `op` on the step:

| `op` | What it does | Keys |
|---|---|---|
| `stop` | scales a Deployment to 0 | `deployment` |
| `start` | returns a Deployment you stopped earlier in the chain to its old count | `deployment`, optional `replicas` |
| `scale` | sets the replica count (1 to 10) | `deployment`, `replicas` |
| `wait_ready` | waits until the Deployment's pods are ready (default 120s, at most 600s) | `deployment`, optional `timeout` |
| `delay` | adds latency to a link (1 to 60000 ms) | `link`, `latency_ms`, optional `jitter_ms` |
| `drop` | disables the link | `link` |
| `truncate` | cuts the data on a link after a number of bytes (1 to 1048576) | `link`, `bytes` |
| `restore` | undoes every fault still active | none |

A step names a Deployment or a link by the name the operator listed, never a namespace or a URL. A
fault step takes no claim in `## EXPECT`: put the claim on the step that observes the effect. It
cannot carry `poll` or `save`.

One small scenario. It stops the API, checks the tool fails, starts the API, waits for it, slows the
link, checks the tool again, and restores:

```json
{"steps":[
  {"type":"fault","name":"stop-api","op":"stop","deployment":"trades"},
  {"type":"mcp","name":"search-down","tool":"search_trades","args":{"query":"x"}},
  {"type":"fault","name":"api-back","op":"start","deployment":"trades"},
  {"type":"fault","name":"api-ready","op":"wait_ready","deployment":"trades","timeout":"120s"},
  {"type":"fault","name":"slow-link","op":"delay","link":"mcp-to-trades","latency_ms":5000},
  {"type":"mcp","name":"search-slow","tool":"search_trades","args":{"query":"x"}},
  {"type":"fault","name":"heal","op":"restore"}
]}
```

`wait_ready` waits for the pods. To wait until an HTTP health URL answers again, use an `http` step
with `poll` instead. A restart is `stop` then `start`.

**Every fault is undone.** Argus writes the undo to the executor's results volume before it applies
the fault. If it cannot write the undo, it does not apply the fault. Then:

- When the chain ends, on every path (pass, fail, error, timeout or a crash in a step), every active
  fault is undone, newest first, before the result is returned.
- If the executor dies mid-run, the next executor undoes whatever is pending before it takes new work.
- Two runs cannot fault the same Deployment or proxy at once. The second is refused.
- A failed undo does not change the verdict. It shows as `restore_outcome: "failed"` on the fault
  record and as `FAULT NOT RESTORED` on the scenario's line and in the executor log. The undo stays
  recorded and is tried again when the executor next starts.

**The operator allowlist.** In `argus-config.yaml`, at the top level beside `targets:` (not under it):

```yaml
fault_allowed_targets:
  deployments:
    trades: {namespace: calm-demo}
    trades-mcp-server: {namespace: calm-demo}
  links:
    mcp-to-trades: {toxiproxy_api: "http://toxiproxy.calm-demo:8474", proxy: trades}
```

- A deployment entry's name is the Deployment's own name. Its namespace is required.
- A link entry gives the address of a Toxiproxy API and the name of a proxy in it.
- A namespace or address with `prod`, `production`, `prd` or `shared` as a segment is refused when the
  config loads, so `argus validate-config` catches it. The refusal names the entry, not the address.
- A scenario that names something not listed is refused before its first step runs, and nothing is
  applied.

**Link faults need a Toxiproxy.** Argus does not install one and does not rewire your system. You put a
[Toxiproxy](https://github.com/Shopify/toxiproxy) between the caller and the callee, point the caller
at the proxy's listen address and the proxy at the real upstream. The Toxiproxy API has no
authentication, so keep it inside the cluster and reachable only from the executor. Argus names each
toxic it adds `argus-<correlation id>-<n>` and removes only those. Your own toxics are not touched.
`drop` disables the proxy and enables it again only if it was enabled before.

**Deployment faults need a Kubernetes permission.** The executor's ServiceAccount needs, in the
namespace of each listed Deployment, `get` and `patch` on `deployments/scale` and `get` on
`deployments`. Limit the Role to the listed Deployments with `resourceNames`:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata: {name: argus-fault, namespace: calm-demo}
rules:
  - apiGroups: ["apps"]
    resources: ["deployments/scale"]
    resourceNames: ["trades", "trades-mcp-server"]
    verbs: ["get", "patch"]
  - apiGroups: ["apps"]
    resources: ["deployments"]
    resourceNames: ["trades", "trades-mcp-server"]
    verbs: ["get"]
```

Bind it to the executor's ServiceAccount with a RoleBinding. A step the Role does not allow fails
with "forbidden". The undo needs the same permission, so a missing grant also shows as a failed
restore.

**What the report and the certificate say.** A run that applied faults lists them on the scenario's
result: the step, the action, the target, the settings, when it was applied, when it was undone and
whether the undo worked. A link fault also says `toxiproxy: true`. A certificate for such a run has
format `argus-certificate/v4` and must list the faults. A run without faults gets the certificate it
always got.

**Limits you should know.**

- The check that a target is not a production system matches names. A production namespace without
  `prod`, `production`, `prd` or `shared` in its name passes it. Two things still stand in the way:
  you must list the Deployment in `fault_allowed_targets`, and you must grant the executor the
  permission to scale it.
- A failed restore is recorded and shown, and tried again at the next executor start. It does not
  raise an alert yet.
- A fault started from the `run-direct` CLI is undone at the end of its chain. If the process crashes,
  the undo runs only when an executor next starts.

It needs an executor at v0.3.69 or later, and a control plane that accepts results that carry faults.
Update the executor first.

### More claim forms for chain steps (v0.3.70 or later)

These claim forms judge an `http` or `mcp` chain step, an `mcp` scenario, and the body of an `amqp`
`consume` step. Write each as a `- step <name>: …` bullet under `### Runnable`.

| To say | Write | Holds when |
|---|---|---|
| this amount is that number | `body has total == 42` | the field, read as a number, equals it. `1`, `1.0` and `1e0` are one value. |
| within a tolerance | `body has total within 2% of ${saved.n}` or `body has total within 0.5 of 42` | the distance from the number is at most the tolerance. `N%` is relative to the number. A number of 0 with `%` holds only at exactly 0. An absent or non-numeric field fails. |
| the answer lacks a word | `body not contains error` or `body not matching <regex>` | the answer text does not contain the value, or the regex does not match. |
| a field lacks a value | `body has status not equals failed` (also `not containing` and `not matching`) | the field is there and its value does not equal, contain or match. |
| a field is not there | `body has no secret` | the answer is JSON and the path does not resolve, or is null. |
| every row satisfies a claim | `body every rows has status not equals failed` | every element of the list at the path satisfies the claim. `$` is the whole answer. |
| the step answered quickly | `elapsed < 500ms` | the step's one request took less than the bound. |

- **`==` and `within` keep every digit**, also above 2^53, so a long amount is compared as written.
- **A negative on a field never passes because the field is missing.** `not equals`, `not containing`
  and `not matching` fail on an absent field and on an answer that is not JSON. `body has no <field>`
  is the form that asks for absence, and it fails on an answer that is not JSON.
- **`every` over an empty list holds**, because no element breaks the claim. When the list must not be
  empty, add a claim that it has a first element, such as `body has rows.0`. A miss names the index of
  the first element that broke the claim.
- **`elapsed` is for an `http` step.** Write `elapsed < 500ms` or `elapsed <= 500ms`; `<N> ms` and
  `<N>s` are accepted too. N is a positive whole number, at most 600000 ms. It times the step's one
  request, from just before it is sent to the moment the whole response body has been read. With
  `poll` it judges the last attempt, not the poll's total. It is refused beside `unreachable` on the
  same step. A miss is `failed`, not `error`, and is not reported as a timeout. Every `http` step that
  got a response records `elapsed_ms` in the report.
- **A plain `http` scenario run by JMeter refuses every one of these forms** when it is written. Use a
  chain with one `http` step.
- **They need an executor at v0.3.70 or later.** An older executor refuses the bullet by name before
  any step runs, so the check reads `error`, never a false green. Update the executor first.

### Running counts in run status (v0.3.70 or later)

While a run is `running`, `author_get_run_status` shows the counts so far in `tallies`, and `planned`,
the number of checks the run selected. The counts come from the executor's last heartbeat, which it
sends every 30 seconds. Read them as progress, not as a result: a check that passed can still be marked
degraded when the run ends.

- It needs an executor at v0.3.70 or later. An older executor shows zeros until the end.
- A run started with `argus run` from the CLI still reports zeros while it is going.
- A builder sees no counts for a run that is going.

### Save a JSON value and send it in a later step (v0.3.70 or later)

The usual `save` keeps a scalar as text. An object or a list is refused, and a number passes through a
float, so a long id can change. To keep a value as JSON, save it with `json`:

```json
{"steps":[
  {"type":"http","name":"read","method":"GET","url":"${APP_URL}/items/1","save":{"res":{"json":"resource"}}},
  {"type":"http","name":"send","method":"POST","url":"${APP_URL}/items","body":{"update":"${saved.res}"}}
]}
```

`"save": {"res": {"json": "resource"}}` saves the value at the path exactly as written, in compact
form: an object, a list, a string with its quotes, a number with every digit, `true`, `false` or
`null`. `{"json": "$"}` saves the whole response.

A later step places the value as a whole JSON value in its `body` (`http`) or `args` (`mcp`). Write
the reference as the string it replaces, as in `"update": "${saved.res}"`. At run time the quotes go
with the reference and the value arrives unquoted, as a nested object or list. A text-saved variable
beside it is still escaped text.

- A JSON-saved variable is refused, by name, in a `url`, in a header and in any claim. Save a scalar
  with the string form for those.
- One variable has one kind. Saving it as text in one step and with `json` in another is refused.
- A saved value over 65536 bytes fails the step, naming the variable.
- If the body or args are no longer JSON after binding (the reference sat inside a longer string), the
  step is not sent and reads `not-measured`, naming the variable.
- The value is hidden from reports like any saved value, and a body that carries it is judged by the
  money guard as it is really sent.
- It needs an executor at v0.3.70 or later. An older executor refuses the step by name before any
  step runs.

### A database step (v0.3.70 or later)

A `db` step lets a chain look at the system's database between steps: send a request, then read the
row. It runs one read-only `SELECT` against a PostgreSQL target in `argus-config.yaml`, and the usual
`body …` claims judge the result. It needs an executor at v0.3.70 or later. An older executor refuses
the whole chain by name before its first step fires.

```json
{"steps":[
  {"type":"http","name":"place","method":"POST","url":"${INGESTION_URL}/orders","body":{"sku":"A-1"},"save":{"oid":"id"}},
  {"type":"db","name":"row","query":"SELECT status, total FROM orders WHERE id = $1","params":["${saved.oid}"],
   "timeout":"5s","poll":{"timeout":"30s","interval":"2s"}}
]}
```

```
- step place: status=201
- step row: body has row_count == 1
- step row: body has rows.0.status equals PAID
```

| Key | Meaning |
|---|---|
| `query` | Required. One statement that begins with `SELECT` or `WITH`, with a `FROM`. No second statement, and no `INSERT`, `UPDATE`, `DELETE`, `MERGE`, `TRUNCATE`, `DROP`, `ALTER`, `CREATE` or `GRANT` outside a literal or comment. `${cid}`, `${cid8}` and `${correlation_id}` are filled in. `${saved.<var>}` in the query text is refused. |
| `params` | A JSON array of strings, sent as bind parameters `$1…$n`. The server casts them, so `"42"` fits an integer column. The query must use exactly `$1…$n`. A parameter may carry `${saved.<var>}` (a text-saved variable) and `${correlation_id}`. |
| `target` | A name under `targets.database_targets`. Without it the step uses `targets.database`. |
| `timeout` | A Go duration, default `5s`, at most `30s`: the statement timeout and the client deadline. |
| `max_rows` | Default 100, 1 to 1000. The step reads at most `max_rows + 1` rows. More than `max_rows` is an `error`, not a pass on part of the answer: add a `LIMIT`, narrow the `WHERE` or select `count(*)`. |
| `save`, `poll`, `always` | As on an `http` step. A `poll` needs a claim, and its `interval` may not be under `1s`. |

**The claims** judge one document, `{"row_count": <n>, "rows": [{"<column>": <value>, …}, …]}`. A dotted
path indexes a row (`rows.0.status`), and `body every rows has status not equals FAILED` judges every
row. Integers and `numeric` values keep every digit, `NULL` is `null`, timestamps are RFC 3339 strings
in UTC, and `json` and `jsonb` columns are the JSON value itself. A step needs at least one `body …`
claim; the smallest is `body has row_count >= 1`. `status=`, `elapsed`, `unreachable` and `broker …`
are refused on it.

**Outcomes.**

- The claims hold: `passed`. They miss: `failed`, with `failed_claims` for the author. A builder sees
  the row count only, never a claimed value, a row value or the query.
- The server refuses the statement (unknown table, permission denied, statement timeout, a write):
  `failed`, never "no rows", and a poll does not retry it. A builder sees the SQLSTATE only. The
  author reads the server's own message in `body_excerpt`, with credentials and saved values removed.
- It cannot connect, authentication is refused, or the deadline passed: `error`. A poll does not
  retry it, and the chain stops there.

**Read-only, three times.** The authoring check and the executor's preflight refuse a query that
could write. The executor then runs it inside `BEGIN READ ONLY` and always rolls back, so PostgreSQL
itself refuses a write that got past the first two. The real guarantee is the role: point the target
at a read-only role. A read-only transaction stops writes to tables and sequences. It does not stop a
function with an effect outside the data, such as `pg_terminate_backend`, `pg_cancel_backend`, an
advisory lock or a session `set_config`. Whether the role may call those is a grant on the database,
and Argus cannot see it in a `SELECT`.

**Limits.**

- PostgreSQL only. The target's `jdbc_url` must be `jdbc:postgresql://host[:port]/db`. Of its URL
  parameters only `sslmode`, `ssl`, `currentSchema` and `ApplicationName` are read, and any other is
  refused by name. Credentials come from the target's `username` and `password`, never from the URL.
- The whole document is capped at 1 MiB; over it is an `error`.
- On an instance that declares `money_handling`, a chain with a `db` step is refused unless the owner
  lists it. See [Allow entries for every engine](#allow-entries-for-every-engine-v0370-or-later).
- In a [comparison](/argus-compare) a chain with a `db` step still runs and its claims still judge,
  but the rows are not recorded or compared, and a `**Steps**` entry cannot name the step.

### A logs step (v0.3.70 or later)

A `logs` step lets a chain look at the system's logs between steps: "after this request the service
logged X" or "nothing logged an error for this run". It asks the Loki that the executor is configured
with, and the usual `body …` claims judge the answer. It needs an executor at v0.3.70 or later. An
older executor refuses the whole chain by name before its first step fires.

```json
{"steps":[
  {"type":"http","name":"place","method":"POST","url":"${INGESTION_URL}/orders","body":{"sku":"A-1"},"save":{"oid":"id"}},
  {"type":"logs","name":"logged","scope":"correlation","contains":"order ${saved.oid} accepted","poll":{"timeout":"30s","interval":"2s"}},
  {"type":"logs","name":"quiet","scope":"correlation","matching":"level=(error|fatal)"}
]}
```

```
- step place: status=201
- step logged: body has count >= 1
- step quiet: body has count == 0
```

| Key | Meaning |
|---|---|
| `scope` | Required. `correlation`: the lines that carry this scenario's correlation id, in every stream except the observability plane's own. `source`: the lines of the streams `labels` select. |
| `labels` | `source` only, at least one. A JSON object of label name to a literal value, matched by equality. No regex and no negation. |
| `contains` | A literal line filter. `${cid}`, `${correlation_id}` and `${saved.<var>}` (a text-saved variable) are filled in, always as a quoted literal. |
| `matching` | An RE2 line filter, written as a literal pattern with no `${…}`. |
| `window` | A Go duration, at most `1h`: how far back from the moment of the query to look. The default is back to one minute before the chain started. |
| `settle` | A Go duration, default `2s`, at most `60s`: waited before the first query. |
| `save`, `poll`, `always` | As on an `http` step. A `poll` interval may not be under `1s`. |

A `source` step needs at least one of `contains` and `matching`, because a step may not count a whole
stream. If you set both, a line must satisfy both.

**The claims** judge one document, `{"count": <n>, "lines": ["<line>", …]}`. `count` is the number of
matching lines, and `lines` holds the first 20 in time order, each cut at 2048 bytes. Use
`body has count >= 1` for a line that exists, `body has count == 0` for none, `body has count <= 3`,
or `body has lines.0 containing …`. A step needs at least one `body …` claim. `status=`, `elapsed`,
`unreachable` and `broker …` are refused on it.

**Settle.** A log line is shipped after the request that caused it returns. `settle` is what stands
between "the line does not exist" and "the line has not arrived yet". If the line can take longer,
add a `poll`: a `count == 0` claim passes on the first attempt that sees no line.

**Outcomes.**

- The claims hold: `passed`. They miss: `failed`, with `failed_claims` for the author. A builder sees
  the count only, never a line, a claimed value, `contains` or `matching`.
- Loki is unreachable, answers with an error, or answers with something that cannot be read: `error`.
  An unreachable log store never makes `count == 0` hold, and a poll does not retry it.
- The query asks for at most 2000 lines. A read that returns 2000 may have been cut by Loki, so the
  step is an `error` that tells you to narrow `contains`, `matching` or `window`. A count is never a
  silent lower bound.
- Each kept line has credentials and tokens removed first, and reaches an author only.

**Limits.**

- It reads Loki only. A scenario cannot name a URL: the step reads the Loki that the executor was
  started with. The chain is refused before any step runs when the executor has none (`--obs none`)
  and when the config selects BetterStack.
- The system's own pod logs are in that Loki only if they are collected. See
  [Collecting pod logs through the Kubernetes API](#collecting-pod-logs-through-the-kubernetes-api-v0370-or-later)
  and the `--collect-sut-logs` option in [Installing into a Kubernetes cluster](#installing-into-a-kubernetes-cluster).
  Without a collector `body has count == 0` holds for the wrong reason.
- On an instance that declares `money_handling`, a chain with a `logs` step is refused unless the
  owner lists it. See [Allow entries for every engine](#allow-entries-for-every-engine-v0370-or-later).
- In a [comparison](/argus-compare) the `logs` step is not recorded or compared, and a `**Steps**`
  entry cannot name it.

### Allow entries for every engine (v0.3.70 or later)

`money_handling: true` is the owner's switch in the system's own `argus-config.yaml`. It tells Argus:
refuse what my `money_writes.allow` list does not name. With the switch on and no entry, a chain
`http` step must be a plain `GET`, and every `mcp` tool call, amqp operation, `db` step, `logs` step,
UI drive and runnable `## CLEANUP` is refused, at `argus validate-config` and again before the run
fires anything. Without the switch, none of this applies.

From v0.3.70 the owner's list can name an entry for every engine. Each entry is exact: another path,
queue, routing key, operation or tool is refused as if it were not listed.

```yaml
money_handling: true
money_writes:
  allow:
    - method: POST                   # an HTTP entry: one method and one path
      path: /api/v1/orders/quote
      spends: false
    - method: POST
      path: /api/v1/orders
      spends: true
      amount_field: amount           # dotted path into the JSON request body
      max_amount: 25                 # per request, in the field's own units
      max_per_run: 4                 # spending requests per run, across every scenario in it
    - method: GET                    # a GET of a path that names a money word; spends must be false
      path: /api/v1/orders/{id}      # {id} is exactly one non-empty path segment
      spends: false
    - engine: amqp                   # a bus step: one operation, and the names it uses
      op: consume
      queue: reply.inbox
    - engine: amqp
      op: publish                    # publish names exchange and routing_key
      exchange: orders.events
      routing_key: order.created
    - engine: amqp                   # listen: the owner lists the exchange and the routing key
      op: listen
      exchange: orders.events
      routing_key: order.created
    - engine: mcp                    # one tool of one target; leave out target for the unnamed targets.mcp
      target: shop                   # a key of targets.mcp_targets
      tool: list_orders
    - engine: db                     # a chain db step; leave out target for targets.database
      target: reports                # a key of targets.database_targets
    - engine: logs                   # a chain logs step
```

- **An HTTP entry** exempts that one method and path from the GET-only and the money-word rules, and
  nothing else. A `{name}` placeholder is a whole path segment (`/orders/{id}`), and matches exactly
  one non-empty segment. `GET` entries are allowed. From v0.3.75 the money-word rule reads a url's
  path and query only, never the host: a host name that holds `order`, `quote`, `swap`,
  `rebalance` or `claim` no longer needs an entry, while a word in the path or query
  (`/api/swap`, `?action=swap`) is still refused. A url Argus cannot split with certainty (a
  `${...}` in the host, no `scheme://`, a relative path) is still read whole.
- **An amqp or mcp entry is all-or-nothing** for that operation or tool. Argus cannot cap it the way
  `max_amount` caps an HTTP body, so `spends` and the three limit fields are refused on such an entry.
- **A `db` or `logs` entry** allows that step. `{engine: db}` covers `targets.database`, and
  `{engine: db, target: <name>}` covers a named target.
- **A name built at run time** (`${saved.x}`, `${cid}`, an environment variable) cannot be listed and
  never matches. The one exception is the queue of a `listen`: Argus makes its name, so you list the
  `listen` (exchange and routing key), and a `consume` or `queue_delete` of `"${saved.q}"` in the same
  chain is allowed with it. `q` must be saved by `listen` steps alone.
- **The request that is sent is what is judged.** A chain `http` step whose url holds `${saved.<var>}`
  is checked again on the method and path it resolved to. A redirect is judged like any request: on
  an instance that declares `money_handling`, a chain `http` step does not follow a redirect to
  another host, to a request the list does not cover, or to a spending entry, and the step ends as
  `error`.
- **A `fault` step, a `ui` scenario and a `## CLEANUP` that runs something** have no entry in v0.3.70
  and stay refused there. From v0.3.71 they have one each: see
  [Allow entries for cleanup, ui and fault](#allow-entries-for-cleanup-ui-and-fault-v0371-or-later).
- A malformed entry is refused when the config loads, by index (`money_writes.allow[3]: …`), so
  `argus validate-config` reports it.
- An executor that predates these entry kinds (`engine:`, `{name}` paths, `GET`) refuses the unknown
  key when it loads the config, rather than ignoring it. Update the executor first.

### Allow entries for cleanup, ui and fault (v0.3.71 or later)

On an instance that declares `money_handling`, three more kinds of entry go in the same
`money_writes.allow` list. Without the entry, each stays refused, with the same sentence as before
plus a clause that names the entry you could add.

```yaml
money_writes:
  allow:
    - engine: cleanup                # a runnable ## CLEANUP block of this form
      form: sql                      # sql or bash; required
    - engine: cleanup
      form: bash
    - engine: ui                     # a ui scenario or a ui chain step that names exactly this spec
      spec: tests/live/argus-declared.spec.ts
    - engine: fault                  # fault chain steps; no other field
```

- **`engine: cleanup`** with `form: sql` or `form: bash` allows a runnable `## CLEANUP` block of that
  form. Listing the form allows whatever a block of that form does: a `sql` block is any statement
  against `targets.database`, and a `bash` block is `sh -c` in the executor. Argus cannot check anything
  finer. A scenario with blocks of both forms needs both entries. A `## CLEANUP` of `N/A` needs none.
- **`engine: ui`** with `spec: <path>` allows a `ui` scenario, or a `ui` chain step, that names exactly
  that spec. The match is on the exact string, so `./x.spec.ts` is not `x.spec.ts`. A spec named at run
  time (`${…}`) never matches. The entry allows whatever that spec does in the browser; Argus cannot
  bound a browser drive.
- **`engine: fault`** allows `fault` chain steps. It does not widen what a fault may touch: the
  top-level `fault_allowed_targets` list is still required and still checked before any step fires.
- **A refused scenario does not clean up.** A scenario the money guard refuses before it fires runs
  none of its `## CLEANUP` blocks, even when the list allows that form. The report records each block
  as `not-run`, with the reason that the scenario was refused before firing.
- **A scenario with two engine tags** (for example `mcp, chain`) is judged by the engine that runs it.
  Earlier executors could judge it as one engine and run it as the other.
- **A malformed entry** (a `cleanup` without `form`, a `ui` without `spec`, or a spend or limit field
  on any of the three) is refused when the config loads, by index.
- **Older executors.** An executor older than v0.3.71 refuses a config that holds these entries, by
  name, when it loads the config, because `form`, `spec` and the new `engine` values are unknown to it.
  Update the executor first.

### Listen without taking (amqp, v0.3.70 or later)

A `consume` on a queue that already exists takes the message: it acks it and discards it, so on a live
system it removes a message another consumer was owed. To see the event a request caused without
taking it, `listen` first:

```json
{"steps":[
  {"type":"amqp","name":"tap","op":"listen","url_env":"BROKER_URL","exchange":"orders.events","routing_key":"order.created","save":{"q":"queue"}},
  {"type":"amqp","name":"go","op":"publish","url_env":"BROKER_URL","exchange":"orders.events","routing_key":"order.created","body":{"sku":"A-1"}},
  {"type":"amqp","name":"take","op":"consume","url_env":"BROKER_URL","queue":"${saved.q}","wait":"90s"}
]}
```

```
- step tap: broker accepts
- step go: broker accepts
- step take: body has sku equals A-1
```

- **`listen`** declares a private queue that Argus names (`argus-tap-<correlation id>-<step index>`).
  The queue is not durable and expires after 120 seconds. It is bound to the `exchange` and
  `routing_key` you give, both required, in the same call. The broker delivers a copy of every
  matching publish to it, and the original consumers are untouched.
- **`save`** is how you read the queue's name: `"save": {"q": "queue"}`. A `listen` that saves nothing
  is refused. A later `consume`, `queue_bind`, `queue_delete` or `queue_unbind` may write
  `"${saved.q}"`, exactly that and nothing around it, for the queue.
- **The chain deletes the queue when it ends**, passed, failed, errored or abandoned. A delete that
  fails never changes the verdict, and the 120-second expiry removes the queue anyway.
- **`wait` may be up to `120s`** on a queue a `listen` step of the same chain made. On any other queue
  a `consume` still waits at most `30s`, and still takes the message it reads.
- **`queue_bind`** is a new operation. It takes `queue`, `exchange` and `routing_key`, and binds a
  queue the chain declared (`force: true` for a foreign one). `listen` and `queue_bind` refuse the
  default exchange `""`.
- **`decode: gzip`** on a `consume` unzips the delivered body before `schema` and the body claims read
  it. It is also automatic when the delivery says `content-encoding: gzip`. Only the exact value
  `gzip` triggers the automatic decode, so for `x-gzip` or a list of encodings write `"decode": "gzip"`.
  The unzipped size is capped at 1 MiB (a larger body ends the step as `error`), and a body that does
  not unzip is a `failed` step that says so.
- **It needs an executor at v0.3.70 or later.** An older executor refuses a chain that holds `listen`
  or `queue_bind` before its first step fires, naming the operation. It ignores `decode`, so it judges
  the compressed bytes. A positive body claim then fails, but a negative one (`body not contains …`)
  holds for the wrong reason. Do not rely on a negative claim over a compressed message until the
  executor is v0.3.70 or later.
- A broker grant for the queue itself needs `configure`, `write` and `read` on `argus-tap-*`.

### mcp steps: answers a gateway wraps (v0.3.70 or later)

Some gateways answer an `mcp` call with a sentence, the data between `<untrusted-data-<uuid>>` tags
(the uuid changes on every call), and another sentence. A claim on a row cannot read that. `extract`
cuts the data out, and claims written `body extracted …` judge it. It needs an executor at v0.3.70 or
later.

```json
{"type":"mcp","name":"paid-orders","target":"gateway","tool":"execute_sql",
 "args":{"query":"SELECT id, status FROM orders WHERE note = '${correlation_id}'"},
 "extract":{"path":"result","regex":"(?s)<untrusted-data-[0-9a-f-]+>\\s*(\\[.*\\])\\s*</untrusted-data-"},
 "unavailable":{"matching":"database_unavailable|internal server error"},
 "poll":{"timeout":"2m","interval":"5s"}, "idempotent":true,
 "save":{"firstId":{"json":"0.id","from":"extracted"},"rows":{"json":"$","from":"extracted"}}}
```

```
- step paid-orders: result.isError == false
- step paid-orders: body extracted has 0.status equals PAID
- step paid-orders: body extracted every $ has status equals PAID
```

- **`extract`** is `{"regex": "…"}` or `{"path": "…", "regex": "…"}`. The regex is Go RE2 with exactly
  one capture group, and no flags are added (write `(?s)` when the data spans lines). Without `path`,
  the first group of the first match in the answer's content text is the document. With `path`, the
  content text is parsed as JSON, the value at `path` must be a JSON string, and the regex runs on
  that string's decoded value. Use `path` when the data sits inside a JSON string, because in the raw
  text its quotes are escaped and a regex over it captures something that is not JSON. When the
  answer's text is plain text, leave `path` out.
- **The document** is parsed as JSON when it is valid JSON, so `body extracted has 0.status …`,
  `body extracted every $ has …` and `{"json": "$", "from": "extracted"}` work on it. Otherwise it is
  judged as text. If nothing matches, or the answer does not have the shape the check expected, the
  step is `failed` with its own sentence, and the author reads the start of the answer in
  `body_excerpt`. A capture over 1 MiB is an `error`.
- **Which text a claim reads.** `body extracted <form>` is any `body <form>` judged on the extracted
  document. A plain `body <form>` on the same step judges the answer's own text, as on a step without
  `extract`. The `result.isError` claims are judged on the real answer first, as always.
- **Saving from it.** A `save` entry reads the extracted document only with `"from": "extracted"`,
  as `{"json": "<path>", "from": "extracted"}` or `{"regex": "<one group>", "from": "extracted"}`.
  Without `from` it reads the answer. `from` accepts only `extracted`.
- **Declared and read together.** A `body extracted …` claim or a `from` save on a step without
  `extract` is refused, and so is an `extract` that nothing reads.
- **`unavailable`** is `{"matching": "<regex>"}`. When the answer's content text, or the JSON-RPC
  error text, matches, the step is `error` ("could not check"), never passed and never failed. It is
  judged before the claims, so a claim cannot turn it into a pass or a fail, and the chain stops
  there. There is no default pattern: nothing is unavailable unless you wrote the pattern.
- **`poll`** works on an `mcp` step. It sends the tool call again while the answer is unavailable or
  the claims miss, until the first pass or the deadline. A claim is required, `timeout` is at most 10
  minutes and `interval` at least 1 second. Because every attempt sends the tool call again, the step
  must carry `"idempotent": true`, your statement that calling the tool again is harmless. Without it
  the step is refused when the scenario is written. An unreachable system and a transport failure are
  not retried.
- **Other fields.** An `mcp` step takes `type`, `name`, `transport`, `target`, `server_url`, `tool`,
  `args`, `save`, `always`, `extract`, `unavailable`, `poll` and `idempotent`. Any other field is
  refused by name.
- **A capture that is empty or only whitespace** counts as an answer without the shape: the step is
  `failed`, and nothing is judged or saved.
- **Writing the `extract` regex.** When the answer can hold more than one block, a greedy `(.*)` spans
  all of them and gives a mixed document on which two `contains` claims can both hold. Anchor the
  pattern on the brackets, as in the example, or use a lazy `(.*?)`.
- **Writing `unavailable.matching`.** Match only the gateway's outage markers, such as
  `internal server error`, not a generic `error`. A generic pattern turns a real mistake in the query
  (a missing table) into "could not check", and also matches a row whose value is the word error.
- **An executor older than v0.3.70 refuses a check that has a `body extracted …` claim** or a
  `"from": "extracted"` save, by name and before it sends anything, so the check reads `error`. It
  ignores `unavailable` and `poll`: it judges the claims on the outage text, so a step whose body claims
  are all negative can pass there. Pair `unavailable` with a `body extracted …` claim or a positive
  claim on the data, and update the executor first.
- **What a builder sees.** For a miss on a `body extracted …` claim, a builder sees the step's status
  and its sentence; the answer, the pattern and the claims go only to the author's `body_excerpt` and
  `failed_claims`. When the tool itself reports an error (`result.isError` is true, or a JSON-RPC
  error), the step carries the tool's raw answer for the builder too, as every `mcp` step does.

### Smaller changes in v0.3.70

- **A body excerpt when a chain `http` step misses its status claim.** The author's report carries
  `body_excerpt`: at most 512 bytes of the response body, with the instance's credentials and every
  saved value removed first. It is absent on a pass and on a body-claim miss. A builder never sees it.
  A plain `http` scenario run by JMeter has none.
- **`## TIMEOUT` on a browser (`ui`) check can be up to 300 seconds.** A scenario tagged `ui` may
  declare it. The declared value only lengthens the limits: the per-test timeout is the longer of 60
  seconds and the value, and the navigation timeout the longer of 30 seconds and the value. The 15
  second action and expect timeouts stay. A `10s` or `30s` value runs exactly as before. No
  process-level kill is added: a hung browser process is still bounded only by the browser test
  runner's own timeouts. A `ui` step inside a chain is unchanged.
- **A chain `http` step with a non-JSON `Content-Type` sends a JSON-string `body` as text.** When the
  step's own `headers` declare a `Content-Type` that is not JSON (not `application/json`, not
  `text/json`, not `…+json`; compared without regard to case, with parameters such as
  `; charset=utf-8` ignored), a `body` that is a JSON string is sent as the string's text, unquoted
  and unescaped, under the header you set. `"body":"a=1&b=two words"` with
  `"headers":{"Content-Type":"application/x-www-form-urlencoded"}` puts those 15 bytes on the wire.
  - Every other combination is unchanged: a string body with no `Content-Type` header is still the
    quoted string under `application/json`, and an object, array, number or boolean body is its JSON
    text whatever the header says. A `Content-Type` set only in the scenario's `## TRIGGER` headers
    does not count. The empty string `""` sends an empty body.
  - In a text body, `${cid}`, `${correlation_id}`, an environment `${VAR}` and `${saved.<var>}` are
    spliced in as raw text, not JSON-escaped. A variable saved with the `json` form is spliced as its
    JSON text. A `${saved.<var>}` that no earlier step saved is refused by name and nothing is sent.
  - On an instance that declares `money_handling`, the guard sees a text body as a JSON string, so a
    route listed as spending is refused a text body and it is never sent.
  - An executor older than v0.3.70 sends the quoted JSON string, so your system sees a different body.

### Smaller changes in v0.3.71

- **A response body over 1 MiB is not judged, so the step reads `error`.** A chain `http` step reads at
  most 1 MiB (1048576 bytes) of a response body. If the body is longer and the step has a `body …`
  claim of any form, or a `save`, the step ends `error` with a sentence that names the limit and says
  the body was not judged. It does so on the first attempt that sees the long body, so a `poll` does
  not go on, and nothing is saved. Before v0.3.71 the first 1 MiB was judged and saved from as though it
  were the whole body, so a `body not contains` could pass on text past the cut. A step whose claims are
  only `status=…` and `elapsed` is unchanged and still passes on a large download. A body of exactly
  1 MiB is whole. If you need to check a large answer, ask for a smaller one (a filter or a page size).
- **A polled step has room for its own poll.** The chain as a whole has a deadline. It used to be
  `## TIMEOUT` times the number of steps, and `## TIMEOUT` is capped at 120 s, so a legal `poll.timeout`
  of up to 10 minutes could be cut off at about 6 minutes in a three-step chain and reported as a chain
  timeout. From v0.3.71 the deadline adds the `poll.timeout` of every polled step (`http`, `db`, `logs`
  and `mcp`), so the poll ends with its own verdict, which names the last thing it saw. `## TIMEOUT`
  is still capped at 120 s.
- **The `## CLEANUP` of a refused scenario is not run**, and a scenario with two engine tags is judged by
  the engine that runs it. See
  [Allow entries for cleanup, ui and fault](#allow-entries-for-cleanup-ui-and-fault-v0371-or-later).

### Connections that must fail (v0.3.65 or later)

`- step <name>: unreachable` is a claim for a connection that must not work, such as a
NetworkPolicy deny or a closed port. It passes only when no HTTP response arrived because the
connection could not be made: a connect timeout, a refused connection, a reset at the connect, or no
route. It sends one request, waits at most 5 seconds and never polls.

Any HTTP status fails it. A 403, 404 or 503 means the network let the request through. A DNS "no such
host" fails it too, and so does any failure after a connection was made, including a reset inside an
https target's TLS handshake. Rules:

- It stands alone on its step. It is refused when combined with another claim on the same step.
- It is an `http`-step claim only.
- It is judged only after an earlier positive step of the same chain passed. Otherwise the step reads
  `not-measured`, so a dead target cannot pass every negative check. A chain with no positive step
  before it is refused when written.
- It needs an executor at v0.3.65 or later, because the executor judges it. Update the executor
  first.

A failed claim shows in `failed_claims`, for example `http status 403`.

### Checks from a CALM architecture (v0.3.65 or later)

`argus calm import` turns a FINOS CALM architecture into chain checks:

```bash
argus calm import <architecture.json> --bind <node-id>=<url>[,<transport>] ... --out <dir>
```

- `--bind` is required. Give one for each node, to say where it lives. A transport
  (`streamable-http` or `http-sse`) makes the node an MCP server. With none, it is a plain HTTP
  service. A URL never carries a credential.
- It writes one check for each connection that must work, and one for each connection that must not
  (it ends in `unreachable`). For an `mcp-guardrail` control it writes allow and deny checks.
- It also writes `calm-import.json`, which lists each check and the CALM ids it covers, and
  `UNMAPPED.md`, which lists every relationship, flow, control and node that did not become a check,
  with the reason.
- It never guesses a tool name, endpoint or transport. A guardrail check needs
  `--control-arg mcp-guardrail.tool=<tool name>`.
- It runs locally, needs no token, sends nothing and never overwrites a file.

`argus calm --help` lists every flag. The checks that end in `unreachable` need an executor at
v0.3.65 or later.

For a run on an enrolled instance, the `author_get_report` MCP tool reads that run's full report
from the execution plane: every scenario's status, and on a fail both the expected and the
observed value. It takes `instance_id` and `run_id`, and it needs an author token. It works for
runs that are still in progress or finished but not final; a **final** run has its own sealed
document, which `author_get_reveal` reads. An execution plane on v0.3.39 or older does not have
it and answers `unknown relayed verb "get_full_report"`: update the execution plane first.

**Say what a hand-started run is for (v0.3.53 or later).** `author_request_run` takes three
optional arguments:

| Argument | Meaning |
|---|---|
| `intent` | `"experiment"` (the default for a run you start by hand) or `"certification"`. `certification` is implied by, and the only value allowed with, mode `final`, `rehearsal` or `scheduled`, and is refused with mode `build`. `"monitor"` is refused: monitor runs come only from a schedule. |
| `expect` | `"fail"` or `"pass"`. Only with intent `experiment`. `"fail"` marks a deliberate test: the run is shown as deliberate when it fails and as an unexpected pass when it passes. |
| `note` | why you are running it, in your own words, at most 500 characters. You see it on the run page and in `author_get_run_status`. It is never shown to a builder and never put in an alert. |

A deliberate failing test is no longer shown as a problem.

A scenario's `## TIMEOUT` is enforced while it runs: each request (each step, in a chain) that
takes longer than the timeout fails, and the failure names the timeout. A check that passed
before this was enforced, but answers slower than its `## TIMEOUT`, turns red after the update.
Set the value the scenario really needs.

### Checks that depend on something the environment may not have (v0.3.72 or later)

Some checks only mean something where a mechanism exists. A check that a denied client must not
connect, on a cluster that does not enforce NetworkPolicy, goes red because of the cluster and not
because of your system. Filing that as `failed` says something false about the system, and filing it
as `errored` says something false about the instrument. A **precondition** is how a check says what it
needs, and how Argus says the need was not met.

Declare it in the check's `## Metadata`, in two lines:

```markdown
## Metadata
- **ID**: NP-001
- **Layer**: Permissions
- **Tags**: networkpolicy
- **Preconditions**: np-in=networkpolicy.ingress_enforced, np-out=networkpolicy.egress_enforced
- **Depends on**: np-in
```

- **`Preconditions`** is a comma-separated list of `id=kind` pairs. An id starts with a lower-case
  letter or digit, is followed by lower-case letters, digits, `_` or `-`, is at most 63 characters, and
  is unique in the file. The kind comes from a closed list of two:
  `networkpolicy.ingress_enforced` and `networkpolicy.egress_enforced`. An unknown kind is refused by
  name, with the nearest one offered. You cannot supply probe code.
- **`Depends on`** is a comma-separated list of ids. Each must be declared in the same file's
  `Preconditions`; an id that is not declared is a validation error.
- It works on any scenario, whether a chain, an `mcp` check or an `http` check.
- Both lines are part of the check, so they are sealed with the set. Changing either changes the
  set's hash. A check with neither line is exactly as it was before.

**What happens in a run.** Before the checks that depend on a precondition, the executor probes it
once, in its **own** namespace and never in your system's namespace. It creates a listener pod, a
one-shot client pod and the allow and deny NetworkPolicies, reads whether the client could connect, and
deletes everything it created, also when the run fails or is cancelled. The probe has a positive
control (the client connects when policy allows it) and a negative control (the client is refused once
a deny policy selects the listener or the client). It ends in one of three results:

| Result | Meaning | The checks that depend on it |
|---|---|---|
| `holds` | the positive control connected and the negative control was refused | run as normal |
| `absent` | the positive control connected and the negative control was **not** refused: the mechanism does nothing here | are not executed and end **`not_applicable`**, with the precondition id and both observations |
| `broken` | the positive control failed, the probe could not be set up, or the negative control could not be trusted | are not executed and end **`errored`**, never `not_applicable` |

`broken` never excuses a check. If a probe that was broken could make a check "not applicable", that
would be a way to skip any check. If the cluster already has a policy that admits the probe's traffic,
a deny cannot close it, so the probe reads `broken` and names the policy.

**`not_applicable` is its own outcome.** It is not folded into `errored`, and it is never counted as a
pass or a fail. The tallies add up as `passed + failed + errored + degraded + not_applicable == total`.
The run's verdict is:

| The run | Verdict |
|---|---|
| any failure or error | `failed`, as before |
| passed checks and `not_applicable` checks | `passed`, with the `not_applicable` count shown beside it |
| every check `not_applicable` | `not_applicable`, never `passed`, because nothing was verified |

A run where every check is `not_applicable` still has the status `completed`, since it did finish.
The report and the run view say `not applicable: <precondition> absent` with both observations.

**The certificate.** The results of the probes are bound into the evidence hash. A run that carries
preconditions or `not_applicable` checks gets a **version 5** certificate. A run without them keeps its
version 1 to 4 certificate unchanged. The version 5 certificate adds a `not_applicable` count to the
anchored tallies, the `not_applicable` verdict, and the list of preconditions. `argus certificate
verify` checks that the counts add up, that a run where every check is `not_applicable` is not a pass,
and that each `not_applicable` count is explained by a recorded `absent` precondition. It says plainly
that the probe results are what the executor reported. An older `argus` refuses a version 5
certificate by name and never reads one with the count dropped.

**Set it up.**

1. Update the executor to v0.3.72 or later. An older executor ignores `Depends on` and runs the check.
2. Re-render the instance's manifests with `argus render-k8s`. The new executor Role grants pods and
   NetworkPolicies in the instance's own namespace, and the namespace's `allow-same-namespace` policy
   no longer admits the probe's listener. An instance rendered before v0.3.72 reads `broken` for an
   ingress precondition, with a `forbidden` reason, until it is re-rendered. It never reads
   `absent`.
3. Optional, top level, never under `targets:`: `precondition_probe` sets `image`, `ready_timeout`,
   `connect_timeout`, `attempts` and `settle`. The default image is `busybox:1.36.1` pinned by digest.
   Set `image` if the executor's namespace cannot pull it, for example a mirror in your own registry,
   and pin yours by digest too. A mistyped key is refused by name.

```yaml
precondition_probe:
  image: registry.example.com/mirror/busybox@sha256:<digest>
  settle: 5s                # pause after a policy changes, for the policy engine to program it
```

### Smaller changes in v0.3.72

- **An `mcp` chain step shows its claims as written.** The author's report lists the claims a step
  judged. For an `mcp` step it used to print them with the saved value filled in, so the report, which
  is relayed to and kept by the control plane, could carry a value your system returned (an e-mail
  address, for example). It now prints `${saved.<var>}` unfilled, as the other step types already did.
  The claim is judged exactly as strictly as before. `${cid}` and `${correlation_id}` still show
  this run's own id. The builder's reduced report still leaves the claim list out.

### Name what a check tests (v0.3.77 or later)

A check can say what it tests with one optional line in its `## Metadata`:

```markdown
## Metadata
- **ID**: EXP-001
- **Layer**: HTTP Ingestion
- **Covers**: R4.1 Data export, Login page
```

Each name between commas is one thing the check tests: a requirement, a part of the application, a
feature. You decide. One check can name many things, and one thing can be named by many checks. The
**Coverage** tab on the **Checks** page groups your checks by these names.

- **Cleaning.** Spaces at both ends of a name are removed, repeated inner spaces become one, empty
  names are dropped, and a name repeated in the same line is kept once. Upper and lower case are
  different names.
- **Limits.** At most 64 characters per name, and no control characters. There is no limit on the
  number of names.
- **One line.** A check has at most one Covers line. A Covers line with no names is valid and means no
  names.
- **Refusals**, at the Covers line, by `author_write_scenario`, `author_validate_scenario`,
  `argus doctor` and `argus validate-scenario`:
  - `The Covers name "<name>" has <n> characters; the limit is 64.`
  - `The Covers name "<name>" holds a control character.` (each control character is shown as `?`)
  - `Only one **Covers** line is allowed in ## Metadata; merge the names into one line.`
- **Spelling.** The key is `Covers` exactly. `**Cover**` or `**covers**` is refused as an undefined
  Metadata key, with "Did you mean `**Covers**`?".
- **Running.** Nothing changes in how the check runs. An executor older than v0.3.77 runs a check that
  carries the line exactly as before.
- **Older CLIs.** An `argus` CLI older than v0.3.77 refuses the line as an undefined Metadata key, so
  `argus validate-scenario` and `argus doctor` fail on such a check until you update the CLI.

### What the API answered, on a passed `http` step (v0.3.79 or later)

A passed check used to say only that its claims held. From v0.3.79 the author's report also says what the
application answered, so someone who reviews the result can quote it.

- **`body_excerpt` on a pass.** A passed chain `http` step carries the first 2 KB of the response body. A step that
  misses its status claim keeps its excerpt as before.
- **`claim_matches`.** For each body `contains` claim that held, the claim as written and about 200 characters on
  each side of its first match. The window is cut from the whole body, so a match after the first 2 KB is still
  shown.
- **Redacted first.** Before any cut, values shaped like secrets (tokens, keys) and every value the run saved are
  replaced. A saved value in a claim appears as its `${saved.<var>}` placeholder.
- **Author-only.** `author_get_report` has both fields. `author_get_report_limited`, the product view and a builder
  have neither. A comparison run writes neither: it records the answers as digests.
- **A large download.** A step reads at most 1 MiB of a response. A body claim on a longer answer cannot be checked,
  and the step ends `error`. From v0.3.80 its error says the body is over the limit (before, it read "SUT
  unreachable"). Assert `status=` (and `elapsed`) only on a large download.

### What each step requested (v0.3.80 or later)

From v0.3.80 the author's report also says what each chain step asked for. A reviewer can then tie a claim, such as
"GET …/price answers 200 without an API key", to the step that checked it, using the report alone.

- **`request` on an `http` step:** `method`; `url` as sent, after `${…}` expansion; `auth`; `header_names`.
- **`auth`** says how a credential was sent: `none`, `bearer`, `basic`, `header:<name>` or `query:<name>`. It never
  holds the credential itself.
- **On other steps:** an `mcp` step has `method` `tools/call` and `target`, the tool name. A `db` step has `method`
  `query` and `target` `postgres://host:port/database`, with no user, password or query.
- **Redacted first.** In `url` the `user:pass@` part is dropped. The value of a query parameter whose name looks
  secret (token, key, sig, password, session and the like) becomes `[REDACTED:secret-name]`. Every value the run
  saved goes back to its `${saved.<var>}` placeholder. Header values are never recorded, only their names.
- **The url keeps its path (v0.3.81 or later).** Scheme, host and path show as sent, redacted piece by piece:
  - a path segment or query value that is only hex, 32 characters or more, in one case (a record id, a sha256, a
    git commit) shows as it is;
  - a token-shaped path segment (a webhook token, a bot token, a sign-in link token) reads `[redacted]`;
  - a credential the scenario declares is replaced wherever it appears. A key written as 32+ hex characters in a
    path shows unless it is declared, so declare such keys.

  In v0.3.80 a long hex id in the path cut the url to the host.
- **More key names (v0.3.81 or later).** `auth` counts any header or query name containing `key` (for example
  `Ocp-Apim-Subscription-Key`), and `pwd`, `jwt`, `sid`, `session`, `cookie` and the like. Standard names that never
  carry a credential, such as `Idempotency-Key`, are left out. Those names' query values are hidden in `url` too.
- **Author-only.** `author_get_report` has it. `author_get_report_limited`, the product view and a builder do not:
  the request is the check itself.

## Monitor schedules

Once a hand-run is green — or every red in it is one you've read and decided to keep — turn on
a schedule so your system is tested continuously without you driving it. There is no CLI
command for this; it is the `author_set_schedule` MCP tool, called with the instance's id, an
interval, and `mode: "monitor"`:

| Argument | Required | Meaning |
|---|---|---|
| `instance_id` | yes | the instance the schedule runs against |
| `interval` | yes | a Go duration string, **15 minutes minimum** (e.g. `"30m"`, `"2h"`), or the literal `"off"` to stop this named schedule without losing it |
| `mode` | **yes** | set to `"monitor"` for a recurring run — always include it explicitly |
| `name` | no (default `"default"`) | lets you run several named schedules on one instance at once |
| `layer` / `tag` / `scenario_ref` | no | filter which scenarios this named schedule runs — at most one of the three |

**Always set `mode` to `"monitor"` on every schedule you create.** A schedule with no `mode`
given, or with a `mode` other than `"monitor"`, will not run your tests on its own — it will
sit there, due, and never fire. `mode: "monitor"` re-runs your reviewed scenario set — what you
want for "keep watching a live system stay healthy":

```json
{
  "instance_id": "<instance-id>",
  "interval": "30m",
  "mode": "monitor"
}
```

Confirm the first tick actually fired before walking away — a schedule that exists is not a
schedule that runs: `author_get_run_status` (with neither `run_id` nor `run_request_id`) shows
the schedule, and after one interval has passed its `last_requested_at` should be set and
`last_skip_reason` absent.

A scheduled run never carries an [AMQP load](#load-testing) or
[HTTP load](#http-load-a-stepped-ramp-v0366-or-later) scenario: the control plane does not queue
one for a `scheduled`, `final` or `rehearsal` run.

To stop a schedule without losing it, call `author_set_schedule` again with `interval: "off"`
(keep `mode: "monitor"` on that call too):

```json
{
  "instance_id": "<instance-id>",
  "interval": "off",
  "mode": "monitor"
}
```

## Load testing

A scenario declares a load in a `## LOAD` section. Three kinds exist. A scenario on an ordinary
layer (HTTP and the others) holds `**Users**`, `**Ramp Seconds**`, `**Duration Seconds**`,
`**Target P95 Ms**` and `**Max Error Rate**`: one load, held and judged. A scenario on the
**AMQP Load** layer (v0.3.52 or later) drives sessions against a message broker, step by step. A
scenario on the **HTTP Load** layer (v0.3.66 or later) steps users up against an http target and
stops at the first step that is not comfortable, so you get a measured limit: see
[HTTP load](#http-load-a-stepped-ramp-v0366-or-later).

### Load numbers taken before v0.3.52

⚠️ **From v0.3.37 to v0.3.51, every JMeter template ignored the declared `**Duration Seconds**`.**
Each user sent one pass and left, so a load that said "50 users for 120 seconds" was not that load.
Load numbers taken with those versions (since 2026-09-15) are not measured: **re-run them on
v0.3.52 or later.** From v0.3.52 a scenario with a declared duration holds its users for that
long; a scenario with no duration still runs once and ends.

### Connections and the load record (v0.3.63 or later)

**Each simulated user keeps its connection open.** Before v0.3.63, every request opened a new
connection. A long load run could use up the node's outbound ports, and requests then failed with
status 0. A check with a `## LOAD` section now reuses one connection per user. A check without one is
unchanged.

**The load record says why requests failed.** The `load` record in the report gains two fields. They
never change the verdict, the percentiles or `error_rate`.

- `errors`: the requests that got no HTTP status, grouped by reason. At most 8 reasons, and the
  rest are summed under `other`. A URL in a reason is cut to its scheme and host, and credentials
  are removed. It is absent when there were none.
- `timeline`: buckets of `started`, `answered` and `failed` requests, at most 120 buckets. It is
  absent below two samples.

The `load target breached` sentence names the top reason.

### Pacing a load (v0.3.75 or later)

By default each simulated user sends its next request as soon as the last one is answered. Two
optional keys in `## LOAD` pace it instead, on a check with a `## LOAD` section and on an
**HTTP Load** scenario. Declare one, never both:

- `**Think Time Ms**`: each user waits this long after each request, 1 to 600000.
- `**Target Rate Per Minute**`: a cap on the request rate of the whole run, shared by all users. On
  an HTTP Load scenario it applies to every step.

```markdown
## LOAD
- **Users**: 20
- **Duration Seconds**: 120
- **Target P95 Ms**: 500
- **Max Error Rate**: 0.01
- **Target Rate Per Minute**: 600
```

Without a key nothing changes. Both need an executor at v0.3.75 or later: the control plane does
not queue a set that uses either for an older executor, because an older executor would run the
check unpaced. The Docker (compose) runner refuses a paced check rather than run it unpaced.

The load record gains `rate_limited`: the requests the system answered 429. It is overall for a
`## LOAD` check, and per step and in total for an HTTP ramp, and the run page shows it. A 429 still
counts as an error, so no verdict changes.

### What a `## LOAD` check judges (v0.3.75 or later)

In a check with a `## LOAD` section, a `body …` line is judged on the samples answered 200 to 299,
and the check fails if any of them fails it. A sample with another code (4xx, 5xx, a timeout, no
response) is not judged on the body line; it counts in `**Max Error Rate**`, as before. The check
is no longer failed on the body line by a few 502s that sit within that error rate. A 1xx or 3xx
sample counts as a success only when the check declares that code in a runnable `status=` line
(for example `status=302`), and its body line is then judged on it like a 2xx sample. An
undeclared 1xx or 3xx sample is a failure: it counts as `failed` in the request panel and in the
error rate. A check without `## LOAD` is judged as before. The HTTP Load ramp never judged a body
line and is unchanged.

### AMQP load: allow a broker first (v0.3.52 or later)

Argus runs AMQP load only against a broker you have marked as one that may take it. It is off by
default. Declare the broker as a **named** entry under `targets.message_broker_targets` (the plain
`message_broker` slot can never be a load target), then list it under the **top-level**
`load_allowed_targets` key, beside `targets:`:

```yaml
load_allowed_targets:
  shop-lab:                # a name under targets.message_broker_targets
    max_sessions: 1000        # optional ceiling for one step; default 2000, at most 10000
```

List a lab or a dedicated test broker, never a live one. A listed entry whose `url` or
`management_url` has a `prod`, `production`, `prd` or `shared` segment is refused when the config
loads. Like `test_targets`, the key goes beside `targets:` and not inside it.

**A least-privilege load login (v0.3.53 or later).** Each session declares and binds its own queue,
publishes to an exchange, and reads from its queue. On the broker's entry under
`targets.message_broker_targets`, `exchanges.load` names the exchange (default `amq.direct`; it must
already exist) and `queues.load` sets the prefix of the per-session queue names (default
`argus-load`). The login needs configure, write and read on queues that match `^<prefix>-`, and
write and read on the exchange. If your load login is limited to a name pattern such as
`^perf\..*`, choose names inside it:

```yaml
targets:
  message_broker_targets:
    shop-lab:
      exchanges:
        load: perf.x
      queues:
        load: perf.argus
```

Without them every session is refused at setup with `403 ACCESS_REFUSED` and the run reports
`setup_failed` for the step. Existing configs keep working: with no `queues.load` the prefix stays
`argus-load`. `queues.load` only takes effect with a v0.3.53 or later executor, so update the
executor before you add it.

A load scenario then names that broker with `**Target**: <name>`, uses the layer `AMQP Load`, and
declares its profile in `## LOAD`: `**Steps**` (session counts, one run each, at most 12 steps of 1
to 2000 sessions), `**Step Duration Seconds**`, and the thresholds `**Target P95 Ms**` and
`**Max Error Rate**`; the rest is optional (`Ramp Seconds`, `Settle Seconds`, `Rate Per Session`,
`Message Size`, `Queue Type`, `Confirm`, `Ack`, `Prefetch`, `Min Delivered Ratio`,
`Must Sustain`). Its `### Runnable` claims are only `broker is not blocked` and
`every step is measured`; a `status=` bullet is refused, because there is no HTTP response. It
cannot share a scenario with another layer. `argus validate-config` and `validate-scenario` tell
you what is missing.

### What is refused

- **A target you did not allow.** The run ends with status `error` (not `failed`: it says nothing
  about your system) and an `Observed` line that starts `refused before firing` and ends `Nothing
  was sent.` The check runs before anything dials the broker. `validate-config` reports the same
  problem earlier. A step above the entry's `max_sessions` is refused the same way.
- **An execution plane older than 0.3.52.** The control plane does not queue the run for it. (A
  source build whose version it cannot rank is not refused; an older execution plane would
  refuse the layer by name anyway.)
- **Certification, scheduled and rehearsal runs.** The control plane does not queue a set holding
  an AMQP load scenario for a `final`, `scheduled` or `rehearsal` run, and the scenario cannot be
  written into a certification set: no load ramp sits under a certified verdict.

### Where the results show

The run's results include one record per step: sessions, the rates offered, sent, confirmed and
delivered, the delivered ratio, publish-to-confirm and publish-to-deliver quantiles, errors by
class, and any time the broker blocked. They are stored and shown like any run's:

- **`author_get_run_status`** returns them in the run's `load_ramp`, one entry per load scenario.
- **Grafana** has them as the `argus_load_step_*` series, labelled by scenario and step.
- A builder never sees them: the builder's tools carry no load fields.

The verdict follows the steps. The run is `failed` if the broker blocked a publisher, a session
could not be set up (the ramp stops there and later steps read `not_run`), no step was
comfortable, or a `Must Sustain` step was not. It is `degraded` if everything held but the broker
restarted during a step. Otherwise it `passed`: a ramp that crosses your limit at its top step has
**measured** the limit, which is not a failure. A step is comfortable only when its p95, its error
rate and its delivered ratio meet what you declared, nothing was blocked, and the load generator
was not the limit. Above about 1000 messages a second, `validate-scenario` warns that the
execution plane's pod, not the broker, may be what is measured; such a step is flagged
`generator_limited` and is never comfortable. A step the broker blocked is not flagged
`generator_limited` (v0.3.59 or later): a block stalls the publishers, so a blocked step used to
read as if the load generator had been too slow. Steps stored before then keep the flag they were
stored with.

**A blocked broker (v0.3.55 or later).** When the broker blocks publishers, for example with a
memory or disk alarm, the step reads `blocked` with the broker's reason, and the run fails with
`blocked by broker: <reason>` and a line saying the broker held the publisher blocked at step N
of M and the ramp stopped there. On v0.3.54 and older, a blocked broker could read as `error`,
"jmeter run error: … backstop …", as if Argus had broken. If the executor had to stop JMeter, a
note follows the broker's answer. The note should not appear from v0.3.56, which ends a blocked
step when the step ends: if you still see it, report the run id. The session queues of a blocked
step are removed when they expire, not at teardown.

Argus latencies read about 1 ms higher than RabbitMQ PerfTest at low load, because JMeter
schedules its threads inside the executor pod. Compare throughput directly, and compare latency
against Argus's own baseline.

### HTTP load: a stepped ramp (v0.3.66 or later)

An **HTTP Load** scenario finds how many users an HTTP system can serve comfortably. It raises the
load step by step against ONE named http target, for example 10, 20, 40, 80 users, each step held
for `**Step Duration Seconds**`. It records each step and **stops at the first step that is not
comfortable**, so a system that has broken is not pushed harder. The largest comfortable step is
the tested limit the **Capacity** page shows, in users, with the date and version it was measured
on.

**Allow the target first.** As for AMQP load, it is off by default. Declare the system as a
**named** entry under `targets.http_targets`, then list that name under the top-level
`load_allowed_targets`:

```yaml
targets:
  http_targets:
    api-lab:
      base_url: http://orders-api.lab.svc:8080   # a lab or a dedicated test deployment, never a live one
load_allowed_targets:
  api-lab:
    max_sessions: 200        # the largest step (users) a scenario may ask for; default 2000
```

An entry that names only a broker does not allow an HTTP ramp at a target of the same name. A
`base_url` with a `prod`, `production`, `prd` or `shared` segment is refused when the config loads.

⚠️ **Update the executor before you add an http entry.** An executor older than 0.3.66 accepts only
broker names under `load_allowed_targets` and checks that block when it loads the config, so an
http entry makes it refuse the **whole** config, not just the HTTP Load check.

**The scenario.** It names the target with `**Target**: <name>`, uses the layer `HTTP Load`, and
sends the request in its `## TRIGGER`. Each user keeps one connection open and repeats that request
back to back for the step.

````markdown
## Metadata
- **ID**: HTTPLOAD-001
- **Layer**: HTTP Load
- **Target**: api-lab

## TRIGGER
POST `/api/orders`
Content-Type: application/json
```json
{"sku": "A-1", "qty": 1}
```

## EXPECT
### Runnable
- every step is measured
- the smallest step is comfortable

## LOAD
- **Steps**: 10, 20, 40, 80
- **Step Duration Seconds**: 60
- **Ramp Seconds**: 10
- **Settle Seconds**: 20
- **Target P95 Ms**: 500
- **Max Error Rate**: 0.01
- **Must Sustain**: 20
````

| Key | Meaning | Default | Bounds |
|---|---|---|---|
| **Steps** | users per step, one run each; they must rise | required | 1 to 12 steps, each 1 to 2000 users, and at most the target's `max_sessions` |
| **Step Duration Seconds** | how long each step is held, ramp included | required | 10 to 3600 |
| **Ramp Seconds** | users start over this; excluded from the step's numbers | 10 | 0 to half the step |
| **Settle Seconds** | pause between steps | 30 | 0 to 600 |
| **Target P95 Ms** | a step whose response p95 is above this is not comfortable | required | |
| **Max Error Rate** | a step with more of its requests answered 400 or more, or not at all, is not comfortable | required | |
| **Must Sustain** | the check fails unless this step was reached and was comfortable | none | one of the **Steps** |
| **Think Time Ms** | each user waits this long after each request (v0.3.75 or later; [see pacing](#pacing-a-load-v0375-or-later)) | none | 1 to 600000; not with **Target Rate Per Minute** |
| **Target Rate Per Minute** | a cap on the requests of every step, shared by all users (v0.3.75 or later) | none | not with **Think Time Ms** |

`### Runnable` takes only `every step is measured` and `the smallest step is comfortable`. `Users`,
`Duration Seconds`, the AMQP-only keys and a `status=` bullet are refused by name: a request counts
as served when it is answered below 400.

**The verdict.** The check is `failed` if a step recorded no request, if even the smallest step was
not comfortable, or if a `Must Sustain` step was not reached or not comfortable. It is `degraded`
if every claim held but the target restarted during a step. Otherwise it `passed`: a ramp that
stops above its first step has **measured** a limit, and that is not a failure. A target that
refuses every connection is a target that broke (`failed`), not an Argus error.

**What is refused**, exactly as for AMQP load: a target you did not allow, or a step above its
`max_sessions` (status `error`, `refused before firing … Nothing was sent.`); an executor older
than 0.3.66; and `final`, `scheduled` and `rehearsal` runs. The executor also checks the step
limits again when it runs, so a profile that skipped validation is refused rather than sent.

**Where the results show.** The same places as an AMQP ramp: one record per step in the run's
`load_ramp` (`author_get_run_status`), with the driver `http`, users, the rates of requests started,
answered and served below 400, the request-to-response time quantiles, failures by class
(`status:<code>`, `timeout`, `transport`) with the reasons, the requests answered 429 as
`rate_limited` (v0.3.75 or later; they still count as failures), and the step the ramp stopped at.

⚠️ **A load result is only as good as the environment it names.** Write down, next to the numbers,
the environment (which cluster, whether it is the live system or a lab copy), its resources
(replicas, CPU and memory requests and limits, the broker's own limits), the load (rate, sessions,
message size, duration) and the build under test. Two results from differently sized environments
are not comparable.

## Reading a red

Triage one scenario at a time, saga first:

```bash
argus get-sagas --correlation-id <correlation-id>
argus tail-logs --correlation-id <correlation-id>
argus get-dashboard-url
argus get-report
```

`get-sagas` and `tail-logs` (the `get_sagas` and `get_tail_logs` tools) both refuse outright
without `--correlation-id` — there is no "show me everything" mode, deliberately: triage is scoped
to one scenario's own trail, not a grep across the whole run.

From v0.3.52 the id must be a **whole** correlation id, exactly as `get-report` shows it:
`tr-<run_id>-<scenario_id>-<8 hex>`. A prefix, a fragment or a pattern (`tr-`, for instance) is
refused, naming the shape it expects. Earlier versions took any text and matched it as a
substring, so a fragment could read every run in the window. This holds for every role.

Your system sees that id as the `X-Correlation-Id` header on an HTTP scenario's requests. From
v0.3.66 that includes every request of a chain scenario's `http` steps, poll re-attempts included.
Before v0.3.66 a chain step sent no such header, so `get-sagas`, `tail-logs` and the dashboard link
found nothing for a chain scenario. An MCP scenario's requests do not carry it yet. The header is
reserved: a scenario cannot set it, in any letter case.

Read `failure.observed` before changing anything. A red is the system telling you something —
never weaken an assertion to make it go green; the only honest reason to drop a check is proof
that it measures the harness rather than your system, and that proof belongs recorded in the
scenario itself.

**A green can be a skip.** `ok` reads the same whether a check ran or was silently skipped —
look at how long it took. A scenario that "passed" with no measurable duration didn't check
anything.

## What the Argus app shows

From v0.3.53 the Argus app has five places in its sidebar, each named by the question it answers.
**Environments**, **API Tokens**, **My workspaces** and **Onboarding & setup** are in the
**Settings** menu at the top right. The workspace switcher is at the top of the sidebar. The app
has a light and a dark theme and a phone layout, and a search box that finds run ids, commitment
ids and transaction hashes.

| Place | Question | What it shows |
|---|---|---|
| **Overview** | Is it OK? | One verdict and a tile per system. Health comes from **monitor** runs only: a run you start by hand never turns it red, a monitor that stopped firing turns it amber (late), and a system no monitor has measured reads "not measured", never green. Also **Needs a person**, the capacity card and the latest certified release. |
| **Capacity** | How much load can it take? | The measured limit of the latest completed load run for each system and target. |
| **Runs** | What happened? | Every run, on a timeline and in a table. |
| **Checks** | What is tested? | Your scenarios, on two tabs: **Catalog** lists every check, and **Coverage** lists each name your checks give in their `Covers` line, with the checks that cover it and their latest result. |
| **Proof** | Can I prove it? | Certified releases first, then every anchor. See [Ledger and certificates](/argus-ledger). |

- **Needs a person** lists what Argus works out by itself and also what you file. File an item with
  `author_file_attention` (`instance_id`, `severity` of `high`, `med` or `low`, `title`, `body`,
  `next_step`, and optionally `owner`, `ref` and an in-app `link`). Close it with
  `author_close_attention` and the `item_id` the first call returned. Items show to the authors of
  the workspace only. A builder never sees them.
- **One run drawer.** A run id, a bar on the timeline or a table row opens the run beside the page,
  on Runs and Overview.
- **Older runs.** The Runs timeline reaches runs older than the newest 500, and takes a date range.
  Runs has an **Anchored** column and filter. Runs, Checks and Trends can be filtered by test target.
- **Environments** shows one card per declared test target. A target's health comes from its
  scheduled monitor runs only.
- **Capacity details.** A run's page shows a **Load steps** table. A value the step did not measure
  reads "not measured", never 0. The Capacity page shows the largest step that was comfortable with
  every smaller step comfortable too, with the date and the version it was measured on.
- **Coverage.** A check's latest result there is the result of its latest run. A check that has not run
  since its `Covers` line was added reads "run not recorded" until it runs again. **Export to PDF** builds
  the PDF in your browser from what the tab shows; nothing is stored. See
  [Name what a check tests](#name-what-a-check-tests-v0377-or-later).
- **A runner id** is minted from **Settings → Environments**.

## Related

- [What Argus is](/argus) — the holdout, the two planes, the two modes
- [Set up a tester and a builder](/argus-session-setup) — the order, and the tokens each holds
- [Builder guide](/argus-builder-guide) — the other side of the holdout
- [Comparing systems](/argus-compare): one sealed set of checks against an old system and its rewrite
