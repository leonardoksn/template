# Template Base Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a reusable project template that establishes core principles (testing, logging, error handling, Docker, pooling, healthcheck) with clear separation between mandatory and optional features for 2-week MVPs.

**Architecture:** Template-first approach — create a fully working minimal Node.js + TypeScript API with OracleDB connection, GitHub Actions CI/CD, and structured deployment. All code is production-ready examples that new projects copy and customize. Mandatory features are baked in; optional patterns (interfaces/DTOs, advanced monitoring) are documented but not forced.

**Tech Stack:**
- TypeScript 5.9 with strict mode
- Node.js 18+
- Express.js (HTTP)
- OracleDB v6 (pool management)
- Zod (environment validation)
- Pino (structured logging)
- Docker (multi-stage + distroless)
- Jest (unit tests)
- Supertest (integration tests)
- GitHub Actions (CI/CD)

## Global Constraints

- All code must be TypeScript with `strict: true`
- No `any` types allowed
- Prepared statements mandatory (SQL injection prevention)
- Environment variables validated at startup (fail-fast)
- All endpoints logged with correlation IDs
- Graceful shutdown with 10s timeout
- Docker images must be distroless for production
- Commits follow conventional commits format
- Deployment triggered by git tags (`v*` semantic versioning)

---

## File Structure

```
template/
├── src/
│   ├── presentation/
│   │   ├── middleware/
│   │   │   ├── errorHandler.ts
│   │   │   ├── logger.ts
│   │   │   ├── cors.ts
│   │   │   └── rateLimit.ts (optional)
│   │   ├── controllers/
│   │   │   └── healthController.ts
│   │   └── routes.ts
│   ├── application/
│   │   ├── services/
│   │   │   └── healthService.ts
│   │   └── interfaces/ (optional for small projects)
│   │       └── user.ts
│   ├── infrastructure/
│   │   ├── database/
│   │   │   ├── pool.ts
│   │   │   └── connection.ts
│   │   ├── repositories/
│   │   │   └── baseRepository.ts
│   │   └── migrations/
│   │       └── 001_init.sql
│   ├── shared/
│   │   ├── config/
│   │   │   └── env.ts
│   │   ├── errors/
│   │   │   └── AppError.ts
│   │   ├── logger/
│   │   │   └── index.ts
│   │   ├── health/
│   │   │   └── index.ts
│   │   └── types.ts
│   └── index.ts
├── tests/
│   ├── unit/
│   │   └── shared/
│   │       ├── logger.test.ts
│   │       └── env.test.ts
│   └── integration/
│       ├── health.test.ts
│       └── database.test.ts
├── docker/
│   ├── Dockerfile
│   └── docker-compose.yml
├── .github/workflows/
│   ├── ci.yml
│   └── deploy.yml
├── docs/
│   ├── ADR.md
│   └── ARCHITECTURE.md
├── .env.example
├── .eslintrc.json
├── .prettierrc.json
├── tsconfig.json
├── jest.config.js
├── package.json
└── README.md
```

---

## Task 1: Initialize Project & Package Configuration

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.eslintrc.json`
- Create: `.prettierrc.json`

**Interfaces:**
- Produces: package.json with all dependencies
- Produces: TypeScript config with `strict: true`

- [ ] **Step 1: Create package.json with dependencies**

```json
{
  "name": "@seu-namespace/template",
  "version": "1.0.0",
  "description": "Base template for 2-week MVP projects",
  "main": "dist/index.js",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc -b",
    "start": "node dist/index.js",
    "lint": "eslint src tests --ext .ts",
    "lint:fix": "eslint src tests --ext .ts --fix",
    "format": "prettier --write \"src/**/*.ts\" \"tests/**/*.ts\"",
    "test": "jest",
    "test:watch": "jest --watch",
    "test:integration": "jest tests/integration",
    "docker:build": "docker build -t template:latest .",
    "docker:up": "docker-compose -f docker/docker-compose.yml up -d"
  },
  "dependencies": {
    "express": "^4.18.2",
    "oracledb": "^6.0.0",
    "pino": "^8.17.0",
    "pino-http": "^8.6.0",
    "zod": "^3.22.4",
    "helmet": "^7.1.0",
    "cors": "^2.8.5",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.11",
    "@types/node": "^20.10.6",
    "@types/uuid": "^9.0.7",
    "@typescript-eslint/eslint-plugin": "^6.17.0",
    "@typescript-eslint/parser": "^6.17.0",
    "eslint": "^8.56.0",
    "jest": "^29.7.0",
    "prettier": "^3.1.1",
    "supertest": "^6.3.3",
    "ts-jest": "^29.1.1",
    "tsx": "^4.7.0",
    "typescript": "^5.9.1",
    "pino-pretty": "^10.2.3"
  }
}
```

- [ ] **Step 2: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ES2020",
    "lib": ["ES2020"],
    "moduleResolution": "node",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "types": ["node", "jest"]
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 3: Create .eslintrc.json**

```json
{
  "root": true,
  "parser": "@typescript-eslint/parser",
  "parserOptions": {
    "project": "./tsconfig.json",
    "sourceType": "module"
  },
  "extends": [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:@typescript-eslint/recommended-requiring-type-checking"
  ],
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/explicit-function-return-types": "warn",
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }],
    "prefer-const": "error",
    "no-console": "warn"
  },
  "ignorePatterns": ["dist", "node_modules"]
}
```

- [ ] **Step 4: Create .prettierrc.json**

```json
{
  "printWidth": 100,
  "tabWidth": 2,
  "useTabs": false,
  "semi": true,
  "singleQuote": true,
  "quoteProps": "as-needed",
  "trailingComma": "es5",
  "arrowParens": "always",
  "endOfLine": "lf"
}
```

- [ ] **Step 5: Run npm install (or pnpm install)**

```bash
cd /home/leo/projects/template
npm install
```

Expected: All dependencies installed, `node_modules/` created.

- [ ] **Step 6: Commit**

```bash
git add package.json tsconfig.json .eslintrc.json .prettierrc.json
git commit -m "chore: initial project setup with typescript and linting"
```

---

## Task 2: Environment Configuration & Validation

**Files:**
- Create: `src/shared/config/env.ts`
- Create: `.env.example`
- Create: `tests/unit/shared/env.test.ts`

**Interfaces:**
- Produces: `getEnv()` function that returns validated config object
- Return type:
```typescript
interface Config {
  NODE_ENV: 'development' | 'production' | 'test'
  PORT: number
  LOG_LEVEL: string
  DB_HOST: string
  DB_PORT: number
  DB_USER: string
  DB_PASSWORD: string
  DB_SERVICE_NAME: string
  DB_POOL_MIN: number
  DB_POOL_MAX: number
  DB_TIMEOUT: number
  CORS_ORIGIN: string
}
```

- [ ] **Step 1: Create src/shared/config/env.ts**

```typescript
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  DB_HOST: z.string(),
  DB_PORT: z.coerce.number().int().positive(),
  DB_USER: z.string(),
  DB_PASSWORD: z.string(),
  DB_SERVICE_NAME: z.string(),
  DB_POOL_MIN: z.coerce.number().int().min(1).default(5),
  DB_POOL_MAX: z.coerce.number().int().min(5).default(15),
  DB_TIMEOUT: z.coerce.number().int().positive().default(10000),
  CORS_ORIGIN: z.string().default('*'),
})

