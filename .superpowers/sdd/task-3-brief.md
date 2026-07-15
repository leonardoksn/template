# Task 3: Add OracleDB Pool (Optional Infrastructure)

**Objective:** Create OracleDB connection pool infrastructure for the server, with docker-compose setup for local testing with a real Oracle database.

**Target Directory:** `/home/leo/projects/template/apps/server`

**Files to Create:**
- `src/infrastructure/database/pool.ts` (OracleDB pool management)
- `src/infrastructure/database/connection.ts` (connection wrapper)
- `tests/integration/database.test.ts` (pool integration tests)
- `docker-compose.yml` (local Oracle database for testing)

**Update:**
- `package.json` (add oracledb dependency)
- `.env.example` (add OracleDB env vars)

**Commit Message:** `feat(server): add oracledb pool infrastructure`

---

## Interfaces Consumed (from Task 1-2)

- `getLogger(): Logger` — from `src/shared/logger/index.ts`
- `env` configuration — from `@template/env/server`

---

## Code to Implement

### 1. src/infrastructure/database/pool.ts

OracleDB pool initialization and lifecycle management.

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

### 2. src/infrastructure/database/connection.ts

Connection wrapper for getting/releasing connections from pool.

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

### 3. tests/integration/database.test.ts

Integration tests for pool (skipped by default, enabled when Oracle is available).

```typescript
import { describe, it, expect } from 'vitest'
import { getPool, closePool } from '../../src/infrastructure/database/pool'

describe('Database Pool', () => {
  it('should throw if pool not initialized', () => {
    expect(() => getPool()).toThrow('Pool not initialized')
  })
})
```

### 4. docker-compose.yml

Local Oracle XE database for testing. Place in `apps/server/docker-compose.yml`.

```yaml
version: '3.8'

services:
  oracle:
    image: gvenzl/oracle-xe:latest
    environment:
      ORACLE_PASSWORD: oracle
      ORACLE_CHARACTERSET: AL32UTF8
    ports:
      - "1521:1521"
    volumes:
      - oracle_data:/opt/oracle/oradata
    healthcheck:
      test: ["CMD", "sqlplus", "-L", "system/oracle@//localhost:1521/XEPDB1", "as", "sysdba"]
      interval: 10s
      timeout: 5s
      retries: 3
      start_period: 30s
    deploy:
      resources:
        limits:
          memory: 2G

volumes:
  oracle_data:
```

---

## Steps

1. Create `src/infrastructure/database/pool.ts` with exact code above
2. Create `src/infrastructure/database/connection.ts` with exact code above
3. Create `tests/integration/database.test.ts` with exact code above
4. Create `docker-compose.yml` in `apps/server/` with exact YAML above
5. Update `package.json`:
   - Add `"oracledb": "^6.0.0"` to dependencies
   - Run `pnpm install` to install oracledb
6. Update `.env.example` to add:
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
   ```
7. **Test with real Oracle:**
   - Run `docker-compose up -d` to start Oracle container
   - Wait ~30s for Oracle to be healthy
   - Run `pnpm test -- tests/integration/database.test.ts` — should pass (pool not initialized check)
   - Optional: modify test temporarily to call `initializePool()`, verify connection works, revert
   - Run `docker-compose down` to stop Oracle
8. Run `pnpm exec tsc -b --force` to verify no TS errors
9. Commit with message: `feat(server): add oracledb pool infrastructure`

---

## Expected Outcome

- ✅ All 4 files created (pool.ts, connection.ts, database.test.ts, docker-compose.yml)
- ✅ `pnpm install` succeeds (oracledb added)
- ✅ `pnpm test -- tests/integration/database.test.ts` passes
- ✅ Docker Compose starts Oracle successfully (healthcheck passes)
- ✅ No TypeScript errors
- ✅ Git commit created
