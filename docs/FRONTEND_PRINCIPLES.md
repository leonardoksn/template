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
- Lazy validation apenas quando necessário

```typescript
// ✅ Correto
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"

export function LoginForm() {
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(loginSchema),
  })
  return <form onSubmit={handleSubmit(onSubmit)}>...</form>
}

// ❌ Errado
export function LoginForm() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  // ... manejo manual de estado
}
```

**Princípio:** Hook Form gerencia re-renders, validação, erro. Você só maneja lógica.

---

### 2. Evitar useEffect para Data Fetching (Obrigatório)

**Objetivo:** Queries centralizadas, cache automático, sincronização.

- Use **TanStack Query (tRPC client)** para fetch de dados
- useEffect é apenas para side effects não-data (event listeners, cleanup)
- TanStack Query fornece: cache, refetch, loading/error states, background sync

```typescript
// ✅ Correto - TanStack Query
import { trpc } from "@/utils/trpc"

export function UserList() {
  const { data: users, isLoading, error } = trpc.users.list.useQuery()
  return isLoading ? <Spinner /> : <ul>...</ul>
}

// ❌ Errado - useEffect
export function UserList() {
  const [users, setUsers] = useState([])
  useEffect(() => {
    fetchUsers().then(setUsers) // manual cache, refetch logic
  }, [])
  return <ul>...</ul>
}
```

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

**Regras:**
- Componente (`LoginForm.tsx`): apenas JSX + props
- Lógica complexa: `_hooks/`
- Funções puras: `_utils/`
- Dados estáticos: `_constants/`
- Tipos locais: `_types/`
- Se reutilizável em múltiplos componentes → move para `src/lib/` ou `src/hooks/`

**Princípio:** Componente é UI. Lógica é reutilizável. Separa desde início.

---

### 4. Componentes Pequenos e Específicos (Obrigatório)

**Objetivo:** Reusabilidade, testabilidade, readabilidade.

- Componentes < 300 linhas (idealmente < 100)
- Uma responsabilidade por componente (SRP)
- Props explícitas (não spread objects vazios)
- Nenhuma lógica complexa dentro de JSX

```typescript
// ✅ Correto - Componentes pequenos
export function LoginForm() {
  const { form, onSubmit } = useLoginForm()
  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <EmailInput {...form.register("email")} />
      <PasswordInput {...form.register("password")} />
      <SubmitButton loading={form.formState.isSubmitting} />
    </form>
  )
}

export function EmailInput(props) {
  return <input type="email" {...props} />
}
```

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

```typescript
// ✅ Zustand - Autenticação
import { create } from "zustand"

export const useAuthStore = create((set) => ({
  user: null,
  login: (email, password) => set({ user: loggedInUser }),
  logout: () => set({ user: null }),
}))
```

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

```typescript
// ✅ useAuthStore com persistência
import { create } from "zustand"

export const useAuthStore = create((set) => ({
  user: null,
  setUser: (user) => set({ user }),
  login: async (email, password) => {
    const res = await api.login(email, password)
    // Servidor seta httpOnly cookie automaticamente
    set({ user: res.user })
  },
  hydrate: async () => {
    // Ao iniciar app, valida sessão com server
    const res = await api.getMe()
    if (res.user) set({ user: res.user })
    return res.user
  },
}))

// App.tsx
function App() {
  const [isHydrating, setIsHydrating] = useState(true)
  const { user, hydrate } = useAuthStore()

  useEffect(() => {
    hydrate().finally(() => setIsHydrating(false))
  }, [])

  if (isHydrating) return <Spinner />
  if (!user) return <LoginPage />
  return <DashboardPage />
}
```

**Princípio:** Cookie httpOnly é seguro. Validação no server é source of truth.

---

### 8. Responsive Design (Obrigatório)

**Objetivo:** UX em mobile, tablet, desktop.