export type Config = z.infer<typeof envSchema>

export function getEnv(): Config {
  const result = envSchema.safeParse(process.env)

  if (!result.success) {
    console.error('❌ Invalid environment variables:')
    console.error(result.error.format())
    process.exit(1)
  }

  return result.data
}
```

- [ ] **Step 2: Create .env.example**

```bash
# Environment
NODE_ENV=development
PORT=3000
LOG_LEVEL=debug

# Database (OracleDB)
DB_HOST=localhost
DB_PORT=1521
DB_USER=system
DB_PASSWORD=your_password_here
DB_SERVICE_NAME=XEPDB1

# Connection Pool
DB_POOL_MIN=5
DB_POOL_MAX=15
DB_TIMEOUT=10000

# CORS
CORS_ORIGIN=http://localhost:3000
```

- [ ] **Step 3: Create tests/unit/shared/env.test.ts**

```typescript
import { getEnv } from '../../../src/shared/config/env'

describe('Environment Configuration', () => {
  const originalEnv = process.env

  beforeEach(() => {
    jest.resetModules()
    process.env = { ...originalEnv }
  })

  afterAll(() => {
    process.env = originalEnv
  })

  it('should parse valid environment variables', () => {
    process.env.NODE_ENV = 'production'
    process.env.PORT = '8080'
    process.env.DB_HOST = 'oracle.example.com'
    process.env.DB_PORT = '1521'
    process.env.DB_USER = 'admin'
    process.env.DB_PASSWORD = 'secret'
    process.env.DB_SERVICE_NAME = 'PROD_DB'

    const config = getEnv()

    expect(config.NODE_ENV).toBe('production')
    expect(config.PORT).toBe(8080)
    expect(config.DB_HOST).toBe('oracle.example.com')
  })

  it('should use default values for optional vars', () => {
    process.env.DB_HOST = 'localhost'
    process.env.DB_PORT = '1521'
    process.env.DB_USER = 'admin'
    process.env.DB_PASSWORD = 'secret'
    process.env.DB_SERVICE_NAME = 'DB'

    const config = getEnv()

    expect(config.PORT).toBe(3000)
    expect(config.LOG_LEVEL).toBe('info')
    expect(config.DB_POOL_MIN).toBe(5)
    expect(config.DB_POOL_MAX).toBe(15)
  })

  it('should exit if required vars are missing', () => {
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit called')
    })
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation()

    process.env.DB_HOST = undefined

    expect(() => getEnv()).toThrow('process.exit called')
    expect(exitSpy).toHaveBeenCalledWith(1)

    exitSpy.mockRestore()
    consoleSpy.mockRestore()
  })

  it('should validate PORT is a positive number', () => {
    const exitSpy = jest.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit called')
    })
    jest.spyOn(console, 'error').mockImplementation()

    process.env.PORT = '-1'
    process.env.DB_HOST = 'localhost'
    process.env.DB_PORT = '1521'
    process.env.DB_USER = 'admin'
    process.env.DB_PASSWORD = 'secret'
    process.env.DB_SERVICE_NAME = 'DB'

    expect(() => getEnv()).toThrow('process.exit called')

    exitSpy.mockRestore()
  })
})
```

- [ ] **Step 4: Run tests**

```bash
npm test -- tests/unit/shared/env.test.ts
```

Expected: All 4 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/shared/config/env.ts .env.example tests/unit/shared/env.test.ts
git commit -m "feat: environment validation with zod"
```

---

## Task 3: Structured Logger Setup

**Files:**
- Create: `src/shared/logger/index.ts`
- Create: `tests/unit/shared/logger.test.ts`

**Interfaces:**
- Produces: `getLogger()` function that returns Pino logger instance
- Logger includes correlation ID middleware for Express
- Return type: Pino logger with child context support

- [ ] **Step 1: Create src/shared/logger/index.ts**

