# Refactor apps/server with Template Principles

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor `apps/server` to adopt core template principles (structured logging, error handling, health checks, graceful shutdown, OracleDB pool ready) while keeping Fastify, tRPC, and monorepo integration intact.

**Architecture:** Preserve existing Fastify + tRPC + `@template/env` + `@template/api` structure. Add alongside: Pino structured logging, custom AppError handling, liveness/readiness probes, graceful shutdown handler, OracleDB pool abstraction (optional). Maintain workspace package dependencies.

**Tech Stack:**
- Fastify (HTTP framework — kept)
- tRPC (RPC layer — kept)
- Pino (structured logging — new)
- Custom AppError (error handling — new)
- OracleDB v6 pool (optional — can be added per future requirements)
- Existing: @template/env, @template/api, @template/config (workspace packages)

## Global Constraints

- All code must be TypeScript with `strict: true`
- No `any` types allowed
- Prepared statements mandatory (SQL injection prevention)
- All endpoints logged with correlation IDs
- Graceful shutdown with 10s timeout
- Commits follow conventional commits format

---

## File Structure

```
apps/server/
├── src/
│   ├── shared/
│   │   ├── config/
│   │   │   └── env.ts (imports from @template/env, adds server-specific validation)
│   │   ├── errors/
│   │   │   └── AppError.ts (custom error class)
│   │   ├── logger/
│   │   │   └── index.ts (Pino setup + correlation ID middleware)
│   │   ├── health/
│   │   │   └── index.ts (health status types)
│   │   └── types.ts
│   ├── infrastructure/
│   │   ├── database/
│   │   │   ├── pool.ts (OracleDB pool — optional, for future use)
│   │   │   └── connection.ts (connection wrapper)
│   │   └── repositories/
│   │       └── baseRepository.ts (generic repository — optional)
│   ├── presentation/
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts (Fastify error handler)
│   │   │   ├── logger.ts (Pino + correlation ID)
│   │   │   └── healthRoutes.ts
│   │   └── routes.ts (health check routes only, tRPC routes unchanged)
│   └── index.ts (refactored Fastify setup)
├── tests/
│   ├── unit/
│   │   └── shared/
│   │       ├── logger.test.ts
│   │       └── env.test.ts
│   └── integration/
│       └── health.test.ts
├── Dockerfile (refactored with multi-stage + distroless)
├── docker-compose.yml (local dev with OracleDB service — NEW)
├── tsconfig.json (inherits from @template/config)
├── package.json (updated dependencies only — Pino, OracleDB, Zod added if needed)
└── .env.example (updated with OracleDB vars)
```

---

## Task 1: Add Shared Infrastructure (Logger, Errors, Health)

**Files:**
- Create: `src/shared/logger/index.ts`
- Create: `src/shared/errors/AppError.ts`
- Create: `src/shared/health/index.ts`
- Create: `src/shared/types.ts`
- Create: `tests/unit/shared/logger.test.ts`
- Create: `tests/unit/shared/errors.test.ts`

**Interfaces:**
- Produces: `initializeLogger()`, `getLogger()`, `pinoFastifyMiddleware()`
- Produces: `AppError` class, error constructors
- Produces: `HealthStatus` type interface

- [ ] **Step 1: Create src/shared/logger/index.ts**

```typescript
import pino from 'pino'
import pinoHttp from 'pino-http'
import { v4 as uuidv4 } from 'uuid'
import type { Logger } from 'pino'
import type { FastifyRequest, FastifyReply } from 'fastify'

let logger: Logger

export function initializeLogger(level: string = 'info'): Logger {
  logger = pino({
    level,
    timestamp: pino.stdTimeFunctions.isoTime,
    transport:
      process.env.NODE_ENV === 'production'
        ? undefined
        : {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            },
          },
  })
  return logger
}

export function getLogger(): Logger {
  if (!logger) {
    throw new Error('Logger not initialized. Call initializeLogger() first.')
  }
  return logger
}

export function pinoFastifyMiddleware() {
  return pinoHttp({
    logger: getLogger(),
    genReqId: (req: FastifyRequest) => {
      const correlationId = req.headers['x-correlation-id'] as string
      return correlationId || uuidv4()
    },
    customSuccessMessage: (req: FastifyRequest, res: FastifyReply) => {
      return `${req.method} ${req.url} ${res.statusCode}`
    },
    customErrorMessage: (req: FastifyRequest, res: FastifyReply, error: Error) => {
      return `${req.method} ${req.url} ${res.statusCode} - ${error.message}`
    },
  })
}

export function correlationIdMiddleware() {
  return async (req: FastifyRequest, res: FastifyReply) => {
    const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4()
    req.id = correlationId
    res.header('x-correlation-id', correlationId)
  }
}

declare global {
  namespace FastifyInstance {
    interface FastifyRequest {
      id: string
    }
  }
}
```

