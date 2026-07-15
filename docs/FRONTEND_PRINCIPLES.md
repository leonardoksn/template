# Princípios Frontend - Template Base

Guia de princípios para desenvolvimento frontend em React/TypeScript. Harmoniza com princípios backend e foca em qualidade, performance e experiência do usuário para MVPs.

---

## Princípios Obrigatórios (MVP)

### 1. React Hook Form para Formulários (Obrigatório)

**Objetivo:** Formulários performáticos, sem re-renders desnecessários.

- Use `react-hook-form` para qualquer formulário com mais de 1 input
- **Nunca** use `useState` para gerenciar estado de formulário completo
- `FormData` API é aceitável para casos muito simples (1-2 campos)
- Hook Form + Zod para validação integrada

**Princípio:** Hook Form gerencia re-renders, validação, erro. Você só maneja lógica.

---

### 2. Evitar useEffect para Data Fetching (Obrigatório)

**Objetivo:** Queries centralizadas, cache automático, sincronização.

- Use **TanStack Query (tRPC client)** para fetch de dados
- useEffect é apenas para side effects não-data (event listeners, cleanup)
- TanStack Query fornece: cache, refetch, loading/error states, background sync

**Exceções:** Event listeners, timers, cleanup são ok com useEffect.

**Princípio:** TanStack Query é infraestrutura de dados. useEffect é hammer — nem tudo é nail.

---

### 3. Separação de Concerns - Não Misture Código (Obrigatório)

**Objetivo:** Componentes focados em UI, lógica isolada, reutilizável.

**Estrutura de pasta para componente:**
```
components/LoginForm/
├── LoginForm.tsx          # Componente React (JSX apenas)
├── _hooks/                # Hooks do componente
│   └── useLoginForm.ts
├── _utils/                # Funções utilitárias
│   └── validateEmail.ts
├── _constants/            # Constantes locais
│   └── ERROR_MESSAGES.ts
├── _types/                # Types/Interfaces locais
│   └── LoginFormProps.ts
└── index.ts               # Export
```

**Regra Crítica:** Interfaces, tipos, funções, constantes e utils **NUNCA** podem estar no mesmo módulo do componente. Use `_types/`, `_utils/`, `_constants/`, `_hooks/` **obrigatoriamente**.

**Princípio:** Componente é UI. Lógica é reutilizável. Separação desde início.

---

### 4. Componentes Pequenos e Específicos (Obrigatório)

**Objetivo:** Reusabilidade, testabilidade, readabilidade.

- Componentes < 300 linhas (idealmente < 100)
- Uma responsabilidade por componente (SRP)
- Props explícitas (não spread objects vazios)
- Nenhuma lógica complexa dentro de JSX

**Princípio:** Componente pequeno = fácil debugar, reutilizar, testar.

---

### 5. Convenção "_" para Arquivos Privados do Componente (Obrigatório)

**Objetivo:** Claro quais arquivos são internos vs públicos.

- `_hooks/`, `_utils/`, `_constants/`, `_types/` são privados do componente
- Não importe diretamente: `from "LoginForm/_hooks/useLoginForm"`
- Se precisa reutilizar: move para `src/hooks/` ou `src/lib/`

**Princípio:** Prefixo "_" sinaliza "não use de fora".

---

### 6. Estado Global com Zustand ou Jotai (Obrigatório)

**Objetivo:** Estado compartilhado entre componentes sem prop drilling.

- Para estado simples (tema, autenticação): **Zustand**
- Para estado reativo granular: **Jotai**
- **Nunca** use Context para estado que muda frequente

**Princípio:** Zustand/Jotai = estado global simples. Redux = overkill para MVP.

---

### 7. Persistência de Sessão (Autenticação) (Obrigatório)

**Objetivo:** UX: voltar à página sem re-login.

