# @template/server

Fastify + tRPC server with structured logging, error handling, and health checks.

## Quick Start

```bash
pnpm dev
```

Server runs at http://localhost:3000

## Health Checks

- `GET /health/live` — container alive
- `GET /health/ready` — ready for traffic

## Environment

- LOG_LEVEL: debug | info | warn | error
- CORS_ORIGIN: allowed origins
- DB_*: OracleDB (optional)

See .env.example for complete list.

## Structure

- src/shared/ — logger, errors, health types
- src/infrastructure/ — database pool, repositories
- src/presentation/ — routes, middleware
- src/index.ts — Fastify app entry

## Testing

```bash
pnpm test
```

## Docker

```bash
docker-compose up
```

## Principles

- ✅ Structured logging (Pino + correlation IDs)
- ✅ Typed error handling (AppError)
- ✅ Health checks (liveness + readiness)
- ✅ Graceful shutdown (10s timeout)
- ✅ Prepared statements (SQL injection prevention)
