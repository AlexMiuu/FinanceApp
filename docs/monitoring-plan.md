# Monitoring Argali on Kubernetes: a plan

**Status:** plan only. Nothing here is built yet.
**Goal:** when a container fails or misbehaves, know **that** it happened within minutes, and be able
to say **why** and **how** without SSH-ing anywhere: from a dashboard, an alert, and the logs and
traces behind them.

## 1. What exists today

| Area | Today | Gap for Kubernetes |
|---|---|---|
| Health | Every service exposes `/actuator/health` with liveness and readiness groups (`probes.enabled: true`). | No startup probe guidance; readiness does not check Postgres or RabbitMQ. |
| Metrics | None. No Micrometer registry. | Nothing to scrape: no JVM memory, request rates, error rates, queue depth. |
| Logs | Plain-text Spring Boot console logs. NFR-4 audit: no money or personal data in any log line. | Not machine-parseable; no trace id to tie one request's lines across services. |
| Tracing | None. | A request crosses the gateway, a service and RabbitMQ with no way to follow it. |
| Failure handling | Every RabbitMQ listener catches and logs ("no DLQ") and events are published best-effort. | The failures are invisible unless someone reads logs: no counter, no alert. |
| Compose | `restart: unless-stopped`, `mem_limit` 700 MB, `-XX:MaxRAMPercentage=70`. | Kubernetes replaces all of this with probes, requests/limits and its own restart policy. |

The last two rows matter most. Argali was designed to degrade quietly (swallow, log, carry on). That
keeps it running, but it also hides failures. Monitoring has to make them loud.

## 2. The failures this must explain

"Why and how containers fail" on Kubernetes comes down to a short list. Each needs a signal:

| Failure | What Kubernetes says | Likely Argali cause | Signal that explains it |
|---|---|---|---|
| Killed for memory | `OOMKilled`, exit code 137 | JVM heap plus metaspace plus threads over the limit. Six JVMs at ~500 MB each are the whole cost. | `kube_pod_container_status_last_terminated_reason`, container memory vs limit, JVM heap and non-heap. |
| Crash loop | `CrashLoopBackOff`, exit code 1 | Missing secret, Postgres or RabbitMQ unreachable at boot, Flyway migration failure. | Previous container's logs (`kubectl logs --previous`), termination message, restart count. |
| Killed by its own probe | Liveness probe failed, exit code 143 | Spring Boot takes 15–40 s to start. Without a startup probe, liveness kills it mid-boot, forever. | Probe failure events, restart count with no OOM. |
| Up but not serving | Readiness failing, no endpoints | Database or broker down, connection pool exhausted. | Readiness state, Hikari pool metrics, 503s at the gateway. |
| Serving errors | Nothing: the pod looks healthy | Exceptions, bad deploys, a downstream service down. | 5xx rate per route and service, exception logs, traces. |
| Silently dropping work | Nothing at all | A listener catches an exception, or an event publish fails. | **Needs new counters (§4.2)**: today this is only a log line. |
| Stuck work | Nothing | Erasure requests stay `PENDING`; messages pile up in a queue. | Queue depth, oldest pending erasure. |
| Cannot schedule | `Pending`, `FailedScheduling` | Requests larger than free node capacity. | Pending pods, node allocatable vs requested. |
| Image or config | `ImagePullBackOff`, `CreateContainerConfigError` | Wrong tag or registry credentials; a missing Secret or ConfigMap key. | Pod events, kube-state-metrics waiting reason. |
| Node trouble | Evicted, `NodeNotReady` | Memory or disk pressure on a small node. | node-exporter, eviction events. |

## 3. The stack

Recommended: the Grafana open-source stack, installed with Helm into a `monitoring` namespace.

| Need | Tool | Why this one |
|---|---|---|
| Metrics and alert rules | **kube-prometheus-stack**: Prometheus, Alertmanager, Grafana, kube-state-metrics, node-exporter | The standard. kube-state-metrics is what turns "OOMKilled" and "CrashLoopBackOff" into numbers you can alert on. |
| Logs | **Loki**, with **Grafana Alloy** as the collector (one DaemonSet) | Reads every container's stdout. Cheap, since it indexes labels not text. Same Grafana as metrics. |
| Traces | **Tempo**, fed by OpenTelemetry | Follow one request from the gateway through a service and across RabbitMQ. |
| Kubernetes events | Alloy's events source into Loki | Events (OOM, probe failures, evictions) expire after an hour in Kubernetes. Keeping them answers "what happened at 3 am". |

**Footprint, honestly:** that stack wants roughly 1.5–2.5 GB of memory, against Argali's ~3.2 GB. On a
small cluster that is a real cost. The alternative is **Grafana Cloud's free tier** (hosted Prometheus,
Loki and Tempo, with limits on series, log volume and retention): only Alloy runs in the cluster. Pick
an EU region either way, since log lines carry user ids (§6). This is the first decision in §9.

## 4. Changes to the services

