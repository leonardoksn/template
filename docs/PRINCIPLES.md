# Princípios Arquiteturais - Template Base

Guia de princípios para desenvolvimento de software respeitando qualidade, mantenibilidade e pragmatismo. Estes princípios orientam a criação de MVPs e projetos pequenos (2-4 semanas) mantendo padrões profissionais.

---

## 1. Testes Automatizados (Obrigatório)

**Objetivo:** Garantir confiabilidade e facilitar refatoração.

- Todos os features críticos devem ter testes automatizados (unitários e/ou integração)
- Testes devem cobrir comportamento, não apenas linhas de código
- Use TDD quando apropriado (write tests first para lógica complexa)
- Para MVPs: testes dos casos de uso principais, não cobertura 100%

**Princípio:** Código sem testes é código quebrado que você simplesmente não descobriu ainda.

---

## 2. Logs Estruturados (Obrigatório)

**Objetivo:** Observabilidade e rastreamento de requisições em produção.

- Logs estruturados em JSON para facilitar parsing em ferramentas de centralização
- **Correlation ID:** toda requisição deve ter um ID único propagado em toda a cadeia
  - Cliente envia `x-correlation-id` header (opcional)
  - Servidor gera UUID se não fornecido
  - Todos os logs da requisição incluem o correlation ID
- Log levels apropriados: `debug`, `info`, `warn`, `error`
- Logs incluem contexto relevante (IDs, métodos, timestamps)
- Em produção: apenas `info` e acima

**Princípio:** Se não está logado, não aconteceu. Se não tem correlation ID, é impossível debugar em produção.

---

## 3. Tratamento de Erro Tipado (Obrigatório)

**Objetivo:** Erros previsíveis, tratáveis e informativos.

- `AppError`: classe base com `statusCode`, `code`, `context`
- Factory functions para erros comuns: `ValidationError`, `NotFoundError`, `UnauthorizedError`, `ConflictError`
- Serialização segura via `toJSON()` (contexto apenas em `development`)
- Middleware de erro centralizado captura e loga com `correlationId`
- Status HTTP apropriados (400, 401, 403, 404, 409, 500)

**Princípio:** Erros previsíveis são infinitamente melhores que exceções genéricas.

---

## 4. Health Checks (Obrigatório)

**Objetivo:** Observabilidade do estado da aplicação para orquestração (Kubernetes, Docker Compose).

- **Liveness probe** (`/health/live`): retorna 200 sempre que processo está vivo
  - Usado para detectar se container morreu
  - Simples e rápido (sem I/O)
  
- **Readiness probe** (`/health/ready`): retorna 200 apenas quando app está pronto para tráfego
  - Testa dependências críticas (database, caches, etc.)
  - Retorna 503 Service Unavailable se alguma dependência falha
  - Inclui status detalhado das verificações

**Princípio:** Um container vivo mas indisponível é pior que morto — precisa sinalar quando está pronto.

---

## 5. Graceful Shutdown (Obrigatório)

**Objetivo:** Encerramento limpo de conexões e requests pendentes.

- Captura sinais `SIGTERM` e `SIGINT`
- Fecha servidor e pools de conexão gracefully
- Timeout de 10s force-exit se shutdown não completar
- Log de início e conclusão do shutdown

**Princípio:** Encerramento abrupto causa perda de dados. Encerramento gracioso evita corrupção.

---

## 6. Database Connection Pooling (Obrigatório)

**Objetivo:** Eficiência de conexão e controle de recursos.

- Pool configurável: `min`, `max`, `timeout`
- OracleDB exemplo: `poolMin=5`, `poolMax=15`, `queueTimeout=10000ms`
- Inicialização centralizada e validação
- Conexões retornadas ao pool automaticamente
- Prepared statements para prevenir SQL injection

**Princípio:** Conexões de banco são caras. Pool as reutiliza. Sem pool, escala morre em 10 requisições.

---

## 7. Autenticação & Autorização

**Objetivo:** Controle de acesso seguro.

**Autenticação (obrigatório para rotas protegidas):**
- Bearer token simples para MVPs (pode evoluir para JWT, OAuth2)
- Middleware que valida header `Authorization: Bearer <token>`
- Retorna 401 se ausente ou inválido

**Autorização (opcional para MVPs, recomendado se houver múltiplos papéis):**
- Role-based access control (RBAC) simples se necessário
- Middleware que verifica permissões
- Retorna 403 se usuário não tem acesso

**Princípio:** Qualquer rota pública é assumida insegura até comprovado contrário.

---

## 8. Docker & Container (Obrigatório para Deploy)