**Fluxo:**
1. Login bem-sucedido → Servidor seta `httpOnly` cookie com token/sessão
2. Cliente armazena user no Zustand
3. No mount da app: valida se cookie/sessão é válida
4. Se válido → carrega user, redireciona para dashboard
5. Se inválido → redireciona para login

**Princípio:** Cookie httpOnly é seguro. Validação no server é source of truth.

---

### 8. Responsive Design (Obrigatório)

**Objetivo:** UX em mobile, tablet, desktop.

- Mobile-first: estilo para mobile, depois `@media` para screens maiores
- Tailwind ou CSS Modules com media queries
- Teste em 320px, 768px, 1280px+ (mobile, tablet, desktop)
- Nenhum scroll horizontal (exceto tabelas em mobile)

**Princípio:** Responsive não é "desktop que diminui". É "mobile que expande".

---

### 9. Pasta de Components Obrigatória (Obrigatório)

**Objetivo:** Estrutura clara, reutilização facilitada.

**Estrutura:**
```
src/
├── components/                 # Componentes reutilizáveis
│   ├── Button/
│   ├── Card/
│   ├── LoginForm/
│   │   ├── LoginForm.tsx
│   │   ├── _hooks/
│   │   ├── _utils/
│   │   ├── _constants/
│   │   ├── _types/
│   │   └── index.ts
│   └── Header/
├── pages/                      # Páginas (rotas)
├── hooks/                      # Hooks reutilizáveis
├── lib/                        # Funções reutilizáveis
├── stores/                     # Estado global (Zustand)
└── types/                      # Types globais
```

**Regra:** Todos os componentes DEVEM estar em `src/components/`, nunca soltos em `src/`.

**Princípio:** Organização clara = fácil encontrar e reutilizar código.

---

### 10. Fallback Page para 404 (Obrigatório)

**Objetivo:** UX quando usuário acessa página não mapeada.

**Opções:**
1. Redirecionar para home: `<Navigate to="/" replace />`
2. Mostrar página 404: dedicada com mensagem amigável

```typescript
// routes.tsx
import { NotFoundPage } from "@/pages/NotFoundPage"

const routes = [
  { path: "/", element: <HomePage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "*", element: <NotFoundPage /> },  // Catch-all
]
```

**NotFoundPage deve:**
- Mensagem clara: "Página não encontrada"
- Link para home
- Opcional: sugestões de páginas populares

**Princípio:** Qualquer URL deve retornar algo, nunca erro em branco.

---

## Princípios Adicionais Recomendados

### 11. Error Handling & Validation (Importante)

**Objetivo:** Erros claros, prevenção de bugs.

**Error Boundaries - Escopo:**
- **Nível de página** (obrigatório): `pages/DashboardPage.tsx`
- **Por seção crítica** (recomendado): modal, form, list
- **NÃO** em cada componente pequeno (overhead desnecessário)

```typescript
// pages/DashboardPage.tsx
export function DashboardPage() {
  return (
    <ErrorBoundary>
      <div>
        <Header />
        <ErrorBoundary>
          <UserList />
        </ErrorBoundary>
        <ErrorBoundary>
          <Analytics />
        </ErrorBoundary>
      </div>
    </ErrorBoundary>
  )
}
```

**Validação:**
- Zod + React Hook Form integrados
- Validação client (UX) + server (segurança)
- Mensagens claras em português

**Princípio:** Error Boundary é segurança de rede (evita crash da app), não debug de componente.

---

### 12. TypeScript Strict - Separação Total (Importante)

**Objetivo:** Bugs em compile-time, separação clara de responsabilidades.

**Obrigatório:**
- `strict: true`
- Nenhum `any`
- Tipos para props: `interface ComponentProps { ... }`
- Tipos para estado: `useState<User | null>(null)`

**CRÍTICO - Tipos/Constantes/Funções NUNCA no componente:**