### 4.1 Before the first deploy (needed to see anything)

1. **Metrics endpoint.** Add `micrometer-registry-prometheus` to every service and expose
   `health,info,prometheus` on a **separate management port** (e.g. 8090), so the gateway never routes
   it publicly. Tag every metric with `application` (the service name).
   That one dependency brings JVM memory and GC, threads, HTTP server latency and status codes,
   Hikari pool usage, RabbitMQ listener metrics, and Spring Cloud Gateway route metrics.
2. **Structured logs.** Spring Boot 3.4+ writes JSON logs with one property:
   `logging.structured.format.console: ecs`. No logback file needed. Loki can then filter by level,
   logger and service without regular expressions.
3. **Probes that fit a JVM:**
   - `startupProbe` on `/actuator/health/liveness`, failureThreshold × period ≈ 120 s, so a slow boot is
     never killed.
   - `livenessProbe` on `/actuator/health/liveness`, **not** including the database or broker. If
     Postgres goes down, restarting every service does not help; it makes things worse.
   - `readinessProbe` on `/actuator/health/readiness` with `db` and `rabbit` added to the readiness
     group, so a pod that cannot reach them stops receiving traffic.
4. **Memory the JVM can live within.** Set requests and limits per service (start at request 512 Mi,
   limit 768 Mi, and tune from the dashboards). Keep `MaxRAMPercentage` around 70 so heap plus
   non-heap fits, and add `-XX:+ExitOnOutOfMemoryError`: a JVM that runs out of heap should die and be
   replaced, not limp on. Optionally `-XX:+HeapDumpOnOutOfMemoryError` to a small volume.
5. **Say why it died.** `terminationMessagePolicy: FallbackToLogsOnError` puts the last log lines into
   `kubectl describe pod` when a container exits with an error.
6. **Shut down cleanly.** `server.shutdown: graceful` with a 20 s timeout, and a short `preStop` sleep,
   so rolling deploys do not cut requests or half-processed messages.

### 4.2 Make the silent failures loud (Argali-specific)

These are the gaps only this codebase has:

| Today | Add |
|---|---|
| ~15 listeners catch, log and ack on failure. | A counter `argali_listener_failures_total{queue}` incremented in each catch. Better still, move to DLQs (below). |
| `EventRelay` and the publishers log "Failed to publish" and continue. | `argali_event_publish_failures_total{routing_key}`. |
| Erasure requests can sit `PENDING` if an ack is lost. | A gauge `argali_erasure_pending_oldest_seconds` in user-service. Alert past one hour: this is a GDPR obligation. |
| Webhook deliveries retry then dead-letter. | Counters for delivered, retried and dead-lettered, by outcome. |
| Sharing proposals and invitations expire quietly. | Nothing needed: these are user states, not failures. |

**Dead-letter queues** are the real fix for the listeners. Today a poison message is logged and dropped.
A DLQ per queue keeps it, the listener can rethrow, and the alert becomes "messages in any DLQ > 0".
The RabbitMQ Prometheus plugin (`rabbitmq_prometheus`) then gives queue depth, consumers and DLQ
sizes for free.

### 4.3 Tracing

Add `micrometer-tracing-bridge-otel` and `opentelemetry-exporter-otlp`, sending to Tempo (or Alloy).
Trace and span ids then appear in every JSON log line automatically, and RabbitMQ hops are
propagated by Spring AMQP's observation support (`spring.rabbitmq.listener.simple.observation-enabled`
and `spring.rabbitmq.template.observation-enabled`). One click goes from an error log line to the whole
request. Sample about 10 % in production; keep 100 % of error traces if using tail sampling in Alloy.

## 5. What you look at and what wakes you up

### Dashboards (Grafana)

1. **Cluster and pods**: restarts, last termination reason, OOM kills, pending pods, memory and CPU
   against requests and limits, per service. *This is the "why did my container fail" board.* Most of
   it comes ready-made with kube-prometheus-stack.
2. **JVM per service**: heap and non-heap against the container limit, GC pauses, threads, startup time.
3. **HTTP**: requests, error rate, p95 latency per service and per gateway route.
4. **Messaging**: queue depth, consumers per queue, DLQ sizes, listener and publish failure counters.
5. **Data**: Hikari active and pending connections; Postgres through `postgres-exporter` (connections,
   slow queries, database size, replication if any).
6. **Product health** (counts only, never amounts): sign-ups, erasures pending, webhook outcomes.

### Alerts (Alertmanager)

Page-worthy (something is broken now):

| Alert | Condition |
|---|---|
| Pod crash looping | restarts > 3 in 15 min |
| Container OOM-killed | last termination reason `OOMKilled` |
| Service unavailable | no ready pods for a Deployment for 5 min |
| Error rate | 5xx > 5 % of requests for 10 min at the gateway |
| Postgres or RabbitMQ down | exporter `up == 0` or not ready for 5 min |
| Dead letters | any DLQ depth > 0 |

Ticket-worthy (look at it today):

