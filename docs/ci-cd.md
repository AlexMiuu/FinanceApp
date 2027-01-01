# CI and CD

Part 1 is the CI pipeline as it now stands (`.github/workflows/ci.yml`). Part 2 is a design for CD,
not built yet, written for the Kubernetes setup in `docs/monitoring-plan.md` with an interim path for
the current single Docker host (`docs/deployment.md`).

---

## Part 1. CI, as built

### What runs

Every check is its own job, so they run in parallel: a run takes as long as its slowest job, and a
red check names exactly what broke.

```
changes ─┬─ backend (gateway)            ┐
         ├─ backend (user-service)       │
         ├─ backend (expense-service)    │  7 jobs: build, test, coverage (JaCoCo)
         ├─ backend (report-service)     │
         ├─ backend (quest-service)      │
         ├─ backend (notification-svc)   │
         ├─ backend (sharing-service)    ┘
         ├─ frontend-lint         (oxlint)
         ├─ frontend-typecheck    (tsc -b, and the domain module under strict)
         ├─ frontend-test         (Vitest with coverage)
         ├─ frontend-logic-check  (storage registry and DOM-free lib checks)
         └─ frontend-build        (vite build, bundle size into the run summary)
compose                           (both compose files parse and resolve)

coverage  ← backend, frontend-test   one table in the run summary
ci-ok     ← everything               the single check branch protection requires
images    ← ci-ok, pushes only       publish-images.yml, called as a reusable workflow
```

- **Triggers:** pull requests, and pushes to `main` and `dev`. Pushes to `dev` were not checked before,
  although they published images.
- **Change detection:** on a pull request, a frontend-only change skips the seven Maven jobs and a
  backend-only change skips the frontend jobs. Pushes to `main` and `dev` always run everything, since
  they are what gets published. Changes under `.github/` run both sides.
- **Cancelling:** a new push to a pull request cancels the previous run. Runs on `main` and `dev` always
  finish.
- **`ci-ok`** passes when everything that ran passed (skipped jobs are fine). Require this one check in
  branch protection instead of listing every job, so adding a job never means editing the settings.
- **Images are published only after `ci-ok`.** Before, `publish-images.yml` ran on every push to `main`
  and `dev` regardless of CI, so an image could ship from a commit that failed its tests. Now CI calls it
  after everything passed. Release tags (`v*`) and manual runs still publish directly: a tag points at a
  commit that already passed on `main`.
- **Frontend jobs share one setup** (`.github/actions/setup-frontend`): Node 22, the version the frontend
  image builds with (CI was on 20), and `npm ci` with the npm cache.

### Coverage

- **Backend:** JaCoCo, set once in `backend/pom.xml` for every module. `mvn verify` writes
  `target/site/jacoco/` (HTML and `jacoco.xml`).
- **Frontend:** `npm run test:coverage` (Vitest, V8) writes `frontend/coverage/` (HTML, lcov,
  `coverage-summary.json`).
- CI keeps each report as an artifact for 14 days and writes one table to the run summary
  (`.github/scripts/coverage_summary.py`).
- **Report only.** No threshold fails the build yet (decision C1).

Coverage on the day this was set up (lines, branches):

| Module | Lines | Branches |
|---|---|---|
| gateway | no tests | |
| user-service | 58.4 % | 65.4 % |
| expense-service | 70.4 % | 59.2 % |
| report-service | 69.7 % | 62.8 % |
| quest-service | 76.8 % | 76.4 % |
| notification-service | 65.6 % | 62.8 % |
| sharing-service | 73.2 % | 66.1 % |
| frontend | 6.3 % | 80.8 % |

Two things the numbers show:
- **The gateway has no tests at all**, and it holds the routing table and both rate limiters.
- **The frontend figure counts every file, components included, and no component has a test.** The
  Vitest suite covers the pure modules (domain, app logic, copy, routing); there is no DOM test
  environment. The honest number is low, and narrowing `include` to make it look better would hide that.

### What is not in CI yet