- [ ] **Step 2: Create src/shared/errors/AppError.ts**

```typescript
export class AppError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly context?: Record<string, unknown>

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    context?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.context = context

    Object.setPrototypeOf(this, AppError.prototype)
  }

  toJSON() {
    return {
      error: {
        message: this.message,
        code: this.code,
        ...(process.env.NODE_ENV === 'development' && { context: this.context }),
      },
    }
  }
}

export const ValidationError = (message: string, context?: Record<string, unknown>) =>
  new AppError(message, 400, 'VALIDATION_ERROR', context)

export const NotFoundError = (message: string = 'Resource not found') =>
  new AppError(message, 404, 'NOT_FOUND')

export const UnauthorizedError = (message: string = 'Unauthorized') =>
  new AppError(message, 401, 'UNAUTHORIZED')

export const ConflictError = (message: string, context?: Record<string, unknown>) =>
  new AppError(message, 409, 'CONFLICT', context)
```

- [ ] **Step 3: Create src/shared/health/index.ts**

```typescript
export interface HealthStatus {
  status: 'ok' | 'degraded' | 'down'
  timestamp: string
  checks: {
    database?: {
      status: 'ok' | 'error'
      responseTime: number
      message?: string
    }
  }
}
```

- [ ] **Step 4: Create src/shared/types.ts**

```typescript
// Shared type exports
```

- [ ] **Step 5: Create tests/unit/shared/logger.test.ts**

```typescript
import { initializeLogger, getLogger, correlationIdMiddleware } from '../../../src/shared/logger'
import type { FastifyRequest, FastifyReply } from 'fastify'

describe('Logger', () => {
  beforeEach(() => {
    jest.resetModules()
  })

  it('should initialize logger', () => {
    const logger = initializeLogger('info')
    expect(logger).toBeDefined()
  })

  it('should get initialized logger', () => {
    initializeLogger()
    const logger = getLogger()
    expect(logger).toBeDefined()
  })

  it('should throw if logger not initialized', () => {
    jest.resetModules()
    const { getLogger: getUninitialized } = require('../../../src/shared/logger')
    expect(() => getUninitialized()).toThrow('Logger not initialized')
  })

  it('should add correlation ID via middleware', async () => {
    const req = { headers: {} } as unknown as FastifyRequest
    const res = {
      header: jest.fn().mockReturnThis(),
    } as unknown as FastifyReply

    const middleware = correlationIdMiddleware()
    await middleware(req, res)

    expect(req.id).toBeDefined()
    expect(res.header).toHaveBeenCalledWith('x-correlation-id', expect.any(String))
  })
})
```

- [ ] **Step 6: Create tests/unit/shared/errors.test.ts**

```typescript
import {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
} from '../../../src/shared/errors/AppError'

describe('AppError', () => {
  it('should create error with defaults', () => {
    const error = new AppError('Something failed')
    expect(error.statusCode).toBe(500)
    expect(error.code).toBe('INTERNAL_ERROR')
  })

  it('should create ValidationError', () => {
    const error = ValidationError('Email required')
    expect(error.statusCode).toBe(400)
    expect(error.code).toBe('VALIDATION_ERROR')
  })

  it('should create NotFoundError', () => {
    const error = NotFoundError()
    expect(error.statusCode).toBe(404)
  })

  it('should convert to JSON', () => {
    const error = new AppError('Test', 400, 'TEST_ERROR', { field: 'email' })
    const json = error.toJSON()
    expect(json.error.code).toBe('TEST_ERROR')
  })
})
```

- [ ] **Step 7: Update package.json dependencies**

Add to `apps/server/package.json`:
```json
{
  "dependencies": {
    "pino": "^8.17.0",
    "pino-http": "^8.6.0",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "@types/uuid": "^9.0.7"
  }
}
```

Then run: `pnpm install`

- [ ] **Step 8: Run tests**

```bash
cd /home/leo/projects/template/apps/server
pnpm test -- tests/unit/shared
```

Expected: All tests pass.

- [ ] **Step 9: Commit**

```bash
git add src/shared tests/unit/shared package.json pnpm-lock.yaml
git commit -m "feat(server): add shared infrastructure (logger, errors, health)"
```