- Mobile-first: estilo para mobile, depois `@media` para screens maiores
- Tailwind ou CSS Modules com media queries
- Teste em 320px, 768px, 1280px+ (mobile, tablet, desktop)
- Nenhum scroll horizontal (exceto tabelas em mobile)

```typescript
// ✅ Tailwind - Mobile first
export function Card({ title, children }) {
  return (
    <div className="w-full p-4 md:p-6 lg:w-1/2 lg:p-8">
      <h2 className="text-lg md:text-xl lg:text-2xl">{title}</h2>
      {children}
    </div>
  )
}
```

**Princípio:** Responsive não é "desktop que diminui". É "mobile que expande".

---

## Princípios Adicionais Recomendados

### 9. Acessibilidade (A11y) - WCAG 2.1 (Importante)

**Objetivo:** App usável por todos.

**Essencial:**
- Semantic HTML (`<button>` not `<div onclick>`, `<label htmlFor>`)
- ARIA labels para elementos sem texto
- Keyboard navigation (Tab, Enter, Escape)
- Color contrast ≥ 4.5:1
- Alt text em imagens

```typescript
// ✅ Acessível
export function LoginForm() {
  return (
    <form>
      <label htmlFor="email">Email</label>
      <input id="email" type="email" required aria-required="true" />
      <button type="submit" aria-label="Sign in to your account">
        Sign In
      </button>
    </form>
  )
}
```

**Teste:** DevTools → Lighthouse → Accessibility ≥ 90

---

### 10. Performance & Code Splitting (Importante)

**Objetivo:** App rápido, bundle pequeno.

**Técnicas:**
- `React.lazy()` + `Suspense` para lazy loading de rotas
- Dynamic imports para chunks grandes
- `useMemo()` / `useCallback()` apenas se mede performance
- Vite tree-shaking remove dead code

```typescript
// ✅ Lazy loading de rotas
const Dashboard = React.lazy(() => import("./pages/Dashboard"))
const Settings = React.lazy(() => import("./pages/Settings"))

export function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Suspense>
  )
}
```

**Métrica:** Bundle < 200KB (gzip). Lighthouse Performance ≥ 80.

---

### 11. Error Handling & Validation (Importante)

**Objetivo:** Erros claros, prevenção de bugs.

**Validação:**
- Zod + React Hook Form integrados
- Validação client (UX) + server (segurança)
- Mensagens claras em português

**Error Boundaries:**
- Fallback UI em vez de blank page

```typescript
// ✅ Error Boundary
class ErrorBoundary extends React.Component {
  state = { hasError: false }

  static getDerivedStateFromError(error) {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return <div>Algo deu errado. Recarregue a página.</div>
    }
    return this.props.children
  }
}
```

---

### 12. Type Safety - TypeScript Strict (Importante)

**Objetivo:** Bugs em compile-time, não runtime.

- `strict: true` obrigatório
- Nenhum `any`
- Tipos para props: `interface ComponentProps { ... }`
- Tipos para estado: `useState<User | null>(null)`

```typescript
// ✅ Type-safe
interface LoginFormProps {
  onSubmit: (email: string, password: string) => Promise<void>
}

export function LoginForm({ onSubmit }: LoginFormProps) {
  const { register, handleSubmit } = useForm<LoginFormData>()
  return <form onSubmit={handleSubmit(onSubmit)} />
}
```

---

### 13. SEO (Importante se público)

**Objetivo:** App descobrível em buscadores.

**Essencial:**
- Meta tags: `<title>`, `<description>`, Open Graph
- Semantic HTML (`<h1>`, `<article>`, `<nav>`)
- Structured data (JSON-LD)
- Sitemap + robots.txt

```typescript
// ✅ SEO
import { Helmet } from "react-helmet"

export function ProductPage({ product }) {
  return (
    <>
      <Helmet>
        <title>{product.name} | MyStore</title>
        <meta name="description" content={product.description} />
        <meta property="og:title" content={product.name} />
      </Helmet>
      <h1>{product.name}</h1>
    </>
  )
}
```