| Gap | Suggestion |
|---|---|
| Backend lint | No linter is set up. Options: **Spotless** with palantir or google-java-format (formatting only, auto-fixable), **Checkstyle** (style rules), **Error Prone** (bug patterns at compile time). Adding any of them would fail on today's code until a clean-up pass, so it needs a choice first (C2). |
| Component tests | Vitest with `jsdom` and Testing Library for the screens, starting with Shared and the public pages (C3). |
| Image build on pull requests | The image jobs run only after merge. A Dockerfile break would show after merge. A PR job that builds without pushing catches it earlier, at the cost of CI minutes. |
| Security | Dependabot (Maven, npm, Actions), CodeQL, a secret scanner (gitleaks), and an image scan (Trivy) before publishing. |
| End-to-end | The two-account sharing suite and the public funnel checks used while building are Playwright and Python scripts. As a nightly job against a compose stack they would catch cross-service breaks no unit test sees. |

---

## Part 2. CD design (not built)

### Principles

1. **Build once, promote the same image.** Every image is tagged with the commit SHA when CI passes.
   Staging and production run those exact images. Production never rebuilds.
2. **The cluster pulls; CI never pushes to it.** Deploying means changing the desired state in git.
   An agent in the cluster (Argo CD) applies it, so cluster credentials never live in GitHub.
3. **Every change is a commit you can revert.** Rolling back is a git revert, and the history is the
   audit log.
4. **The database only moves forward.** Migrations are written so the old and the new version of a
   service can run at the same time (below).

### Environments

| Environment | Where | Deploys | Gate |
|---|---|---|---|
| Local | `docker compose` | by hand | none |
| Staging | Kubernetes namespace `argali-staging` | every push to `dev` that passes CI | automatic |
| Production | Kubernetes namespace `argali-prod` (or a separate cluster) | a release tag `vX.Y.Z` on `main` | manual approval in a GitHub environment |

### Flow

```
PR ──► CI (ci-ok) ──► merge to dev ──► CI ──► images :sha-abc1234
                                                   │
                                                   ▼
                         deploy/values-staging.yaml: image tag = sha-abc1234   (bot commit)
                                                   │
                                         Argo CD syncs argali-staging
                                                   │
                                     post-sync smoke test Job ── fail ──► alert; revert the bump
                                                   │ pass
merge dev → main, tag v1.4.0 ──► release workflow ──► PR: values-production.yaml = sha-abc1234
                                                   │
                                   approval (GitHub environment "production")
                                                   │
                                         Argo CD syncs argali-prod
                                  (rolling update, readiness-gated, smoke test)
```

### The pieces

- **Helm chart** in `deploy/helm/argali`: one chart, one Deployment and Service per service, with the
  probes, requests and limits, and graceful shutdown from the monitoring plan (§4.1). Values files per
  environment: `values-staging.yaml`, `values-production.yaml`. Each holds image tags, replica counts,
  resources, hostnames and feature flags.