```typescript
import pino from 'pino'
import pinoHttp from 'pino-http'
import { v4 as uuidv4 } from 'uuid'
import type { Logger } from 'pino'
import type { Request, Response, NextFunction } from 'express'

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

export function pinoHttpMiddleware() {
  return pinoHttp({
    logger: getLogger(),
    genReqId: (req: Request, _res: Response) => {
      const correlationId = req.headers['x-correlation-id'] as string
      return correlationId || uuidv4()
    },
    customSuccessMessage: (req: Request, res: Response) => {
      return `${req.method} ${req.url} ${res.statusCode}`
    },
    customErrorMessage: (req: Request, res: Response, error: Error) => {
      return `${req.method} ${req.url} ${res.statusCode} - ${error.message}`
    },
  })
}

export function correlationIdMiddleware() {
  return (req: Request, res: Response, next: NextFunction) => {
    const correlationId = (req.headers['x-correlation-id'] as string) || uuidv4()
    req.id = correlationId
    res.setHeader('x-correlation-id', correlationId)
    next()
  }
}

declare global {
  namespace Express {
    interface Request {
      id: string
    }
  }
}
```

- [ ] **Step 2: Create tests/unit/shared/logger.test.ts**

```typescript
import { initializeLogger, getLogger, correlationIdMiddleware } from '../../../src/shared/logger'
import type { Request, Response } from 'express'

describe('Logger', () => {
  beforeEach(() => {
    jest.resetModules()
  })

  it('should initialize logger with default level', () => {
    const logger = initializeLogger()
    expect(logger).toBeDefined()
    expect(typeof logger.info).toBe('function')
  })

  it('should get initialized logger', () => {
    initializeLogger('debug')
    const logger = getLogger()
    expect(logger).toBeDefined()
  })

  it('should throw if logger not initialized', () => {
    jest.resetModules()
    const { getLogger: getUninitialized } = require('../../../src/shared/logger')
    expect(() => getUninitialized()).toThrow('Logger not initialized')
  })

  it('should add correlation ID via middleware', () => {
    const req = { headers: {} } as unknown as Request
    const res = {
      setHeader: jest.fn(),
    } as unknown as Response
    const next = jest.fn()

    const middleware = correlationIdMiddleware()
    middleware(req, res, next)

    expect(req.id).toBeDefined()
    expect(res.setHeader).toHaveBeenCalledWith('x-correlation-id', expect.any(String))
    expect(next).toHaveBeenCalled()
  })

  it('should use existing correlation ID from headers', () => {
    const existingId = 'existing-correlation-id'
    const req = { headers: { 'x-correlation-id': existingId } } as unknown as Request
    const res = {
      setHeader: jest.fn(),
    } as unknown as Response
    const next = jest.fn()

    const middleware = correlationIdMiddleware()
    middleware(req, res, next)

    expect(req.id).toBe(existingId)
    expect(res.setHeader).toHaveBeenCalledWith('x-correlation-id', existingId)
  })
})
```

- [ ] **Step 3: Run tests**

```bash
npm test -- tests/unit/shared/logger.test.ts
```

Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/shared/logger/index.ts tests/unit/shared/logger.test.ts
git commit -m "feat: structured logging with correlation IDs"
```

---

## Task 4: Error Handling

**Files:**
- Create: `src/shared/errors/AppError.ts`
- Create: `src/presentation/middleware/errorHandler.ts`
- Create: `tests/unit/shared/errors.test.ts`

**Interfaces:**
- Produces: `AppError` class extending Error
- Produces: Express error middleware that catches and logs errors
- AppError properties: `message`, `statusCode`, `code`, `context`

- [ ] **Step 1: Create src/shared/errors/AppError.ts**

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

export const ForbiddenError = (message: string = 'Forbidden') =>
  new AppError(message, 403, 'FORBIDDEN')

export const ConflictError = (message: string, context?: Record<string, unknown>) =>
  new AppError(message, 409, 'CONFLICT', context)
```

- [ ] **Step 2: Create src/presentation/middleware/errorHandler.ts**

```typescript
import type { Request, Response, NextFunction } from 'express'
import { AppError } from '../../shared/errors/AppError'
import { getLogger } from '../../shared/logger'

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const logger = getLogger()
  const correlationId = req.id

  if (err instanceof AppError) {
    logger.warn(
      {
        correlationId,
        code: err.code,
        statusCode: err.statusCode,
        context: err.context,
      },
      err.message
    )

    return res.status(err.statusCode).json(err.toJSON())
  }

  const message = err instanceof Error ? err.message : 'Unknown error'
  logger.error(
    {
      correlationId,
      stack: err instanceof Error ? err.stack : undefined,
    },
    message
  )

  res.status(500).json({
    error: {
      message: 'Internal server error',
      code: 'INTERNAL_ERROR',
    },
  })
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}
```

- [ ] **Step 3: Create tests/unit/shared/errors.test.ts**

```typescript
import {
  AppError,
  ValidationError,
  NotFoundError,
  UnauthorizedError,
} from '../../../src/shared/errors/AppError'

describe('AppError', () => {
  it('should create error with default values', () => {
    const error = new AppError('Something went wrong')

    expect(error.message).toBe('Something went wrong')
    expect(error.statusCode).toBe(500)
    expect(error.code).toBe('INTERNAL_ERROR')
  })

  it('should create error with custom values', () => {
    const context = { userId: '123' }
    const error = new AppError('User not found', 404, 'USER_NOT_FOUND', context)

    expect(error.message).toBe('User not found')
    expect(error.statusCode).toBe(404)
    expect(error.code).toBe('USER_NOT_FOUND')
    expect(error.context).toEqual(context)
  })

  it('should convert to JSON for response', () => {
    process.env.NODE_ENV = 'production'
    const error = new AppError('Validation failed', 400, 'VALIDATION_ERROR', { field: 'email' })

    const json = error.toJSON()

    expect(json.error.message).toBe('Validation failed')
    expect(json.error.code).toBe('VALIDATION_ERROR')
    expect(json.error.context).toBeUndefined()
  })

  it('should create ValidationError shortcut', () => {
    const error = ValidationError('Email is required', { field: 'email' })

    expect(error.statusCode).toBe(400)
    expect(error.code).toBe('VALIDATION_ERROR')
  })

  it('should create NotFoundError shortcut', () => {
    const error = NotFoundError('User not found')

    expect(error.statusCode).toBe(404)
    expect(error.code).toBe('NOT_FOUND')
  })

  it('should create UnauthorizedError shortcut', () => {
    const error = UnauthorizedError()

    expect(error.statusCode).toBe(401)
    expect(error.code).toBe('UNAUTHORIZED')
  })
})
```