---

### 14. Loading States & Skeleton Screens (Recomendado)

**Objetivo:** UX melhor durante requisições.

- Skeleton screen no lugar de spinner
- Loading state em botão durante submit
- Placeholder em dados que carregam

```typescript
// ✅ Skeleton durante load
function UserCard() {
  const { data: user, isLoading } = trpc.users.getMe.useQuery()

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="h-6 bg-gray-300 rounded w-3/4" />
      </div>
    )
  }

  return <div>{user.name}</div>
}
```

---

### 15. Temas & Dark Mode (Recomendado)

**Objetivo:** Preferência do usuário, menos fadiga visual.

- Detecta `prefers-color-scheme`
- Armazena em Zustand
- CSS variables ou Tailwind `dark:`

```typescript
// ✅ Zustand theme store
export const useThemeStore = create((set) => ({
  theme: localStorage.getItem("theme") || "light",
  toggle: () =>
    set((state) => {
      const newTheme = state.theme === "light" ? "dark" : "light"
      localStorage.setItem("theme", newTheme)
      return { theme: newTheme }
    }),
}))
```

---

### 16. Internacionalização (i18n) (Recomendado se global)

**Objetivo:** App em múltiplos idiomas.

- Use `i18next` ou `next-intl`
- Strings em JSON, não hardcoded
- Detecção automática de idioma

```typescript
// ✅ i18next
import { useTranslation } from "react-i18next"

export function Header() {
  const { t } = useTranslation()
  return <h1>{t("welcome")}</h1>
}
```

---

### 17. Linting & Formatting (Obrigatório)

**Objetivo:** Código consistente.

- **Biome** para formatação
- **ESLint** + `typescript-eslint` para linting
- Pre-commit hook valida antes de commit
- CI/CD bloqueia se lint falha

---

### 18. Testes Frontend (Importante)

**Objetivo:** Confiança, refatoração segura.

**Tipos:**
- **Unit:** Funções puras, hooks → Vitest
- **Integration:** Componentes + interação → Vitest + Testing Library
- **E2E:** Fluxos completos → Playwright

```typescript
// ✅ Unit - Hook
import { renderHook } from "@testing-library/react"
import { useLoginForm } from "./useLoginForm"

test("email validation", () => {
  const { result } = renderHook(() => useLoginForm())
  expect(result.current.form.formState).toBeDefined()
})

// ✅ Integration - Componente
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { LoginForm } from "./LoginForm"

test("submit with valid email", async () => {
  const onSubmit = vi.fn()
  render(<LoginForm onSubmit={onSubmit} />)
  
  await userEvent.type(screen.getByLabelText(/email/i), "test@example.com")
  await userEvent.click(screen.getByRole("button"))
  
  expect(onSubmit).toHaveBeenCalled()
})
```

**Coverage:** ≥ 80% para componentes críticos.

---

### 19. API Integration com tRPC (Obrigatório)

**Objetivo:** Chamadas type-safe.

```typescript
// ✅ Chamada type-safe
import { trpc } from "@/utils/trpc"

function UserList() {
  const { data: users } = trpc.users.list.useQuery()
  const createUser = trpc.users.create.useMutation()

  return (
    <button onClick={() => createUser.mutate({ name: "John", email: "john@example.com" })}>
      Add User
    </button>
  )
}
```

**Princípio:** tRPC = TypeScript end-to-end. Refatore no backend, frontend avisa.

---

### 20. Monorepo Structure (Recomendado)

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

## Mais 10 Princípios Adicionais

### 21. Composição de Componentes (Recomendado)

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

// ❌ Prop drilling
<Card title="Users" body={<UserList />} footer={<Footer />} />
```

---

### 22. Debounce & Rate Limiting (Importante)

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

### 23. Lazy Loading de Imagens (Performance)

```typescript
// ✅ Native lazy loading
<img src="..." loading="lazy" alt="Product" />

