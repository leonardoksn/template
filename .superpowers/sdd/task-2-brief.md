# Task 2: Refactor index.ts with Middleware & Health Routes

**Objective:** Refactor `apps/server/src/index.ts` to add middleware (logger, correlation ID, error handler), register health check routes, and implement graceful shutdown.

**Target Directory:** `/home/leo/projects/template/apps/server`

**Files to Create:**
- `src/presentation/middleware/errorHandler.ts` (Fastify error handler)
- `src/presentation/routes.ts` (health check routes)

**Files to Modify:**
- `src/index.ts` (main Fastify app setup)

**Update:**
- `tests/integration/health.test.ts` (health endpoint integration tests)

**Commit Message:** `feat(server): refactor with middleware, health checks, graceful shutdown`

---

## Interfaces Consumed (from Task 1)

- `initializeLogger(level: string): Logger` — from `src/shared/logger/index.ts`
- `getLogger(): Logger` — from `src/shared/logger/index.ts`
- `pinoFastifyMiddleware()` — from `src/shared/logger/index.ts` (wraps pino-http)
- `correlationIdMiddleware()` — from `src/shared/logger/index.ts` (Fastify hook)
- `AppError` class — from `src/shared/errors/AppError.ts`
- `HealthStatus` type — from `src/shared/health/index.ts`

---

## Code to Implement

### 1. src/presentation/middleware/errorHandler.ts

Fastify-style error handler that catches AppError and generic errors.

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

### 2. src/presentation/routes.ts

Health check routes: liveness and readiness probes.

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

### 3. Refactor src/index.ts

Replace the entire current file with:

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

### 4. Create tests/integration/health.test.ts

Health endpoint integration tests using Vitest (established in Task 1).

```typescript
import { describe, it, expect, beforeAll } from 'vitest'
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

---

## Steps

1. Create `src/presentation/middleware/errorHandler.ts` with exact code above
2. Create `src/presentation/routes.ts` with exact code above
3. **Replace** `src/index.ts` entirely with the refactored code above (backup old file mentally, but don't commit it)
4. Create `tests/integration/health.test.ts` with exact test code above
5. Run `pnpm test -- tests/integration` to verify health tests pass (2/2)
6. Run `pnpm dev` in background, wait 2s, test manually:
   - `curl http://localhost:3000/health/live` → 200, `{ status: 'ok', ... }`
   - `curl http://localhost:3000/health/ready` → 200, `{ status: 'ok', ... }`
   - Kill dev server (`Ctrl+C`)
7. Run `pnpm exec tsc -b --force` to verify no TS errors
8. Commit with message: `feat(server): refactor with middleware, health checks, graceful shutdown`

---

## Expected Outcome

- ✅ All 3 new files created (errorHandler.ts, routes.ts, health.test.ts)
- ✅ src/index.ts refactored with logger, middleware, graceful shutdown
- ✅ `pnpm test -- tests/integration` passes (2/2 health tests)
- ✅ Manual health checks return 200
- ✅ No TypeScript errors
- ✅ Git commit created
