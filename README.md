# Template Base - Full Stack MVP

Template para desenvolvimento de **MVPs em 2-4 semanas** com qualidade profissional. Stack Node.js + React + TypeScript + Fastify + tRPC + OracleDB.

**Este repositório é um guia de princípios e padrões, não uma aplicação finalizada.**

---

## 🎯 Propósito

Estabelecer padrões de desenvolvimento que equilibrem:
- ✅ **Qualidade:** Testes, tipos, erros estruturados, observabilidade
- ✅ **Pragmatismo:** MVP em 2-4 semanas
- ✅ **Manutenibilidade:** Código que cresce com o projeto

## 📋 Princípios Arquiteturais

- **[docs/PRINCIPLES.md](./docs/PRINCIPLES.md)** — 18 princípios backend
- **[docs/FRONTEND_PRINCIPLES.md](./docs/FRONTEND_PRINCIPLES.md)** — 24 princípios frontend

**Leia antes de começar.**

---

## 🚀 Quick Start

```bash
# Setup
git clone <url> my-project
cd my-project
pnpm install

# Backend
cd apps/server
cp .env.example .env.local
pnpm dev

# Frontend
cd apps/web
pnpm dev

# Tests
pnpm test
pnpm check-types
pnpm lint
```

---

## 🏗️ Estrutura

```
template/
├── apps/
│   ├── server/      # Fastify + tRPC + OracleDB
│   ├── web/         # React + Vite + Zustand
│   └── fumadocs/    # Docs (exemplo)
├── packages/
│   ├── api/         # tRPC routers
│   ├── config/      # Shared configs
│   ├── env/         # Environment schema
│   └── types/       # Global types
└── docs/
    ├── PRINCIPLES.md
    ├── FRONTEND_PRINCIPLES.md
    └── ADR.md
```

---

## 📚 Tech Stack

**Backend:** Node.js 20 + Fastify + tRPC + OracleDB + Pino Logger  
**Frontend:** React 19 + Vite + React Hook Form + TanStack Query + Zustand  
**Testing:** Vitest + Testing Library + Playwright  
**Container:** Docker (distroless backend, nginx frontend)  

---

## 📖 Docs

- [Backend Quick Start](./apps/server/README.md)
- [API Routes](./apps/server/ROUTES_GUIDE.md)
- [Backend Principles](./docs/PRINCIPLES.md)
- [Frontend Principles](./docs/FRONTEND_PRINCIPLES.md)

---

**Version:** 2.0 Refinado (2026-07-15)