// ✅ Ou com library
import { LazyImage } from "@/components/LazyImage"
```

---

### 24. Context para Props (Recomendado)

Use Context apenas para props, não estado:

```typescript
// ✅ Context para props
const ThemeContext = React.createContext()

function ThemeProvider({ children, theme }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
}

function useTheme() {
  return React.useContext(ThemeContext)
}
```

---

### 25. Controlled vs Uncontrolled Inputs (TypeScript)

```typescript
// ✅ Controlled (com React Hook Form)
const { register } = useForm()
<input {...register("email")} />

// ✅ Uncontrolled (simples, sem validação)
const inputRef = useRef()
<input ref={inputRef} />
```

---

### 26. Storybook para Documentação (Recomendado)

Documente componentes com Storybook:

```typescript
// Button.stories.tsx
export default {
  title: "UI/Button",
  component: Button,
}

export const Primary = {
  args: { variant: "primary", children: "Click me" },
}
```

---

### 27. Environment Variables no Frontend (Segurança)

```typescript
// ✅ Apenas dados públicos
const API_URL = import.meta.env.VITE_API_URL

// ❌ Nunca secrets em frontend
// API_KEY = "super-secret-key"  // ERRADO - visível no JS
```

---

### 28. Cancel Requests em Cleanup (Importante)

```typescript
// ✅ Cancelar requisições pendentes
export function UserList() {
  const { data: users } = trpc.users.list.useQuery()

  // TanStack Query automaticamente cancela em unmount
  // Não precisa fazer nada
}
```

---

### 29. Optimistic Updates (UX)

```typescript
// ✅ Atualizar UI antes de servidor responder
const createUser = trpc.users.create.useMutation({
  onMutate: async (newUser) => {
    // Atualiza UI imediatamente
    queryClient.setQueryData(["users"], (old) => [...old, newUser])
  },
  onError: (err, newUser, context) => {
    // Reverte se erro
    queryClient.setQueryData(["users"], context.previousUsers)
  },
})
```

---

### 30. Suspense para Async (Futuro React)

```typescript
// ✅ Suspense Boundaries
<Suspense fallback={<Spinner />}>
  <UserProfile />
</Suspense>
```

---

## Checklist Frontend MVP

- [ ] React Hook Form para formulários
- [ ] TanStack Query para data fetching
- [ ] Componentes < 300 linhas
- [ ] Separação: `_hooks/`, `_utils/`, `_constants/`, `_types/`
- [ ] Zustand para estado global
- [ ] Autenticação com cookie + persistência
- [ ] Responsive (320px, 768px, 1280px+)
- [ ] ARIA labels, semantic HTML
- [ ] Error Boundary implementado
- [ ] TypeScript strict, sem `any`
- [ ] Meta tags (title, description, og:*)
- [ ] Loading states & skeleton screens
- [ ] Dark mode (prefers-color-scheme)
- [ ] Tests: ≥ 80% componentes críticos
- [ ] Linting (Biome) + Formatting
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

FROM nginx:alpine  # ~45MB, ultra leve
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/health || exit 1
```

**nginx.conf:**
```nginx
events { worker_connections 1024; }

http {
  types { text/html html; application/javascript js; text/css css; image/png png; }
  gzip on;
  gzip_types application/javascript text/css;

  server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    # SPA: redireciona 404 para index.html
    error_page 404 /index.html;
    location / {
      try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
      expires 1y;
      add_header Cache-Control "public, immutable";
    }

    # Sem cache para HTML
    location ~* \.html$ {
      expires -1;
      add_header Cache-Control "must-revalidate";
    }

    # Health check
    location /health {
      access_log off;
      return 200 "OK";
    }
  }
}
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
- [WCAG 2.1](https://www.w3.org/WAI/WCAG21/quickref/)
- [Web Vitals](https://web.dev/vitals/)

---

**Última atualização:** 2026-07-15  
**Versão:** 1.0 MVP