**Objetivo:** Imagem otimizada, segura e leve.

**Multi-stage build:**
- Stage 1 (builder): Node Alpine, instala deps, compila TypeScript
- Stage 2 (runtime): Distroless (gcr.io/distroless/nodejs*), copia apenas dist
- Resultado: imagem ~200MB (vs 500MB+ com Node completo)

**Health check:**
- `HEALTHCHECK` instruction aponta a liveness probe
- Orquestrador (Docker Compose, K8s) usa para detectar container morto

**Segurança:**
- Distroless: sem shell, sem pacote manager, sem vulnerabilidades desnecessárias
- Nonroot user implícito (distroless)
- Sem código-fonte em produção

**Princípio:** Menor imagem = menos vulnerabilidades = deploy mais rápido. Distroless é a escolha padrão.

---

## 9. Environment Variables & Secrets

**Objetivo:** Configuração separada de código, segurança de credenciais.

**Variáveis de ambiente:**
- Constantes não-sensíveis: DNS, portas, log levels, feature flags
- Validadas com schema (Zod) at startup
- Tipadas em TypeScript

**Secrets:**
- Credenciais: senhas DB, tokens API, chaves de criptografia
- Docker Secrets (produção) ou variáveis de ambiente (desenvolvimento)
- Nunca commitadas no repo
- `.env.example` documenta com placeholders

**Princípio:** Código não deve saber onde seus dados vivem. Deve ser configurável por onde roda.

---

## 10. Structured Error Handling & Validation

**Objetivo:** Erros informativos, validação clara.

**Validation (quando necessário):**
- Para input do usuário (POST/PUT bodies)
- Use schema libraries (Zod, etc.) if complex
- Para MVPs: validação simples, não over-engineer
- Retorna 400 Bad Request com mensagem clara

**Error context:**
- Inclua informações úteis (campo que falhou, valor inválido, sugestão de fix)
- Mantenha simples em produção (sem stack traces para usuário)

**Princípio:** Validação clara no input evita bugs silenciosos downstream.

---

## 11. Separation of Concerns (SRP - Single Responsibility Principle)

**Objetivo:** Código legível, testável, manutenível.

**Camadas sugeridas (opcional para MVPs, recomendado se projeto evolui):**
- `presentation/`: routes, controllers, middleware (HTTP interface)
- `infrastructure/`: database, external APIs, I/O (concrete implementations)
- `shared/`: logger, errors, types (cross-cutting concerns)
- `domain/`: business logic (opcional, apenas se DDD necessário)

**Princípio:** Cada módulo faz uma coisa bem. Facilita testes, reutilização, refatoração.

---

## 12. Type Safety (TypeScript Strict Mode)

**Objetivo:** Prevenir bugs em tempo de compilação.

- `strict: true` obrigatório
- Sem `any` types (exceto quando inevitável com biblioteca mal tipada)
- Parâmetros e retornos tipados
- Union types para erros/resultados quando apropriado

**Princípio:** Type system é você dormindo, compilador verificando. Bugs de type não chegam em produção.

---

## 13. Logging vs Monitoring vs Observability

**Objetivo:** Entender o que aplicação está fazendo.

- **Logs:** eventos estruturados (o que aconteceu)
- **Metrics:** números (quantos requests, latência, erros)
- **Traces:** correlação entre eventos (correlation ID)

Para MVPs, comece com **logs estruturados** (fácil, útil). Adicione metrics/traces se necessário.

**Princípio:** Observabilidade é diferente de monitoramento. Loga o que você quer descobrir, não tudo.

---

## 14. MVP Pragmatism (2-4 Week Projects)

**Objetivo:** Entregar rápido sem sacrificar qualidade fundamental.

**NÃO necessário para MVP:**
- ❌ Camadas 6+ em arquitetura
- ❌ DDD full (use se já é expert)
- ❌ Middleware em excesso
- ❌ Validação extrema (apenas input crítico)
- ❌ Autenticação OAuth2/SAML (Bearer simples é ok)
- ❌ Cache distribuído (comece com in-memory)
- ❌ CQRS, Event Sourcing (use se domínio é complexo)

**Sempre necessário para MVP:**
- ✅ Testes dos casos de uso principais
- ✅ Logs estruturados com correlation ID
- ✅ Tratamento de erro centralizado
- ✅ Health checks (liveness + readiness)
- ✅ Graceful shutdown
- ✅ Database pooling
- ✅ Type safety (TypeScript strict)
- ✅ Docker para deploy

**Princípio:** Perfeito é inimigo do bom. MVP lançado é MVP que aprende com usuários. Refatore conforme aprende.