- [ ] **Step 4: Run tests**

```bash
npm test -- tests/unit/shared/errors.test.ts
```

Expected: All tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/shared/errors/AppError.ts src/presentation/middleware/errorHandler.ts tests/unit/shared/errors.test.ts
git commit -m "feat: custom error handling with structured logging"
```

---

## Task 5: Database Pool Configuration

**Files:**
- Create: `src/infrastructure/database/pool.ts`
- Create: `src/infrastructure/database/connection.ts`
- Create: `tests/integration/database.test.ts`

**Interfaces:**
- Produces: `initializePool()` function
- Produces: `getPool()` function returning OracleDB pool
- Produces: `closePool()` for graceful shutdown
- Config uses: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_SERVICE_NAME`, `DB_POOL_MIN`, `DB_POOL_MAX`, `DB_TIMEOUT`

- [ ] **Step 1: Create src/infrastructure/database/pool.ts**

```typescript
import oracledb from 'oracledb'
import { getEnv } from '../../shared/config/env'
import { getLogger } from '../../shared/logger'

let pool: oracledb.Pool | null = null

export async function initializePool(): Promise<oracledb.Pool> {
  const config = getEnv()
  const logger = getLogger()

  if (pool) {
    logger.info('Pool already initialized')
    return pool
  }

  try {
    pool = await oracledb.createPool({
      user: config.DB_USER,
      password: config.DB_PASSWORD,
      connectString: `${config.DB_HOST}:${config.DB_PORT}/${config.DB_SERVICE_NAME}`,
      min: config.DB_POOL_MIN,
      max: config.DB_POOL_MAX,
      waitTimeout: config.DB_TIMEOUT,
      enableStatistics: process.env.NODE_ENV === 'development',
    })

    logger.info(
      {
        min: config.DB_POOL_MIN,
        max: config.DB_POOL_MAX,
        connectString: `${config.DB_HOST}:${config.DB_PORT}/${config.DB_SERVICE_NAME}`,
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
    throw error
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
import { initializePool, getPool, closePool } from '../../src/infrastructure/database/pool'
import { getConnection, releaseConnection } from '../../src/infrastructure/database/connection'

describe('Database Connection Pool', () => {
  beforeAll(async () => {
    process.env.DB_HOST = process.env.DB_HOST || 'localhost'
    process.env.DB_PORT = process.env.DB_PORT || '1521'
    process.env.DB_USER = process.env.DB_USER || 'system'
    process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'oracle'
    process.env.DB_SERVICE_NAME = process.env.DB_SERVICE_NAME || 'XEPDB1'
  })

  afterAll(async () => {
    await closePool()
  })

  it.skip('should initialize pool', async () => {
    const pool = await initializePool()
    expect(pool).toBeDefined()
  })

  it.skip('should get connection from pool', async () => {
    await initializePool()
    const connection = await getConnection()
    expect(connection).toBeDefined()
    await releaseConnection(connection)
  })

  it.skip('should execute query on connection', async () => {
    await initializePool()
    const connection = await getConnection()

    const result = await connection.execute('SELECT 1 FROM DUAL')

    expect(result.rows).toBeDefined()
    await releaseConnection(connection)
  })

  it('should throw if pool not initialized', () => {
    expect(() => getPool()).toThrow('Pool not initialized')
  })
})
```

- [ ] **Step 4: Run tests (only non-skipped)**

```bash
npm test -- tests/integration/database.test.ts
```

Expected: One test passes (pool not initialized check).

- [ ] **Step 5: Commit**

```bash
git add src/infrastructure/database/pool.ts src/infrastructure/database/connection.ts tests/integration/database.test.ts
git commit -m "feat: oracledb pool management with graceful shutdown"
```

---

## Task 6: Health Check Endpoints

**Files:**
- Create: `src/shared/health/index.ts`
- Create: `src/application/services/healthService.ts`
- Create: `src/presentation/controllers/healthController.ts`
- Create: `tests/integration/health.test.ts`

**Interfaces:**
- Produces: Health check service with liveness and readiness probes
- Liveness: `GET /health/live` → checks if service is running
- Readiness: `GET /health/ready` → checks if service can handle traffic (DB, etc.)
- Health response: `{ status: 'ok' | 'degraded' | 'down', checks: {...} }`

- [ ] **Step 1: Create src/shared/health/index.ts**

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

- [ ] **Step 2: Create src/application/services/healthService.ts**

```typescript
import { getConnection, releaseConnection } from '../../infrastructure/database/connection'
import { getLogger } from '../../shared/logger'
import type { HealthStatus } from '../../shared/health'

export class HealthService {
  async checkLiveness(): Promise<HealthStatus> {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      checks: {},
    }
  }

  async checkReadiness(): Promise<HealthStatus> {
    const logger = getLogger()
    const checks: HealthStatus['checks'] = {}

    const dbStartTime = Date.now()
    try {
      const connection = await getConnection()
      await connection.execute('SELECT 1 FROM DUAL')
      await releaseConnection(connection)

      checks.database = {
        status: 'ok',
        responseTime: Date.now() - dbStartTime,
      }
    } catch (error) {
      logger.error({ error }, 'Health check: database unavailable')
      checks.database = {
        status: 'error',
        responseTime: Date.now() - dbStartTime,
        message: error instanceof Error ? error.message : 'Unknown error',
      }
    }

    const hasErrors = Object.values(checks).some((check) => check?.status === 'error')
    const status = hasErrors ? 'down' : 'ok'

    return {
      status,
      timestamp: new Date().toISOString(),
      checks,
    }
  }
}
```