---

## Task 2: Refactor index.ts with Middleware & Health Routes

**Files:**
- Modify: `src/index.ts`
- Create: `src/presentation/middleware/errorHandler.ts`
- Create: `src/presentation/routes.ts`
- Create: `tests/integration/health.test.ts`

**Interfaces:**
- Consumes: `initializeLogger`, `getLogger`, `correlationIdMiddleware`, `AppError`
- Produces: Refactored Fastify app with health checks and graceful shutdown

- [ ] **Step 1: Create src/presentation/middleware/errorHandler.ts**

```typescript
import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify'
import { AppError } from '../../shared/errors/AppError'
import { getLogger } from '../../shared/logger'

export async function errorHandler(
  error: FastifyError | AppError | Error,
  req: FastifyRequest,
  res: FastifyReply
) {
  const logger = getLogger()
  const correlationId = req.id

  if (error instanceof AppError) {
    logger.warn(
      {
        correlationId,
        code: error.code,
        statusCode: error.statusCode,
        context: error.context,
      },
      error.message
    )

    return res.status(error.statusCode).send(error.toJSON())
  }

  const message = error instanceof Error ? error.message : 'Unknown error'
  logger.error(
    {
      correlationId,
      stack: error instanceof Error ? error.stack : undefined,
    },
    message
  )

  res.status(500).send({
    error: {
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
    },
  })
}
```

- [ ] **Step 2: Create src/presentation/routes.ts**

```typescript
import type { FastifyInstance } from 'fastify'
import { getLogger } from '../shared/logger'
import type { HealthStatus } from '../shared/health'

export async function registerHealthRoutes(fastify: FastifyInstance) {
  const logger = getLogger()

  fastify.get('/health/live', async (request, reply) => {
    const health: HealthStatus = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      checks: {},
    }
    return reply.status(200).send(health)
  })

  fastify.get('/health/ready', async (request, reply) => {
    const health: HealthStatus = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      checks: {},
    }
    return reply.status(200).send(health)
  })
}
```

- [ ] **Step 3: Modify src/index.ts**

```typescript
import fastifyCors from '@fastify/cors'
import { createContext } from '@template/api/context'
import { appRouter, type AppRouter } from '@template/api/routers/index'
import { env } from '@template/env/server'
import { fastifyTRPCPlugin, type FastifyTRPCPluginOptions } from '@trpc/server/adapters/fastify'
import Fastify from 'fastify'
import { initializeLogger, getLogger, correlationIdMiddleware, pinoFastifyMiddleware } from './shared/logger'
import { errorHandler } from './presentation/middleware/errorHandler'
import { registerHealthRoutes } from './presentation/routes'

async function start() {
  // Initialize logger
  initializeLogger(env.LOG_LEVEL || 'info')
  const logger = getLogger()

  logger.info({ env: process.env.NODE_ENV }, 'Starting server')

  // Create Fastify instance
  const fastify = Fastify({
    logger: pinoFastifyMiddleware(),
  })

  // Middleware
  fastify.register(fastifyCors, {
    origin: env.CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
    credentials: true,
    maxAge: 86400,
  })

  await fastify.register(correlationIdMiddleware)

  // Health routes
  await registerHealthRoutes(fastify)

  // tRPC routes
  fastify.register(fastifyTRPCPlugin, {
    prefix: '/trpc',
    trpcOptions: {
      router: appRouter,
      createContext,
      onError({ path, error }) {
        logger.error({ path }, error)
      },
    } satisfies FastifyTRPCPluginOptions<AppRouter>['trpcOptions'],
  })

  // Legacy root route
  fastify.get('/', async () => {
    return 'OK'
  })

  // Error handler
  fastify.setErrorHandler(errorHandler)

  // Graceful shutdown
  let isShuttingDown = false

  async function gracefulShutdown(signal: string) {
    if (isShuttingDown) return
    isShuttingDown = true

    logger.info({ signal }, 'Graceful shutdown initiated')

    const shutdownTimeout = setTimeout(() => {
      logger.warn('Shutdown timeout exceeded, force closing')
      process.exit(1)
    }, 10000)

    try {
      await fastify.close()
      logger.info('Fastify closed')
      clearTimeout(shutdownTimeout)
      process.exit(0)
    } catch (error) {
      logger.error({ error }, 'Error during graceful shutdown')
      process.exit(1)
    }
  }

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
  process.on('SIGINT', () => gracefulShutdown('SIGINT'))

  // Start server
  await fastify.listen({ port: 3000, host: '0.0.0.0' })
  logger.info('Server listening on port 3000')
}

start().catch((error) => {
  const logger = getLogger()
  logger.error({ error }, 'Failed to start server')
  process.exit(1)
})
```