| Alert | Condition |
|---|---|
| Memory near limit | working set > 90 % of the limit for 30 min |
| Listener or publish failures | counter increased in the last hour |
| Erasure stuck | oldest pending erasure > 1 h |
| Queue backlog | depth rising for 15 min |
| Certificate expiry | TLS certificate expires in under 14 days |
| Disk | PersistentVolume > 80 % full |

Route page-worthy alerts to your phone (Telegram, Pushover or e-mail), ticket-worthy ones to e-mail.
Each alert links a short runbook (§7).

Add **one check from outside**: an uptime probe (Blackbox exporter in the cluster, or a free external
monitor) on the public URL and `/api/v1/auth/oauth/providers`. It catches the failure every in-cluster
signal misses: DNS, ingress or certificate problems.

## 6. Privacy in the monitoring pipeline

The app already keeps money and personal data out of logs (NFR-4). The pipeline must not undo that:

- Never log request or response bodies at the ingress or gateway, and keep Hibernate SQL parameter
  logging off in every environment.
- **No user ids as metric labels.** They are personal data, and every id would become a separate time
  series. Counts per service, route and outcome only.
- Logs carry user ids (UUIDs) today. Keep log retention short (14–30 days), in an EU region, and add
  the log store to `docs/records-of-processing.md`. An erasure cannot reach into old log lines, so short
  retention is what makes that acceptable.
- Trace attributes follow the same rule: route templates (`/api/v1/sharing/goals/{id}`), never values.
- Grafana behind sign-in, not public.

## 7. "Why did it fail": the runbook the dashboards support

1. **Is it the pod, or the app?** Dashboard 1: restarts and last termination reason.
   - `OOMKilled` (137): JVM dashboard. Did heap grow (a leak, a big export), or is the limit simply too
     low for heap plus non-heap? Raise the limit or lower `MaxRAMPercentage`.
   - Error (1) at start: `kubectl logs <pod> --previous`, or Loki filtered to that pod. Usually a Secret,
     the database or Flyway.
   - 143 with probe failures in events: the startup probe is too short, or the app hangs.
2. **Serving but failing?** HTTP dashboard, then the error logs for that service, then the trace.
3. **Nothing is failing but something did not happen** (a notification, an erasure, a shared expense not
   counting against a day): the messaging dashboard, DLQs and the failure counters from §4.2.

## 8. Found while planning: must fix before running more than one replica

None of these show on a single Docker host, and all of them break quietly on Kubernetes:

1. **The signing key must be a Secret.** With no `AUTH_JWT_PRIVATE_KEY_PEM`, user-service generates a
   key at start. Every restart signs everyone out, and two replicas sign with different keys, so half
   the requests fail. The production compose file already requires it; the Kubernetes manifests must too.
2. **Scheduled jobs run in every replica.** Recurring expenses (`RecurringExpenseJobs`), quest and oath
   evaluation, weather and macro jobs all use plain `@Scheduled`. Two replicas of expense-service post
   every recurring expense twice. Fix with ShedLock (a lock table in each service's database), or keep
   those services at one replica.
3. **WebSocket pushes are per pod.** notification-service uses Spring's in-memory simple broker, so a
   push only reaches users connected to the same pod. Keep one replica, or move to RabbitMQ's STOMP
   relay.
4. **Rate limits are per pod.** The gateway's token buckets and sharing-service's invite attempt limit
   are in memory, so N replicas allow N times the rate. Acceptable at first; note it, or move them to a
   shared store later.
5. **Flyway on start is fine.** Concurrent replicas take Flyway's lock, so that one is already safe.

## 9. Decisions for you

| # | Question | Options |
|---|---|---|
| M1 | Where does monitoring run? | Self-hosted stack in the cluster (about 2 GB more memory; full control) or Grafana Cloud free tier (only an agent in the cluster; limits on volume and retention). |
| M2 | What cluster? | Managed (EKS, GKE, AKS, or a smaller EU provider's managed Kubernetes) or a single-node k3s on a VPS. This changes node-level monitoring and what the provider already gives you. |
| M3 | Where do alerts go? | E-mail, Telegram, Pushover, Slack, or several. |
| M4 | Replicas | One replica per service at first (simplest: avoids §8.2–8.4), or fix §8 first and run two. |
| M5 | Log retention | 14 or 30 days. |

## 10. Order of work

1. The §4.1 changes plus Kubernetes manifests (Helm chart or Kustomize) with probes, resources and
   Secrets. Deploy, and check that an OOM, a crash loop and a failed probe each show up with their
   reason.
2. The monitoring stack (per M1), with dashboards 1–3 and the page-worthy alerts.
3. The §4.2 failure counters, DLQs and the RabbitMQ exporter, with the messaging dashboard and alerts.
4. Tracing (§4.3).
5. The §8 fixes, before raising any replica count above one.

Each step ends with a drill: break something on purpose (lower a memory limit, stop Postgres, publish a
poison message) and confirm the alert fires and the dashboard explains it.