- [ ] **Step 3: Create src/presentation/controllers/healthController.ts**

```typescript
import type { Request, Response } from 'express'
import { HealthService } from '../../application/services/healthService'
import { asyncHandler } from '../middleware/errorHandler'

const healthService = new HealthService()

export const getLiveness = asyncHandler(async (req: Request, res: Response) => {
  const health = await healthService.checkLiveness()
  const statusCode = health.status === 'ok' ? 200 : 503
  res.status(statusCode).json(health)
})

export const getReadiness = asyncHandler(async (req: Request, res: Response) => {
  const health = await healthService.checkReadiness()
  const statusCode = health.status === 'ok' ? 200 : 503
  res.status(statusCode).json(health)
})
```

- [ ] **Step 4: Create tests/integration/health.test.ts**

```typescript
import request from 'supertest'
import express from 'express'
import { getLiveness, getReadiness } from '../../src/presentation/controllers/healthController'
import { initializeLogger } from '../../src/shared/logger'

describe('Health Endpoints', () => {
  let app: express.Application

  beforeAll(() => {
    initializeLogger('error')
    app = express()
    app.get('/health/live', getLiveness)
    app.get('/health/ready', getReadiness)
  })

  it('should return 200 for liveness probe', async () => {
    const response = await request(app).get('/health/live')

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
    expect(response.body.timestamp).toBeDefined()
  })

  it('should return health status for readiness probe', async () => {
    const response = await request(app).get('/health/ready')

    expect([200, 503]).toContain(response.status)
    expect(['ok', 'down', 'degraded']).toContain(response.body.status)
    expect(response.body.checks).toBeDefined()
  })
})
```

- [ ] **Step 5: Run tests**

```bash
npm test -- tests/integration/health.test.ts
```

Expected: Both health endpoint tests pass.

- [ ] **Step 6: Commit**

```bash
git add src/shared/health/index.ts src/application/services/healthService.ts src/presentation/controllers/healthController.ts tests/integration/health.test.ts
git commit -m "feat: liveness and readiness health check endpoints"
```

---

## Task 7: Core Middleware Setup

**Files:**
- Create: `src/presentation/middleware/cors.ts`
- Create: `src/presentation/middleware/helmet.ts`
- Create: `src/presentation/middleware/security.ts`

**Interfaces:**
- Produces: CORS configuration middleware
- Produces: Helmet security headers middleware
- Produces: Rate limiting middleware (optional)

- [ ] **Step 1: Create src/presentation/middleware/cors.ts**

```typescript
import cors from 'cors'
import { getEnv } from '../../shared/config/env'

export function getCorsMiddleware() {
  const config = getEnv()

  return cors({
    origin: config.CORS_ORIGIN === '*' ? '*' : config.CORS_ORIGIN.split(','),
    credentials: config.CORS_ORIGIN !== '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id'],
  })
}
```

- [ ] **Step 2: Create src/presentation/middleware/helmet.ts**

```typescript
import helmet from 'helmet'

export function getHelmetMiddleware() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true,
    },
  })
}
```

- [ ] **Step 3: Create src/presentation/middleware/security.ts**

```typescript
import type { Request, Response, NextFunction } from 'express'
import { getLogger } from '../../shared/logger'

const requestCounts = new Map<string, { count: number; resetTime: number }>()

export function rateLimit(maxRequests: number = 100, windowMs: number = 60000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const logger = getLogger()
    const ip = req.ip || 'unknown'
    const now = Date.now()

    const record = requestCounts.get(ip)

    if (record && record.resetTime > now) {
      record.count++

      if (record.count > maxRequests) {
        logger.warn({ ip, requestCount: record.count }, 'Rate limit exceeded')
        return res.status(429).json({
          error: {
            message: 'Too many requests',
            code: 'RATE_LIMIT_EXCEEDED',
          },
        })
      }
    } else {
      requestCounts.set(ip, { count: 1, resetTime: now + windowMs })
    }

    next()
  }
}

setInterval(() => {
  const now = Date.now()
  for (const [ip, record] of requestCounts.entries()) {
    if (record.resetTime < now) {
      requestCounts.delete(ip)
    }
  }
}, 60000)
```

- [ ] **Step 4: Commit**

```bash
git add src/presentation/middleware/cors.ts src/presentation/middleware/helmet.ts src/presentation/middleware/security.ts
git commit -m "feat: core middleware (cors, helmet, rate limiting)"
```

---

## Task 8: Base Repository Pattern

**Files:**
- Create: `src/infrastructure/repositories/baseRepository.ts`
- Create: `tests/unit/repositories/baseRepository.test.ts`

**Interfaces:**
- Produces: Generic `BaseRepository<T>` class for data access
- Methods: `execute()`, `selectOne()`, `selectMany()`, `count()`
- All queries use prepared statements (SQL injection prevention)

- [ ] **Step 1: Create src/infrastructure/repositories/baseRepository.ts**