- [ ] **Step 4: Create tests/integration/health.test.ts**

```typescript
import { describe, it, expect, beforeAll } from '@jest/globals'
import Fastify from 'fastify'
import { initializeLogger } from '../../src/shared/logger'
import { registerHealthRoutes } from '../../src/presentation/routes'

describe('Health Routes', () => {
  let fastify: ReturnType<typeof Fastify>

  beforeAll(async () => {
    initializeLogger('error')
    fastify = Fastify()
    await registerHealthRoutes(fastify)
  })

  it('should return 200 for liveness', async () => {
    const res = await fastify.inject({
      method: 'GET',
      url: '/health/live',
    })
    expect(res.statusCode).toBe(200)
    const body = JSON.parse(res.body)
    expect(body.status).toBe('ok')
  })

  it('should return 200 for readiness', async () => {
    const res = await fastify.inject({
      method: 'GET',
      url: '/health/ready',
    })
    expect(res.statusCode).toBe(200)
    const body = JSON.parse(res.body)
    expect(body.status).toBe('ok')
  })
})
```

- [ ] **Step 5: Install test dependencies if needed**

Check if `@jest/globals` is in devDependencies. If not:
```bash
pnpm add -D @jest/globals
```

- [ ] **Step 6: Run tests**

```bash
cd /home/leo/projects/template/apps/server
pnpm test -- tests/integration
```

Expected: Both health tests pass.

- [ ] **Step 7: Run dev server and verify health endpoints**

```bash
cd /home/leo/projects/template/apps/server
pnpm dev &
sleep 2
curl http://localhost:3000/health/live
curl http://localhost:3000/health/ready
```

Expected: Both return 200 with `{ status: 'ok', timestamp: '...', checks: {} }`

- [ ] **Step 8: Commit**

```bash
git add src/presentation src/index.ts tests/integration
git commit -m "feat(server): refactor with middleware, health checks, graceful shutdown"
```

---

## Task 3: Add OracleDB Pool (Optional Infrastructure)

**Files:**
- Create: `src/infrastructure/database/pool.ts`
- Create: `src/infrastructure/database/connection.ts`
- Create: `tests/integration/database.test.ts`
- Update: `package.json`, `.env.example`

**Interfaces:**
- Produces: `initializePool()`, `getPool()`, `closePool()`, `getConnection()`

- [ ] **Step 1: Create src/infrastructure/database/pool.ts**

```typescript
import oracledb from 'oracledb'
import { getLogger } from '../../shared/logger'
import { env } from '@template/env/server'

let pool: oracledb.Pool | null = null

export async function initializePool(): Promise<oracledb.Pool> {
  const logger = getLogger()

  if (pool) {
    logger.info('Pool already initialized')
    return pool
  }

  try {
    pool = await oracledb.createPool({
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      connectString: `${env.DB_HOST}:${env.DB_PORT}/${env.DB_SERVICE_NAME}`,
      min: env.DB_POOL_MIN,
      max: env.DB_POOL_MAX,
      waitTimeout: env.DB_TIMEOUT,
      enableStatistics: process.env.NODE_ENV === 'development',
    })

    logger.info(
      {
        min: env.DB_POOL_MIN,
        max: env.DB_POOL_MAX,
        connectString: `${env.DB_HOST}:${env.DB_PORT}/${env.DB_SERVICE_NAME}`,
      },
      'Database pool initialized'
    )

    return pool
  } catch (error) {
    logger.error({ error }, 'Failed to initialize database pool')
    throw error
  }
}

export function getPool(): oracledb.Pool {
  if (!pool) {
    throw new Error('Pool not initialized. Call initializePool() first.')
  }
  return pool
}

export async function closePool(): Promise<void> {
  const logger = getLogger()

  if (!pool) {
    return
  }

  try {
    await pool.close(10)
    logger.info('Database pool closed gracefully')
    pool = null
  } catch (error) {
    logger.error({ error }, 'Error closing database pool')
  }
}
```

- [ ] **Step 2: Create src/infrastructure/database/connection.ts**

