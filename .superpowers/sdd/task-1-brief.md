# Task 1: Add Shared Infrastructure (Logger, Errors, Health)

**Objective:** Create shared TypeScript infrastructure for logger, error handling, and health status types in `apps/server`.

**Target Directory:** `/home/leo/projects/template/apps/server`

**Files to Create:**
- `src/shared/logger/index.ts` (Pino + correlation ID)
- `src/shared/errors/AppError.ts` (typed error class)
- `src/shared/health/index.ts` (health status types)
- `src/shared/types.ts` (empty, for future exports)
- `tests/unit/shared/logger.test.ts` (logger tests)
- `tests/unit/shared/errors.test.ts` (error class tests)

**Update:**
- `package.json` — add pino, pino-http, uuid, and @types/uuid
- Run `pnpm install` to validate

**Commit Message:** `feat(server): add shared infrastructure (logger, errors, health)`

---

## Code to Implement

### 1. src/shared/logger/index.ts
Use Pino for structured logging with correlation ID middleware for Fastify.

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

### 2. src/shared/errors/AppError.ts
Custom error class with status codes and context.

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

### 3. src/shared/health/index.ts
Health status type definition.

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

### 4. src/shared/types.ts
Empty for now, placeholder for future shared types.

```typescript
// Shared type exports
```

### 5. tests/unit/shared/logger.test.ts
Logger unit tests.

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

### 6. tests/unit/shared/errors.test.ts
Error class unit tests.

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

---

## Steps

1. Create directory structure: `src/shared/{logger,errors,health}`, `tests/unit/shared`
2. Create all 6 files with exact code above
3. Update `package.json` to add: pino, pino-http, uuid, @types/uuid
4. Run `pnpm install` to install new dependencies
5. Run `pnpm test -- tests/unit/shared` to verify tests pass
6. Commit all changes with message: `feat(server): add shared infrastructure (logger, errors, health)`

---

## Expected Outcome

- ✅ All 6 files created with correct code
- ✅ `pnpm install` succeeds
- ✅ `pnpm test -- tests/unit/shared` passes all tests (4 logger + 4 error tests)
- ✅ Git commit created with correct message
- ✅ No TypeScript errors