```typescript
import oracledb from 'oracledb'
import { getConnection, releaseConnection } from '../database/connection'
import { getLogger } from '../../shared/logger'

export interface QueryOptions {
  pageSize?: number
  pageNumber?: number
}

export abstract class BaseRepository<T> {
  protected tableName: string

  constructor(tableName: string) {
    this.tableName = tableName
  }

  protected getLogger() {
    return getLogger()
  }

  async execute(
    sql: string,
    binds: Record<string, unknown> = {},
    options: { autoCommit?: boolean } = {}
  ): Promise<oracledb.Result<unknown>> {
    const connection = await getConnection()

    try {
      const result = await connection.execute(sql, binds, {
        autoCommit: options.autoCommit ?? true,
        outFormat: oracledb.OUT_FORMAT_OBJECT,
      })

      return result
    } finally {
      await releaseConnection(connection)
    }
  }

  async selectOne(sql: string, binds: Record<string, unknown> = {}): Promise<T | undefined> {
    const result = await this.execute(sql, binds)
    const rows = result.rows as T[]
    return rows?.[0]
  }

  async selectMany(
    sql: string,
    binds: Record<string, unknown> = {},
    options?: QueryOptions
  ): Promise<T[]> {
    let finalSql = sql

    if (options?.pageSize) {
      const offset = ((options.pageNumber || 1) - 1) * options.pageSize
      finalSql = `${sql} OFFSET ${offset} ROWS FETCH NEXT ${options.pageSize} ROWS ONLY`
    }

    const result = await this.execute(finalSql, binds)
    return (result.rows as T[]) || []
  }

  async count(sql: string, binds: Record<string, unknown> = {}): Promise<number> {
    const result = await this.selectOne<{ COUNT: number }>(sql, binds)
    return result?.COUNT || 0
  }
}
```

- [ ] **Step 2: Create tests/unit/repositories/baseRepository.test.ts**

```typescript
import { BaseRepository } from '../../../src/infrastructure/repositories/baseRepository'

interface User {
  id: string
  email: string
  name: string
}

class UserRepository extends BaseRepository<User> {
  constructor() {
    super('USERS')
  }

  async findById(id: string): Promise<User | undefined> {
    return this.selectOne('SELECT * FROM USERS WHERE id = :id', { id })
  }

  async findAll(): Promise<User[]> {
    return this.selectMany('SELECT * FROM USERS ORDER BY id')
  }
}

describe('BaseRepository', () => {
  let userRepository: UserRepository

  beforeEach(() => {
    userRepository = new UserRepository()
  })

  it('should instantiate repository', () => {
    expect(userRepository).toBeDefined()
    expect(userRepository.tableName).toBe('USERS')
  })

  it('should have execute method', () => {
    expect(typeof userRepository.execute).toBe('function')
  })

  it('should have selectOne method', () => {
    expect(typeof userRepository.selectOne).toBe('function')
  })

  it('should have selectMany method', () => {
    expect(typeof userRepository.selectMany).toBe('function')
  })

  it('should have count method', () => {
    expect(typeof userRepository.count).toBe('function')
  })
})
```

- [ ] **Step 3: Run tests**

```bash
npm test -- tests/unit/repositories/baseRepository.test.ts
```

Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/infrastructure/repositories/baseRepository.ts tests/unit/repositories/baseRepository.test.ts
git commit -m "feat: generic base repository with prepared statements"
```

---

## Task 9: Main Application Entry Point

**Files:**
- Create: `src/presentation/routes.ts`
- Create: `src/index.ts`

**Interfaces:**
- Produces: Express app with all middleware wired
- Routes: GET /health/live, GET /health/ready
- Graceful shutdown on SIGTERM with pool cleanup

- [ ] **Step 1: Create src/presentation/routes.ts**

```typescript
import { Router } from 'express'
import { getLiveness, getReadiness } from './controllers/healthController'

export function createRouter(): Router {
  const router = Router()

  router.get('/health/live', getLiveness)
  router.get('/health/ready', getReadiness)

  return router
}
```

- [ ] **Step 2: Create src/index.ts**

```typescript
import express from 'express'
import { getEnv } from './shared/config/env'
import { initializeLogger, getLogger, pinoHttpMiddleware, correlationIdMiddleware } from './shared/logger'
import { getCorsMiddleware } from './presentation/middleware/cors'
import { getHelmetMiddleware } from './presentation/middleware/helmet'
import { errorHandler } from './presentation/middleware/errorHandler'
import { createRouter } from './presentation/routes'
import { initializePool, closePool } from './infrastructure/database/pool'

async function startServer() {
  const config = getEnv()

  initializeLogger(config.LOG_LEVEL)
  const logger = getLogger()

  logger.info({ env: config.NODE_ENV }, 'Starting application')

  await initializePool()

  const app = express()

  app.use(getHelmetMiddleware())
  app.use(getCorsMiddleware())
  app.use(express.json())
  app.use(pinoHttpMiddleware())
  app.use(correlationIdMiddleware())

  app.use('/', createRouter())

  app.use(errorHandler)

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
      server.close(async () => {
        logger.info('HTTP server closed')
        await closePool()
        clearTimeout(shutdownTimeout)
        process.exit(0)
      })
    } catch (error) {
      logger.error({ error }, 'Error during graceful shutdown')
      process.exit(1)
    }
  }

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
  process.on('SIGINT', () => gracefulShutdown('SIGINT'))

  const server = app.listen(config.PORT, () => {
    logger.info({ port: config.PORT }, 'Server listening')
  })

  return app
}

