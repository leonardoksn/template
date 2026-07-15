# Task 5: docker-compose.yml for Server Dev — Report

## Status: DONE_WITH_CONCERNS

## What was done

- Created/overwrote `apps/server/docker-compose.yml` with the exact content
  specified in the task (both `server` and `oracle` services, `version: '3.8'`,
  env-var interpolation with defaults, healthchecks, `oracle_data` volume).
- Validated the compose file itself with `docker compose config` (exit 0,
  no warnings other than the harmless "obsolete `version` attribute" notice
  from Compose v2/v5). Variable interpolation resolves correctly — e.g.
  `CORS_ORIGIN` picks up `http://localhost:3001` from the existing
  `apps/server/.env` file, so it will pass the `CORS_ORIGIN: z.url()` zod
  validation in `packages/env/src/server.ts` at runtime.
- Verified `/health/live` (in `src/presentation/routes.ts`) does not touch the
  database, so `depends_on: [oracle]` (service_started, not health-gated) is
  sufficient for the healthcheck to succeed once the server process is up —
  no DB-readiness race expected.
- Committed the file in isolation (`git diff --stat` confirmed only
  `apps/server/docker-compose.yml` changed) — commit `cc947bf`
  `chore(server): add docker-compose for local development`.

## What could not be validated

Step 2 (`docker-compose up -d && sleep 5 && curl .../health/live && docker-compose down`)
could not complete successfully. The build fails **before** the compose file
is exercised at all:

```
#3 [internal] load metadata for docker.io/library/node:20-distroless
#3 ERROR: docker.io/library/node:20-distroless: not found
failed to solve: node:20-distroless: failed to resolve source metadata for
docker.io/library/node:20-distroless: docker.io/library/node:20-distroless: not found
```

Root cause: `apps/server/Dockerfile` currently references a base image tag
`node:20-distroless`, which does not exist (Node.js does not publish an
official `-distroless` tag under `docker.io/library/node`). This is **not**
the file this task owns — `git status` shows `apps/server/Dockerfile` as a
separate, uncommitted, in-progress modification (presumably from a different
task in this same working tree; the repo has other concurrent/uncommitted
changes outside this task's scope, e.g. `apps/fumadocs/vite.config.ts`).

I did not touch `Dockerfile` per scope boundaries (Task 5 only covers
`docker-compose.yml`) and to avoid clobbering another task's in-flight edit.

Once the Dockerfile's base image is fixed (e.g. to a valid tag such as
`node:20-alpine` for the runtime stage too, or a correct distroless image
reference like `gcr.io/distroless/nodejs20-debian12`), the compose file as
written is expected to work: `docker compose config` shows correct service
wiring, port mapping, env defaults, and healthcheck commands for both
services.

## Recommendation

Re-run the Step 2 smoke test after `apps/server/Dockerfile` is fixed/committed
by its owning task, to get an end-to-end confirmation. No changes to
`docker-compose.yml` are anticipated to be needed for that re-test.

## Commit

`cc947bf` — `chore(server): add docker-compose for local development`