```typescript
import oracledb from 'oracledb'
import { getPool } from './pool'
import { getLogger } from '../../shared/logger'

export async function getConnection(): Promise<oracledb.Connection> {
  const logger = getLogger()

  try {
    const pool = getPool()
    const connection = await pool.getConnection()
    logger.debug('Connection acquired from pool')
    return connection
  } catch (error) {
    logger.error({ error }, 'Failed to get connection from pool')
    throw error
  }
}

export async function releaseConnection(connection: oracledb.Connection): Promise<void> {
  try {
    await connection.close()
  } catch (error) {
    const logger = getLogger()
    logger.error({ error }, 'Error releasing connection')
  }
}
```

- [ ] **Step 3: Create tests/integration/database.test.ts**

```typescript
import { getPool, closePool } from '../../src/infrastructure/database/pool'

describe('Database Pool', () => {
  it('should throw if pool not initialized', () => {
    expect(() => getPool()).toThrow('Pool not initialized')
  })
})
```

- [ ] **Step 4: Update package.json**

Add to dependencies:
```json
{
  "dependencies": {
    "oracledb": "^6.0.0"
  }
}
```

Then run: `pnpm install`

- [ ] **Step 5: Update .env.example**

```bash
# Database (OracleDB) - optional, for future use
DB_HOST=localhost
DB_PORT=1521
DB_USER=system
DB_PASSWORD=oracle
DB_SERVICE_NAME=XEPDB1

# Connection Pool
DB_POOL_MIN=5
DB_POOL_MAX=15
DB_TIMEOUT=10000

# Logging
LOG_LEVEL=info
```

- [ ] **Step 6: Run tests**

```bash
cd /home/leo/projects/template/apps/server
pnpm test -- tests/integration/database.test.ts
```

Expected: Test passes (pool not initialized check).

- [ ] **Step 7: Commit**

```bash
git add src/infrastructure tests/integration/database.test.ts package.json .env.example pnpm-lock.yaml
git commit -m "feat(server): add oracledb pool infrastructure"
```

---

## Task 4: Refactor Server Dockerfile (Multi-Stage + Distroless)

**Files:**
- Modify: `apps/server/Dockerfile`

**Interfaces:**
- Produces: Multi-stage Dockerfile (builder → runtime distroless)

- [ ] **Step 1: Refactor apps/server/Dockerfile**

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# Copy workspace root files
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./

# Copy app and packages
COPY apps/server ./apps/server
COPY packages ./packages

# Install all workspace dependencies
RUN npm install -g pnpm && pnpm install --frozen-lockfile

# Build server
RUN cd apps/server && pnpm build

# Runtime stage
FROM node:20-distroless

WORKDIR /app

# Copy node_modules from builder
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=builder /app/packages ./packages

# Copy built app
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/server/package.json ./apps/server/

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD ["node", "-e", "require('http').get('http://localhost:3000/health/live', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"]

WORKDIR /app/apps/server

CMD ["node", "dist/index.mjs"]
```

- [ ] **Step 2: Build image to verify**

```bash
docker build -f apps/server/Dockerfile -t template-server:latest .
```

Expected: Image builds successfully.

- [ ] **Step 3: Commit**

```bash
git add apps/server/Dockerfile
git commit -m "chore(server): refactor dockerfile with multi-stage and distroless"
```

---

## Task 5: Create docker-compose.yml for Server Dev

**Files:**
- Create: `apps/server/docker-compose.yml`

**Interfaces:**
- Produces: Compose file with server + optional OracleDB service

- [ ] **Step 1: Create apps/server/docker-compose.yml**

```yaml
version: '3.8'