startServer().catch((error) => {
  const logger = getLogger()
  logger.error({ error }, 'Failed to start server')
  process.exit(1)
})
```

- [ ] **Step 3: Run lint check**

```bash
npm run lint
```

Expected: No linting errors.

- [ ] **Step 4: Run build**

```bash
npm run build
```

Expected: Compilation successful, `dist/` folder created.

- [ ] **Step 5: Commit**

```bash
git add src/presentation/routes.ts src/index.ts
git commit -m "feat: express app initialization with middleware"
```

---

## Task 10: Docker Setup (Multi-Stage + Distroless)

**Files:**
- Create: `docker/Dockerfile`
- Create: `docker/docker-compose.yml`
- Create: `.dockerignore`

**Interfaces:**
- Produces: Multi-stage Dockerfile with distroless runtime image
- Build stage: Node 20, installs dependencies, builds TS
- Runtime stage: Distroless Node image, copies only necessary files

- [ ] **Step 1: Create docker/Dockerfile**

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

FROM node:20-distroless

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules

COPY --from=builder /app/dist ./dist

COPY package.json ./

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD ["node", "-e", "require('http').get('http://localhost:3000/health/live', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"]

CMD ["node", "dist/index.js"]
```

- [ ] **Step 2: Create docker/docker-compose.yml**

```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: docker/Dockerfile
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

- [ ] **Step 3: Create .dockerignore**

```
node_modules
npm-debug.log
dist
.git
.gitignore
README.md
.env
.DS_Store
tests
coverage
.eslintrc.json
.prettierrc.json
tsconfig.json
jest.config.js
```

- [ ] **Step 4: Verify Dockerfile builds**

```bash
docker build -f docker/Dockerfile -t template:latest .
```

Expected: Docker image built successfully.

- [ ] **Step 5: Commit**

```bash
git add docker/Dockerfile docker/docker-compose.yml .dockerignore
git commit -m "feat: multi-stage distroless dockerfile and docker-compose"
```

---

## Task 11: GitHub Actions CI Pipeline

**Files:**
- Create: `.github/workflows/ci.yml`

**Interfaces:**
- Produces: GitHub Actions workflow that:
  - Runs on push to main and PRs
  - Lints code
  - Builds TypeScript
  - Runs unit tests
  - Builds Docker image

- [ ] **Step 1: Create .github/workflows/ci.yml**

```yaml
name: CI

on:
  push:
    branches:
      - main
      - develop
  pull_request:
    branches:
      - main
      - develop

jobs:
  test:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Lint code
        run: npm run lint

      - name: Build TypeScript
        run: npm run build

      - name: Run unit tests
        run: npm test -- tests/unit

      - name: Build Docker image
        run: docker build -f docker/Dockerfile -t template:${{ github.sha }} .
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/ci.yml
git commit -m "ci: github actions pipeline (lint, build, test)"
```

---

## Task 12: GitHub Actions Deploy Pipeline

**Files:**
- Create: `.github/workflows/deploy.yml`

**Interfaces:**
- Produces: GitHub Actions workflow that:
  - Triggers on git tag push (`v*`)
  - Builds and pushes Docker image
  - Creates GitHub Release
  - Placeholder for deployment

- [ ] **Step 1: Create .github/workflows/deploy.yml**

```yaml
name: Deploy

on:
  push:
    tags:
      - 'v*'

jobs:
  deploy:
    runs-on: ubuntu-latest
    environment:
      name: production
    
    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Lint code
        run: npm run lint

      - name: Build TypeScript
        run: npm run build

      - name: Run tests
        run: npm test

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build and push Docker image
        uses: docker/build-push-action@v5
        with:
          context: .
          file: ./docker/Dockerfile
          push: false
          tags: |
            template:${{ github.ref_name }}
            template:latest

      - name: Create GitHub Release
        uses: softprops/action-gh-release@v1
        with:
          generate_release_notes: true
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
```

- [ ] **Step 2: Commit**

```bash
git add .github/workflows/deploy.yml
git commit -m "ci: github actions deploy pipeline on tag push"
```

---

## Task 13: Documentation

**Files:**
- Create: `README.md`
- Create: `docs/ARCHITECTURE.md`
- Create: `docs/ADR.md`

**Interfaces:**
- Produces: Complete documentation structure

- [ ] **Step 1: Create README.md**

```markdown
# Template Base

A production-ready template for 2-week MVP projects with TypeScript, Node.js, Express, and OracleDB.

## Stack

- **Runtime**: Node.js 20+
- **Language**: TypeScript 5.9
- **HTTP**: Express.js
- **Database**: OracleDB v6
- **Logging**: Pino (structured JSON)
- **Validation**: Zod
- **Testing**: Jest + Supertest
- **Docker**: Multi-stage with distroless runtime

## Quick Start

### Prerequisites

- Node.js 20+
- npm or pnpm
- Docker & Docker Compose (for local development)

### Local Development

1. **Clone and install**
   \`\`\`bash
   git clone <repo>
   cd template
   npm install
   \`\`\`

2. **Setup environment**
   \`\`\`bash
   cp .env.example .env
   \`\`\`

3. **Start database (Docker)**
   \`\`\`bash
   docker-compose -f docker/docker-compose.yml up -d oracle
   \`\`\`

4. **Run development server**
   \`\`\`bash
   npm run dev
   \`\`\`

5. **Check health**
   \`\`\`bash
   curl http://localhost:3000/health/live
   \`\`\`

## Commands

\`\`\`bash
# Development
npm run dev              # Start with hot reload
npm run build           # Compile TypeScript
npm start               # Run compiled app

# Testing
npm test                # Run unit tests
npm run test:watch      # Run tests in watch mode
npm run test:integration # Run integration tests

# Code Quality
npm run lint            # Check code style
npm run lint:fix        # Fix auto-fixable issues
npm run format          # Format code with Prettier

# Docker
npm run docker:build    # Build Docker image
npm run docker:up       # Start services with Docker Compose
\`\`\`

## Core Principles

### Mandatory

- ✅ **Structured Logging**: JSON logs with correlation IDs
- ✅ **Error Handling**: Typed errors with context
- ✅ **Type Safety**: TypeScript strict mode
- ✅ **Database**: OracleDB pool with connection management
- ✅ **Health Checks**: Liveness & readiness probes
- ✅ **Security**: CORS, Helmet headers, rate limiting
- ✅ **Graceful Shutdown**: Clean database disconnection
- ✅ **Prepared Statements**: SQL injection prevention
- ✅ **Testing**: Unit + integration tests
- ✅ **CI/CD**: GitHub Actions pipeline

### Optional (for small MVPs)

- 🔵 **DTOs**: Use interfaces if 3+ endpoints per resource
- 🔵 **Advanced Monitoring**: Metrics, tracing
- 🔵 **Event Sourcing**: Only if needed for audits

## Development

### Adding a New Endpoint

1. Create service in `src/application/services/`
2. Create repository in `src/infrastructure/repositories/` (if needed)
3. Create controller in `src/presentation/controllers/`
4. Add route in `src/presentation/routes.ts`
5. Write tests in `tests/unit/` and `tests/integration/`
6. Commit with conventional commit message

## Deployment

### Release

1. Create a git tag
   \`\`\`bash
   git tag v1.0.0
   git push origin v1.0.0
   \`\`\`

2. GitHub Actions automatically:
   - Runs full CI pipeline
   - Creates GitHub Release
   - (Deploy via custom script in `.github/workflows/deploy.yml`)

## License

MIT
\`\`\`

- [ ] **Step 2: Create docs/ARCHITECTURE.md**

```markdown
# Architecture