```typescript
// ❌ ERRADO - Tudo misturado
export function LoginForm() {
  interface LoginData { email: string; password: string }
  const ERROR_MESSAGES = { invalid: "Inválido" }
  const validate = (email: string) => email.includes("@")
  return <form>...</form>
}

// ✅ CORRETO - Separação total
// _types/LoginFormProps.ts
export interface LoginData {
  email: string
  password: string
}

// _constants/ERROR_MESSAGES.ts
export const ERROR_MESSAGES = { invalid: "Inválido" }

// _utils/validate.ts
export const validate = (email: string) => email.includes("@")

// LoginForm.tsx
import { LoginData } from "./_types/LoginFormProps"
import { ERROR_MESSAGES } from "./_constants/ERROR_MESSAGES"
import { validate } from "./_utils/validate"

export function LoginForm() {
  return <form>...</form>
}
```

**Princípio:** Se está em `_tipos/`, `_utils/`, `_constants/` é testável, reutilizável, mantível. Componente é pura UI.

---

### 13. Linting & Formatting (Obrigatório)

**Objetivo:** Código consistente.

- **Biome** para formatação
- **ESLint** + `typescript-eslint` para linting
- Pre-commit hook valida antes de commit
- CI/CD bloqueia se lint falha

---

### 14. Testes Frontend (Importante)

**Objetivo:** Confiança, refatoração segura.

**Tipos:**
- **Unit:** Funções puras, hooks → Vitest
- **Integration:** Componentes + interação → Vitest + Testing Library
- **E2E:** Fluxos completos → Playwright

**Coverage:** ≥ 80% para componentes críticos.

---

### 15. tRPC Integration (Obrigatório para SPA)

**Objetivo:** Chamadas type-safe, end-to-end.

**OBRIGATÓRIO se SPA:** Backend e frontend devem estar no **mesmo repositório** (monorepo). Facilita:
- Refatoração simultânea frontend + backend
- Types compartilhados automaticamente
- Mesmo versionamento
- Deploy sincronizado

```typescript
// ✅ Chamada type-safe
import { trpc } from "@/utils/trpc"

function UserList() {
  const { data: users } = trpc.users.list.useQuery()
  const createUser = trpc.users.create.useMutation()
}
```

**Princípio:** tRPC = TypeScript end-to-end. Refatore no backend, frontend avisa se quebrou. Same repo = menos surpresas.

---

### 16. Monorepo Structure (Recomendado)

**Objetivo:** Código reutilizável, dependências claras.

```
packages/
├── ui/                    # Componentes reutilizáveis
├── hooks/                 # Hooks reutilizáveis
└── types/                 # Types compartilhados

apps/
├── web/                   # App principal
└── admin/                 # App secundária (se houver)
```

---

### 17. Composição de Componentes (Recomendado)

Evite prop drilling com composição:

```typescript
// ✅ Composição
<Card>
  <Card.Header title="Users" />
  <Card.Body>
    <UserList />
  </Card.Body>
  <Card.Footer />
</Card>
```

---

### 18. Context para Props (Recomendado)

Use Context apenas para props, não estado:

```typescript
// ✅ Context para props (tema, idioma, etc)
const ThemeContext = React.createContext()

function ThemeProvider({ children, theme }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
}
```

---

### 19. Debounce & Rate Limiting (Importante)

Para search, resize events:

```typescript
import { useDebouncedValue } from "@/hooks/useDebouncedValue"

export function SearchUsers() {
  const [query, setQuery] = useState("")
  const debouncedQuery = useDebouncedValue(query, 300)
  const { data: results } = trpc.users.search.useQuery({ q: debouncedQuery })
}
```

---

### 20. Loading States & Skeleton Screens (Recomendado)

**Objetivo:** UX melhor durante requisições.

- Skeleton screen no lugar de spinner
- Loading state em botão durante submit
- Placeholder em dados que carregam

---

### 21. Dark Mode (Recomendado)

**Objetivo:** Preferência do usuário, menos fadiga visual.

- Detecta `prefers-color-scheme`
- Armazena em Zustand
- CSS variables ou Tailwind `dark:`

