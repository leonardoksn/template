# API Routes Guide

## Overview

Servidor com rotas públicas, rotas protegidas com autenticação Bearer, e health checks que testam a conexão com o banco de dados.

**Token válido para testes:** `bearer-example-token-123`

---

## Public Routes (sem autenticação)

### GET `/api/info`
Retorna informações básicas do servidor.

```bash
curl http://localhost:3000/api/info
```

Response (200 OK):
```json
{
  "message": "Servidor funcionando",
  "timestamp": "2026-07-15T00:00:00.000Z",
  "version": "1.0.0"
}
```

### GET `/api/users`
Retorna lista de usuários.

```bash
curl http://localhost:3000/api/users
```

Response (200 OK):
```json
[
  {
    "id": 1,
    "name": "Alice",
    "email": "alice@example.com"
  },
  {
    "id": 2,
    "name": "Bob",
    "email": "bob@example.com"
  }
]
```

---

## Protected Routes (com autenticação Bearer)

Todas as rotas protegidas requerem o header `Authorization: Bearer <token>`.

### POST `/api/protected`
Cria um novo recurso protegido.

```bash
curl -X POST http://localhost:3000/api/protected \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer bearer-example-token-123" \
  -d '{"name":"John","email":"john@example.com"}'
```

Response (201 Created):
```json
{
  "id": 0.123456,
  "name": "John",
  "email": "john@example.com",
  "createdAt": "2026-07-15T00:00:00.000Z"
}
```

**Sem token (401):**
```bash
curl -X POST http://localhost:3000/api/protected \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@example.com"}'
```

Response (401 Unauthorized):
```json
{
  "error": {
    "message": "Missing authorization header",
    "code": "UNAUTHORIZED"
  }
}
```

### GET `/api/protected/profile/:id`
Retorna perfil protegido.

```bash
curl http://localhost:3000/api/protected/profile/123 \
  -H "Authorization: Bearer bearer-example-token-123"
```

Response (200 OK):
```json
{
  "id": "123",
  "name": "Protected User",
  "email": "user@example.com",
  "role": "admin",
  "createdAt": "2026-01-01T00:00:00Z"
}
```

### DELETE `/api/protected/data/:id`
Deleta dados protegidos.

```bash
curl -X DELETE http://localhost:3000/api/protected/data/456 \
  -H "Authorization: Bearer bearer-example-token-123"
```

Response (200 OK):
```json
{
  "success": true,
  "deletedId": "456",
  "timestamp": "2026-07-15T00:00:00.000Z"
}
```

---

## Health Check Routes

### GET `/health/live`
Liveness probe — retorna 200 sempre que o servidor está rodando.

```bash
curl http://localhost:3000/health/live
```

Response (200 OK):
```json
{
  "status": "ok",
  "timestamp": "2026-07-15T00:00:00.000Z",
  "checks": {}
}
```

### GET `/health/ready`
Readiness probe — testa a conexão com o banco de dados.

```bash
curl http://localhost:3000/health/ready
```

Response (200 OK quando DB OK):
```json
{
  "status": "ok",
  "timestamp": "2026-07-15T00:00:00.000Z",
  "checks": {
    "database": {
      "status": "ok",
      "responseTime": 45
    }
  }
}
```

Response (503 Service Unavailable quando DB falha):
```json
{
  "status": "degraded",
  "timestamp": "2026-07-15T00:00:00.000Z",
  "checks": {
    "database": {
      "status": "error",
      "responseTime": 120,
      "message": "Pool not initialized. Call initializePool() first."
    }
  }
}
```

---

## Authentication Errors

### Missing Authorization Header
```bash
curl -X POST http://localhost:3000/api/protected
```

Response (401):
```json
{
  "error": {
    "message": "Missing authorization header",
    "code": "UNAUTHORIZED"
  }
}
```

### Invalid Token
```bash
curl -X POST http://localhost:3000/api/protected \
  -H "Authorization: Bearer invalid-token"
```

Response (401):
```json
{
  "error": {
    "message": "Invalid or expired token",
    "code": "UNAUTHORIZED"
  }
}
```

---

## Logging

Todas as requisições são logadas com correlation ID no header `x-correlation-id`.

```bash
curl -sD - http://localhost:3000/api/users | grep x-correlation-id
x-correlation-id: 550e8400-e29b-41d4-a716-446655440000
```

Para usar correlation ID específico:

```bash
curl http://localhost:3000/api/users \
  -H "x-correlation-id: custom-id-123"
```

---

## Running Tests

```bash
# Run all tests
pnpm test

# Run only route tests
pnpm test -- tests/integration/routes.test.ts

# Run with verbose output
pnpm test -- --reporter=verbose
```