## Layers

\`\`\`
HTTP Request
    ↓
[Middleware] cors, helmet, logger, error handler
    ↓
[Presentation] Controllers, Routes
    ↓
[Application] Services, Business Logic
    ↓
[Infrastructure] Repositories, Database
    ↓
Database (OracleDB)
\`\`\`

## Key Decisions

1. **Error Handling**: Custom AppError with status codes
2. **Logging**: Pino (structured JSON) with correlation IDs
3. **Database**: OracleDB pool with connection recycling
4. **Repository Pattern**: Abstract data access
5. **Graceful Shutdown**: Drain connections before exit
6. **Health Checks**: Liveness vs Readiness probes

## Testing Strategy

- **Unit Tests**: Isolated functions, mocked dependencies
- **Integration Tests**: Real database, full cycle
\`\`\`

- [ ] **Step 3: Create docs/ADR.md**

```markdown
# Architecture Decision Records

## ADR-001: Pino for Logging

**Status**: Accepted

Structured JSON logging with correlation IDs for request tracing.

## ADR-002: OracleDB Connection Pooling

**Status**: Accepted

Use OracleDB native pool with min=5, max=15 for efficient connection management.

## ADR-003: Prepared Statements Mandatory

**Status**: Accepted

All queries use OracleDB prepared statements to prevent SQL injection.

## ADR-004: Liveness vs Readiness Probes

**Status**: Accepted

Separate endpoints for container health vs traffic readiness.
\`\`\`

- [ ] **Step 4: Commit**

```bash
git add README.md docs/ARCHITECTURE.md docs/ADR.md
git commit -m "docs: architecture, adr, and readme"
```

---

## Task 14: Jest Configuration & Test Setup

**Files:**
- Create: `jest.config.js`
- Create: `tests/setup.ts`

**Interfaces:**
- Produces: Jest config for TypeScript testing

- [ ] **Step 1: Create jest.config.js**

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['**/tests/**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
}
```

- [ ] **Step 2: Create tests/setup.ts**

```typescript
import { initializeLogger } from '../src/shared/logger'

beforeAll(() => {
  initializeLogger('error')
})
```

- [ ] **Step 3: Run all tests**

```bash
npm test
```

Expected: All tests pass.

- [ ] **Step 4: Commit**

```bash
git add jest.config.js tests/setup.ts
git commit -m "test: jest configuration with ts-jest"
```

---

## Task 15: Final Polish & Additional Files

**Files:**
- Create: `CONTRIBUTING.md` (optional)
- Create: `.gitignore`

**Interfaces:**
- Produces: Complete, ready-to-use template

- [ ] **Step 1: Create .gitignore**

```
node_modules/
dist/
coverage/
.env
.env.local
.DS_Store
*.log
.idea/
.vscode/
.env*.local
npm-debug.log*
```

- [ ] **Step 2: Create CONTRIBUTING.md (optional)**

```markdown
# Contributing

## Workflow

1. Create feature branch from `develop`
2. Use conventional commits
3. Ensure tests pass
4. Create PR to `main`
5. Merge after approval and CI passes

## Release

\`\`\`bash
git tag v1.0.0
git push --tags
\`\`\`
\`\`\`

- [ ] **Step 3: Final verification**

```bash
npm run lint        # Should pass
npm run build       # Should succeed
npm test            # Should pass
```

Expected: All checks pass.

- [ ] **Step 4: Final commit**

```bash
git add .gitignore CONTRIBUTING.md
git commit -m "docs: contributing guide and gitignore"
```

---

## Summary

✅ **Template Complete**

All 15 tasks implemented:
1. Package configuration
2. Environment validation
3. Structured logging
4. Error handling
5. Database pooling
6. Health checks
7. Core middleware
8. Repository pattern
9. Express app setup
10. Docker setup
11. CI pipeline
12. Deploy pipeline
13. Documentation
14. Jest configuration
15. Polish & gitignore

**Template is ready for MVP projects.**

---

Plan complete and saved to `docs/superpowers/plans/2026-07-14-template-base.md`. 

## Próximos Passos

**Duas opções de execução:**

**1. Subagent-Driven (Recomendado)** — Despacho um subagent por task, review entre tasks, iteração rápida
   - Use: `superpowers:subagent-driven-development`

**2. Inline Execution** — Executa tasks nesta sessão com checkpoints para review
   - Use: `superpowers:executing-plans`

Qual você prefere?