---

## 15. Git & Commits

**Objetivo:** Histórico legível e rastreável.

- **Conventional Commits:** `<type>: <description>`
  - Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `perf`
  - Imperative mood: "add logging" (não "added logging")
  - Max 72 chars per line
  
- **One commit per logical change** (não squash artificialmente)
- **Commits devem compilar** (tsc clean, testes passing)
- **PR antes de merge** para revisão

**Princípio:** Git log é seu livro de história. Legível, ajuda futuro-você debugar sem morrer em `git blame`.

---

## 16. CI/CD Pipeline

**Objetivo:** Automação de build, test, deploy.

**Minimal CI:**
- Trigger: push to main + PR
- Steps:
  1. Checkout code
  2. Install deps
  3. Type check
  4. Lint
  5. Test
  6. Build
  7. Docker build (validation)

**Deploy:**
- Tagged release triggers docker push + deploy
- Manual approval for production

**Princípio:** Automação é repetibilidade com zero chance de erro humano. Não pushia código sem passar CI.

---

## 17. Code Review & Documentation

**Objetivo:** Conhecimento compartilhado, qualidade consistente.

**Documentation (obrigatório):**
- `README.md`: quick start, env vars, commands
- `ROUTES_GUIDE.md` (se API): curl examples para cada endpoint
- Inline comments apenas para **por quê**, não **o quê**

**Code review:**
- PRs com >200 linhas pedem revisão
- Checklist: tests passing, types ok, errors logged, no hardcoded secrets

**Princípio:** Código revisat é código que passa. Não é gatekeeping, é troca de conhecimento.

---

## 18. Release & Versioning

**Objetivo:** Rastreabilidade e histórico de mudanças.

**Semantic Versioning (semver):**
- `MAJOR.MINOR.PATCH` (ex: v1.2.3)
- MAJOR: mudanças breaking (API incompatível)
- MINOR: features novas (compatível backward)
- PATCH: bug fixes

**Tags Git:**
- Tag a release: `git tag -a v1.0.0 -m "Release v1.0.0"`
- CI/CD detecta tag → automação de deploy

**Changelog:**
- Um arquivo `CHANGELOG.md` com resumo de cada release
- Baseado em conventional commits

**Princípio:** Versão clara é contrato com usuários: sabem quando upgrade é safe.

---

## Como Usar Este Template

1. **Clone e customize:**
   ```bash
   git clone <template> my-project
   cd my-project
   pnpm install
   ```

2. **Implemente seu domínio:**
   - Adicione rotas em `src/presentation/routes.ts`
   - Lógica em `src/infrastructure/` ou `src/domain/`
   - Testes em `tests/`

3. **Configure:**
   - Copie `.env.example` → `.env.local`
   - Preencha com valores locais

4. **Deploy:**
   - `docker build -f apps/server/Dockerfile -t myapp:v1.0.0 .`
   - Tag release: `git tag -a v1.0.0`
   - CI/CD automatiza docker push + deploy

5. **Monitore:**
   - `curl localhost:3000/health/live` (sempre 200)
   - `curl localhost:3000/health/ready` (503 se DB down)
   - Logs em stdout/stderr (JSON)

---

## Checklist de MVP Launch

- [ ] Testes passando
- [ ] TypeScript sem erros
- [ ] Lint passando
- [ ] Dockerfile compila
- [ ] Health checks respondendo
- [ ] `.env.example` documentado
- [ ] `README.md` com quick start
- [ ] Git commits em conventional format
- [ ] No hardcoded secrets
- [ ] Graceful shutdown testado

---

## Evoluindo Além do MVP

Conforme projeto cresce:

1. **Autenticação:** JWT, OAuth2
2. **Autorização:** RBAC, ABAC
3. **Caching:** Redis
4. **Queue:** Bull, RabbitMQ
5. **Metrics:** Prometheus
6. **Tracing:** Jaeger
7. **DDD:** se domínio complexo
8. **Event-driven:** Kafka
9. **API Gateway:** Kong
10. **IaC:** Terraform

---

## Referências

- [Conventional Commits](https://www.conventionalcommits.org/)
- [SOLID Principles](https://en.wikipedia.org/wiki/SOLID)
- [12-Factor App](https://12factor.net/)
- [Release It! (by Michael Nygard)](https://pragprog.com/titles/mnee2/release-it-second-edition/)
- [Health Checks (AWS)](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-health-checks.html)
- [Google SRE Book](https://sre.google/sre-book/)

---

**Última atualização:** 2026-07-15  
**Versão:** 1.0 MVP
