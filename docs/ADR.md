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

## ADR-005: Pino + Fastify for Logging

**Status**: Accepted

Use Pino for structured JSON logging with Fastify integration via pino-http middleware and correlation IDs.

Rationale: Fast, structured, correlation ID support, Fastify-native integration.

## ADR-006: Graceful Shutdown Handler

**Status**: Accepted

Listen for SIGTERM/SIGINT, drain active connections, close within 10s timeout.

Rationale: Kubernetes/Docker expects graceful handling; prevents abrupt connection termination.

## ADR-007: OracleDB Pool Pattern

**Status**: Accepted

Optional infrastructure for database-backed endpoints. Pool min=5, max=15, timeout=10s.

Rationale: Connection reuse, leak prevention, configurable limits.