- **Argo CD**, installed in the cluster, watching `deploy/`. One Application per environment. Auto-sync
  for staging. Production auto-syncs too, but its values only change through an approved PR.
  (Flux is an equal alternative; Argo CD's UI helps when you operate alone.)
- **The staging tag bump:** a job at the end of CI on `dev` commits the new SHA to
  `values-staging.yaml`. Argo CD Image Updater can do the same without a commit from CI (C5).
- **Smoke tests:** an Argo CD post-sync hook, a Kubernetes Job that calls each service's readiness
  endpoint through the gateway and runs a few read-only API calls (sign-in page, `/oauth/providers`).
  A failure marks the sync degraded and alerts.
- **Secrets:** never in values files. Use **External Secrets Operator** (reading from the provider's
  secret manager) or **Sealed Secrets / SOPS** (encrypted in git), per C6. The JWT signing key, the
  database and RabbitMQ passwords and Google OAuth all live there.
- **Rollouts:** `maxUnavailable: 0`, `maxSurge: 1`. Readiness gates traffic, so a pod that cannot start
  never receives requests, and the old pod stays until the new one is ready. Canary releases (Argo
  Rollouts) are not worth it at this size.

### Rules the services must follow for this to be safe

1. **Expand, then contract, in migrations.** During a rolling update the old and new versions run side
   by side against one database. So one release adds (a column, a table, a nullable field), and a later
   release removes what is no longer read. Never rename or drop in the release that stops using it.
   Flyway already runs at start, and its lock table makes concurrent replicas safe.
2. **Consumers before publishers, for new events.** A RabbitMQ queue is declared by the service that
   consumes it, and a message sent to a binding that does not exist yet is dropped. When a release adds
   an event (`sharing.*` did), deploy the consuming services first, or in the same sync, before anything
   publishes it. Event payloads are already read loosely (unknown fields ignored), so adding fields is safe.
3. **Old clients keep working.** The frontend and the API deploy separately. An API change must accept
   what the previous frontend sends for one release.
4. **Single-replica caveats:** until the items in `docs/monitoring-plan.md` §8 are fixed, services with
   scheduled jobs, the WebSocket broker or in-memory rate limits stay at one replica. A rolling update
   then briefly runs two. That is safe for Flyway and requests, but a scheduled job can fire in both.
   The jobs run at fixed minutes (00:05, 00:15, 03:00, hourly, every minute for oaths), so a deploy
   should avoid those minutes, or the jobs need ShedLock first.

### Database safety

- A backup before every production deploy: a pre-sync Job running `pg_dump` to object storage, or the
  provider's snapshot if Postgres is managed.
- Restores are tested: the existing restore runbook in `docs/deployment.md`, repeated against staging
  once a month.

### Rollback

- **App:** revert the values commit (or pick the previous revision in Argo CD). The previous images are
  still in the registry, immutable by SHA.
- **Database:** forward only. Expand-then-contract means the previous version still runs against the
  newer schema, so rolling back the app never needs a down migration.

### Interim: the current single Docker host

Until Kubernetes, the same pipeline can deploy to the server from `docs/deployment.md`:

- A `deploy` job after `images` on release tags only, behind the `production` GitHub environment
  (manual approval).
- It connects over SSH with a key that can only run one forced command (`authorized_keys`
  `command="…"`), which pulls and restarts:
  `docker compose -f docker-compose.prod.yml --env-file .env pull && docker compose … up -d`.
- `TAG` is pinned to the release's SHA in `.env`, so what runs is exactly what CI passed.
- It waits for the health checks, then runs the same smoke calls as above.

This pushes into the server, which Principle 2 avoids on Kubernetes. On one box with a restricted
key, that is an acceptable trade.

### Supply chain (worth doing with CD)

- Sign images with **cosign** (keyless, GitHub OIDC) and attach an SBOM. Optionally have the cluster
  admit only signed images (policy-controller or Kyverno).
- Make GHCR tags immutable in practice: deploy by SHA, never by `latest`.
- Scan with Trivy before publishing; fail on critical fixable findings.

### Monitoring tie-in

- Argo CD sync status and health as metrics, with an alert when a sync stays degraded.
- A Grafana annotation for every deploy, so a spike on a dashboard lines up with the release that
  caused it.
- Alert on `kube_deployment_status_replicas_unavailable` during a rollout.

---

## Decisions

| # | Question | Options |
|---|---|---|
| C1 | Coverage thresholds? | Report only (now); a floor per module at today's numbers (never go down); or a target (e.g. 70 % lines for services). |
| C2 | Backend lint? | Spotless (format), Checkstyle (style), Error Prone (bug patterns), or a combination. |
| C3 | Component tests in the frontend? | Add jsdom and Testing Library now, or after the store is replaced (BUILD-PLAN step 9). |
| C4 | GitOps tool? | Argo CD (recommended) or Flux. |
| C5 | How staging gets new tags? | A bot commit from CI, or Argo CD Image Updater. |
| C6 | Secrets? | External Secrets Operator (with a cloud secret manager), or Sealed Secrets / SOPS in git. |
| C7 | Production trigger? | A release tag on `main` (recommended), or every merge to `main` with approval. |

## Settings to change on GitHub (not in the repo)

- Branch protection on `main` and `dev`: require the **`ci-ok`** check, and require pull requests.
- An environment called `production` with required reviewers, for the deploy job (CD).
- Actions permissions: keep the default token read-only. The workflows ask for `packages: write` only
  where images are pushed.
