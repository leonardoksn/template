# Task 4: Refactor Server Dockerfile

**Files:** `apps/server/Dockerfile`

**Content:**
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/server ./apps/server
COPY packages ./packages
RUN npm install -g pnpm && pnpm install --frozen-lockfile
RUN cd apps/server && pnpm build

FROM node:20-distroless
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/apps/server/node_modules ./apps/server/node_modules
COPY --from=builder /app/packages ./packages
COPY --from=builder /app/apps/server/dist ./apps/server/dist
COPY --from=builder /app/apps/server/package.json ./apps/server/

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD ["node", "-e", "require('http').get('http://localhost:3000/health/live', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"]

WORKDIR /app/apps/server
CMD ["node", "dist/index.mjs"]
```

**Steps:** Create Dockerfile, test build, commit: `chore(server): refactor dockerfile with multi-stage and distroless`

**Expected:** Image builds, distroless base, healthcheck working.