services:
  server:
    build:
      context: ../../
      dockerfile: apps/server/Dockerfile
    ports:
      - "${PORT:-3000}:3000"
    environment:
      NODE_ENV: ${NODE_ENV:-development}
      LOG_LEVEL: ${LOG_LEVEL:-debug}
      DB_HOST: ${DB_HOST:-oracle}
      DB_PORT: ${DB_PORT:-1521}
      DB_USER: ${DB_USER:-system}
      DB_PASSWORD: ${DB_PASSWORD:-oracle}
      DB_SERVICE_NAME: ${DB_SERVICE_NAME:-XEPDB1}
      CORS_ORIGIN: ${CORS_ORIGIN:-*}
    depends_on:
      - oracle
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:3000/health/live', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 5s

  oracle:
    image: gvenzl/oracle-xe:latest
    ports:
      - "1521:1521"
    environment:
      ORACLE_PASSWORD: oracle
      ORACLE_CHARACTERSET: AL32UTF8
    volumes:
      - oracle_data:/opt/oracle/oradata
    healthcheck:
      test: ["CMD", "sqlplus", "-L", "system/oracle@//localhost:1521/XEPDB1", "as", "sysdba"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 30s

volumes:
  oracle_data:
```

- [ ] **Step 2: Test compose locally**

```bash
cd apps/server
docker-compose up -d
sleep 5
curl http://localhost:3000/health/live
docker-compose down
```

Expected: Server starts, health check returns 200.

- [ ] **Step 3: Commit**

```bash
git add apps/server/docker-compose.yml
git commit -m "chore(server): add docker-compose for local development"
```

---

## Task 6: Update CI Pipeline (GitHub Actions)

**Files:**
- Modify: `.github/workflows/ci.yml`

**Interfaces:**
- Produces: Updated CI that tests server specifically

- [ ] **Step 1: Update .github/workflows/ci.yml**

Update or add server-specific test step:

```yaml
# Add to the existing ci.yml:

  test-server:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      - run: pnpm install
      - run: cd apps/server && pnpm test
      - run: cd apps/server && pnpm build
      - run: docker build -f apps/server/Dockerfile -t server:test .
```

- [ ] **Step 2: Verify workflow syntax**

```bash
# Optional: validate with act if installed
# act -l
```

- [ ] **Step 3: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: add server-specific test and build steps"
```

---

## Task 7: Documentation & ADRs

**Files:**
- Create: `apps/server/README.md`
- Update: `docs/ADR.md`

**Interfaces:**
- Produces: Clear documentation of server architecture and decisions

- [ ] **Step 1: Create apps/server/README.md**

```markdown
# @template/server

Fastify + tRPC server with structured logging, error handling, and health checks.

## Quick Start

\`\`\`bash
pnpm dev
\`\`\`

Server runs at http://localhost:3000

## Health Checks

- \`GET /health/live\` — container alive?
- \`GET /health/ready\` — ready for traffic?

## Environment Variables

- \`LOG_LEVEL\`: debug | info | warn | error (default: info)
- \`CORS_ORIGIN\`: allowed origins (default: *)
- Database: \`DB_HOST\`, \`DB_PORT\`, \`DB_USER\`, \`DB_PASSWORD\`, \`DB_SERVICE_NAME\`

See \`.env.example\` for complete list.

## Structure

- \`src/shared/\` — logger, errors, health status types
- \`src/infrastructure/\` — database pool, repositories
- \`src/presentation/\` — routes, middleware
- \`src/index.ts\` — Fastify app entry point

## Testing

\`\`\`bash
pnpm test                # all tests
pnpm test -- tests/unit  # unit only
\`\`\`

## Docker

\`\`\`bash
docker-compose up       # with OracleDB
docker build -f Dockerfile -t server:latest .
\`\`\`

## Principles

- ✅ Structured logging (Pino + correlation IDs)
- ✅ Typed error handling (AppError)
- ✅ Health checks (liveness + readiness)
- ✅ Graceful shutdown (10s timeout)
- ✅ Prepared statements (SQL injection prevention)
\`\`\`

- [ ] **Step 2: Update docs/ADR.md**

Add new ADRs at the end:

```markdown
## ADR-005: Pino + Fastify for Server Logging

**Status**: Accepted

Use Pino for structured JSON logging. Integrate via pinoHttp middleware on Fastify.

Rationale: Fast, structured, correlation ID support, Fastify-native integration.

## ADR-006: Graceful Shutdown Handler

**Status**: Accepted

Listen for SIGTERM/SIGINT, drain active connections, close Fastify within 10s timeout.

Rationale: Kubernetes/Docker expects graceful handling; prevents abrupt connection termination.

## ADR-007: OracleDB Pool Pattern

**Status**: Accepted

Optional infrastructure for database-backed endpoints. Pool min=5, max=15, timeout=10s.

Rationale: Connection reuse, leak prevention, configurable limits.
```

- [ ] **Step 3: Commit**

```bash
git add apps/server/README.md docs/ADR.md
git commit -m "docs: add server readme and update adr with new decisions"
```

---

## Summary

✅ **Server Refactored with Template Principles**

1. Shared infrastructure (logger, errors, health)
2. Refactored Fastify app with middleware & graceful shutdown
3. OracleDB pool infrastructure (optional, ready to use)
4. Multi-stage distroless Dockerfile (server-specific)
5. docker-compose for local dev (server-specific)
6. CI updates (tests, build)
7. Documentation & ADRs

**Fastify + tRPC preserved, template principles integrated.**

Awaiting execution via subagent-driven-development.