---

### 22. Optimistic Updates com Cache Query (Importante)

**Objetivo:** UX melhor + eficiência de queries.

**Não é apenas atualizar UI, mas também cache da query:**

```typescript
// ✅ Optimistic update com cache
const updateUser = trpc.users.update.useMutation({
  onMutate: async (newUser) => {
    // 1. Atualizar cache imediatamente (sem re-fetch)
    queryClient.setQueryData(
      ["users", { id: newUser.id }],
      newUser  // Usa novo valor
    )
    
    // 2. Atualizar lista também (se houver)
    queryClient.setQueryData(
      ["users", "list"],
      (old) => old.map(u => u.id === newUser.id ? newUser : u)
    )
  },
  onSuccess: (data) => {
    // Servidor retornou valor final, cache já está correto
    // Nenhuma invalidação necessária
  },
  onError: (err, newUser, context) => {
    // Reverte cache ao valor anterior se erro
    queryClient.setQueryData(["users", { id: newUser.id }], context.previousUser)
  },
})
```

**Benefício:** Não precisa fazer nova query. Apenas o registro que você editou é atualizado no cache. Sem refetch de tudo.

**Princípio:** Otimismo = UI rápida. Cache = sem re-fetch desnecessário.

---

### 23. PWA (Progressive Web App) (Recomendado)

**Objetivo:** App funciona offline, instalável como app nativo.

**Por quê:** Maior parte das aplicações rodam em **mobile e coletores Zebra**. PWA é essencial.

**Essencial:**
- `manifest.json` com metadados (nome, ícone, cor)
- Service Worker para cache offline
- HTTPS obrigatório em produção
- App icon em múltiplas resoluções

```json
// public/manifest.json
{
  "name": "My App",
  "short_name": "App",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#ffffff",
  "theme_color": "#000000",
  "icons": [
    { "src": "/icon-192.png", "sizes": "192x192" },
    { "src": "/icon-512.png", "sizes": "512x512" }
  ]
}
```

```typescript
// main.tsx
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/sw.js")
}
```

**Benefício para coletores Zebra:** Funciona offline, rápido, instalável, atualiza sem app store.

**Princípio:** Mobile-first não é opcional. É padrão em 2026.

---

## Checklist Frontend MVP

- [ ] React Hook Form para formulários
- [ ] TanStack Query para data fetching
- [ ] Componentes < 300 linhas
- [ ] Separação obrigatória: `_hooks/`, `_utils/`, `_constants/`, `_types/`
- [ ] Zustand para estado global
- [ ] Autenticação com cookie + persistência
- [ ] Responsive (320px, 768px, 1280px+)
- [ ] Error Boundary em páginas + seções críticas
- [ ] TypeScript strict, sem `any`
- [ ] Fallback page para 404
- [ ] Components folder obrigatório
- [ ] Tests: ≥ 80% componentes críticos
- [ ] Linting (Biome) + Formatting
- [ ] tRPC (same repo se SPA)
- [ ] PWA manifest + Service Worker
- [ ] Nginx leve para deploy

---

## Deploy Frontend - Nginx Leve

**Dockerfile:**
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/web ./apps/web
COPY packages ./packages
RUN npm install -g pnpm && pnpm install --frozen-lockfile
RUN cd apps/web && pnpm build

FROM nginx:alpine
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1
```

**Tamanho:** ~50MB (Nginx + app) vs 500MB+ (Node)

---

## Referências

- [React](https://react.dev/)
- [TanStack Query](https://tanstack.com/query/)
- [React Hook Form](https://react-hook-form.com/)
- [Zustand](https://github.com/pmndrs/zustand)
- [TypeScript](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/)
- [PWA Docs](https://web.dev/progressive-web-apps/)
- [Web Vitals](https://web.dev/vitals/)

---

**Última atualização:** 2026-07-15  
**Versão:** 2.0 Refinado
