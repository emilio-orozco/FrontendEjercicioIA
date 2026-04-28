# Frontend Specs — Mini Jira v0.1

**Fecha:** 2026-04-26  
**Basado en:** `specs.md` v0.1 · `backlog.md` · `mermaid_design.md` · `init_db.sql` · `DESIGN.md`  
**Alcance:** SPA standalone (repo separado del backend)  
**Estado:** Pendiente de confirmación antes de escribir código

---

## 1. Stack y Versiones

| Capa | Tecnología | Versión | Notas |
|---|---|---|---|
| Framework UI | **React** | **19.x** | `react` + `react-dom` v19; usa el nuevo compilador de React (`babel-plugin-react-compiler`) |
| Lenguaje | **TypeScript** | 5.x — modo `strict` | Todos los archivos `.tsx` / `.ts` |
| Build tool | **Vite** | latest stable | Plugin oficial `@vitejs/plugin-react` v6 (OXC); el React Compiler se activará cuando la API OXC lo soporte oficialmente |
| Componentes UI | **shadcn/ui** | latest (registry CLI) | Generado sobre Radix UI primitives |
| CSS | **Tailwind CSS** | **v4** (CSS-first) | Sin `tailwind.config.js`; config via `@import "tailwindcss"` |
| Estado de UI | **Zustand** | 5.x | Confirmado en `specs.md §5` |
| Estado servidor | **TanStack Query** | v5 | Fetching, caché e invalidación de todos los recursos API |
| Routing | **React Router** | v6 | Confirmado en `specs.md §5` |
| Cliente HTTP | **Axios** | latest | Instancia singleton con interceptores |
| Formularios | **React Hook Form** | v7 | Manejo de estado de forms |
| Validación | **Zod** | v3 | Schemas compartidos entre formularios e interfaces TS |
| Drag & Drop | **@dnd-kit/core + @dnd-kit/sortable** | latest | Mover tickets entre columnas del Kanban |
| Markdown | **react-markdown + remark-gfm** | latest | Renderizado de `description` en vista de detalle |
| Gráficas | **Recharts** | v2.x | Dashboard de métricas; soporte nativo React 19 |
| Toasts | **Sonner** | latest | Integrado con shadcn/ui |
| OAuth | *(sin librería)* | — | El backend devuelve la URL OAuth; el SPA solo redirige y procesa el callback guardando el JWT |
| Testing (unit) | **Vitest + React Testing Library** | latest | Corrido en GitHub Actions CI |
| Fuente | **Inter** | — | Variable font vía Google Fonts; pesos 300–900 |

---

## 2. Dependencias de Producción

```
react react-dom
react-router-dom
zustand
@tanstack/react-query @tanstack/react-query-devtools
axios
react-hook-form
zod @hookform/resolvers
@dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
react-markdown remark-gfm
recharts
sonner
```

## 2b. Dependencias de Desarrollo

```
vite @vitejs/plugin-react
babel-plugin-react-compiler
typescript @types/react @types/react-dom @types/node
tailwindcss @tailwindcss/vite
shadcn (CLI)
vitest @vitest/ui jsdom
@testing-library/react @testing-library/jest-dom @testing-library/user-event
eslint @typescript-eslint/eslint-plugin @typescript-eslint/parser
prettier eslint-config-prettier
```

---

## 3. Modelo de Datos (interfaces TypeScript)

> Las interfaces mapean directamente el schema PostgreSQL de `init_db.sql`. Los nombres de campo siguen `snake_case` para coincidir 1-a-1 con las respuestas JSON del API.

### 3.1 Enums

```typescript
// src/types/enums.ts

export type UserRole     = 'admin' | 'member';
export type TicketStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TicketPriority = 'low' | 'medium' | 'high';
```

### 3.2 Entidades principales

```typescript
// src/types/api.ts

export interface User {
  id: string;          // UUID
  name: string;
  email: string;
  role: UserRole;
  created_at: string;  // ISO 8601 UTC
  updated_at: string;
}

export interface Ticket {
  id: string;                   // UUID
  title: string;                // máx. 120 caracteres
  description: string | null;   // texto Markdown; null si vacío
  status: TicketStatus;
  priority: TicketPriority;
  is_blocked: boolean;
  version: number;              // Optimistic Locking
  created_by: string;           // UUID → User
  created_by_user: User;        // JOIN eager del API
  assignees: User[];            // muchos a muchos
  labels: string[];             // array de strings libres
  archived_at: string | null;   // null = activo; string = archivado (soft delete)
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: string;           // UUID
  ticket_id: string;
  author_id: string;    // UUID → User
  author: User;         // JOIN eager
  body: string;         // texto plano (sin Markdown en v1)
  archived_at: string | null;
  created_at: string;
}

// --- Métricas ---

export interface TicketsByStatus {
  status: TicketStatus;
  count: number;
}

export interface TicketsByMember {
  user_id: string;
  name: string;
  count: number;
}

export interface TicketsClosedByMonth {
  month: string;   // formato "YYYY-MM"
  count: number;
}

export interface MetricsSummary {
  tickets_by_status: TicketsByStatus[];
  tickets_by_member: TicketsByMember[];
  tickets_closed_by_month: TicketsClosedByMonth[];
}

// --- Filtros del tablero y del dashboard ---

export interface BoardFilters {
  status?: TicketStatus[];
  priority?: TicketPriority;
  assignee_id?: string;
  label?: string;
  created_from?: string;  // YYYY-MM-DD
  created_to?: string;
}

export interface DashboardFilters {
  from?: string;          // YYYY-MM-DD; default: primer día del mes en curso
  to?: string;            // YYYY-MM-DD; default: hoy
  status?: TicketStatus[];
  assignee_id?: string;
}
```

### 3.3 Payloads de escritura

```typescript
export interface CreateTicketPayload {
  title: string;
  description?: string;
  priority: TicketPriority;
  assignee_ids?: string[];
  labels?: string[];
}

export interface UpdateTicketPayload {
  title?: string;
  description?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  is_blocked?: boolean;
  assignee_ids?: string[];
  labels?: string[];
  version: number;   // OBLIGATORIO para Optimistic Locking
}

export interface CreateCommentPayload {
  body: string;
}
```

---

## 4. Arquitectura de Componentes

### 4.1 Páginas (route-level)

| Ruta | Componente | Rol requerido | Descripción |
|---|---|---|---|
| `/login` | `LoginPage` | — | Pantalla de bienvenida con botón "Iniciar sesión con cuenta corporativa" |
| `/auth/callback` | `AuthCallbackPage` | — | Procesa el `code` OAuth, intercambia por JWT via API, redirige a `/board` |
| `/board` | `BoardPage` | member, admin | Tablero Kanban con filtros |
| `/tickets/:id` | `TicketDetailPage` | member, admin | Vista de detalle + comentarios |
| `/dashboard` | `DashboardPage` | member, admin | Métricas y botón de export CSV |
| `*` | `NotFoundPage` | — | Redirige a `/board` si autenticado, `/login` si no |

### 4.2 Árbol de componentes por página

#### BoardPage
```
BoardPage
├── FilterBar                    ← filtros combinables (estado, prioridad, asignado, etiqueta, fecha)
└── KanbanBoard                  ← DndContext (@dnd-kit)
    ├── KanbanColumn [Por hacer]
    │   ├── ColumnHeader         ← nombre + contador de tickets
    │   └── TicketCard[]         ← draggable; muestra título, prioridad, asignados, badge Bloqueado
    │       └── BlockedBadge?    ← badge rojo si is_blocked === true
    ├── KanbanColumn [En progreso]
    ├── KanbanColumn [Review]
    └── KanbanColumn [Listo]
```
- Cada columna implementa **scroll infinito / load more**: carga los primeros N tickets; botón "Cargar más" al fondo si hay más resultados.
- El `DragOverlay` de @dnd-kit renderiza una copia visual del `TicketCard` durante el arrastre.
- Al soltar en otra columna se ejecuta `PATCH /tickets/:id` con el nuevo `status` + `version` actual.

#### TicketDetailPage
```
TicketDetailPage
├── TicketHeader                 ← título, estado (Select), prioridad (Select), botones Archivar/Editar
├── TicketMeta                   ← creador, asignados (avatares), etiquetas, fechas
├── TicketDescription            ← renderizado con react-markdown + remark-gfm (modo lectura)
│   └── [edición inline con ReactHookForm + Zod al pulsar "Editar"]
└── CommentSection
    ├── CommentList
    │   └── CommentItem[]        ← cuerpo, autor, fecha, botón "Borrar" (solo author o admin)
    └── CommentForm              ← textarea (texto plano); soporta @handle para menciones
```

#### DashboardPage
```
DashboardPage
├── MetricsFilters               ← rango de fechas, estado (multi), asignado
├── ExportCSVButton              ← deshabilitado si no hay datos; tooltip cuando disabled
└── MetricsGrid
    ├── ClosedByMonthChart       ← Recharts BarChart (eje X = mes, eje Y = tickets cerrados)
    ├── ByStatusChart            ← Recharts PieChart (snapshot actual por estado)
    └── ByMemberChart            ← Recharts BarChart horizontal (carga activa por miembro)
```

### 4.3 Componentes compartidos

| Componente | Uso |
|---|---|
| `ProtectedRoute` | HOC que verifica JWT en `useAuthStore`; redirige a `/login` si ausente o expirado |
| `TicketFormModal` | Dialog (shadcn/ui) para crear y editar tickets. Controlado por React Hook Form + Zod |
| `UserAvatar` | Avatar con iniciales fallback; tamaño `sm` / `md` |
| `PriorityBadge` | Badge de prioridad con colores del design system |
| `StatusChip` | Chip de estado con colores del design system (ver §7) |
| `AppShell` | Layout raíz: sidebar de navegación + topbar + área de contenido |
| `ConfirmDialog` | Dialog genérico de confirmación para acciones destructivas |

---

## 5. Estructura de Carpetas

```
mini-jira-frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/                  # imágenes estáticas, logos
│   ├── components/
│   │   ├── ui/                  # componentes generados por shadcn CLI (Button, Input, Dialog…)
│   │   └── shared/              # AppShell, UserAvatar, PriorityBadge, StatusChip, ConfirmDialog
│   ├── features/
│   │   ├── auth/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── AuthCallbackPage.tsx
│   │   │   └── useAuthStore.ts  # Zustand: currentUser, accessToken, logout()
│   │   ├── board/
│   │   │   ├── BoardPage.tsx
│   │   │   ├── KanbanBoard.tsx
│   │   │   ├── KanbanColumn.tsx
│   │   │   ├── TicketCard.tsx
│   │   │   ├── FilterBar.tsx
│   │   │   └── useTicketsQuery.ts  # TanStack Query hook con polling 30 s
│   │   ├── tickets/
│   │   │   ├── TicketDetailPage.tsx
│   │   │   ├── TicketFormModal.tsx
│   │   │   ├── TicketHeader.tsx
│   │   │   ├── TicketMeta.tsx
│   │   │   ├── TicketDescription.tsx
│   │   │   └── ticketSchemas.ts    # Zod schemas: createTicketSchema, updateTicketSchema
│   │   ├── comments/
│   │   │   ├── CommentSection.tsx
│   │   │   ├── CommentList.tsx
│   │   │   ├── CommentItem.tsx
│   │   │   └── CommentForm.tsx
│   │   └── dashboard/
│   │       ├── DashboardPage.tsx
│   │       ├── MetricsFilters.tsx
│   │       ├── ExportCSVButton.tsx
│   │       ├── ClosedByMonthChart.tsx
│   │       ├── ByStatusChart.tsx
│   │       └── ByMemberChart.tsx
│   ├── hooks/
│   │   ├── useDebounce.ts
│   │   └── usePermissions.ts    # hooks que derivan permisos del rol del usuario actual
│   ├── lib/
│   │   ├── axios.ts             # instancia Axios con interceptores (JWT, 401, 409)
│   │   └── queryClient.ts       # configuración de TanStack Query QueryClient
│   ├── routes/
│   │   ├── index.tsx            # declaración de todas las rutas con React Router v6
│   │   └── ProtectedRoute.tsx
│   ├── stores/
│   │   └── useUIStore.ts        # Zustand: filtros del tablero, estado de modales, sidebar
│   ├── types/
│   │   ├── api.ts               # interfaces de entidades y payloads (§3)
│   │   └── enums.ts             # UserRole, TicketStatus, TicketPriority (§3.1)
│   ├── utils/
│   │   ├── dates.ts             # formateo de fechas (ISO → legible en español)
│   │   └── permissions.ts       # funciones puras: canEdit(user, ticket), canArchive(user, ticket)
│   ├── App.tsx
│   └── main.tsx
├── .env.example
├── .eslintrc.cjs
├── .prettierrc
├── index.html
├── tsconfig.json                # strict: true
└── vite.config.ts
```

---

## 6. Variables de Entorno

```bash
# .env.example
VITE_API_BASE_URL=http://localhost:3000         # URL base del API (sin trailing slash)
VITE_OAUTH_REDIRECT_URI=http://localhost:5173/auth/callback
```

> El proveedor OAuth y el client_id no viven en el frontend; el flujo de redirección se inicia llamando a `GET /api/auth/login` en el API, que devuelve la URL de autorización. El SPA no tiene `VITE_OAUTH_CLIENT_ID`.

---

## 7. Design System (implementación)

Basado en `DESIGN.md` ("Lucid Efficiency") y la paleta de `code.html`.

### 7.1 Paleta de colores (CSS custom properties en `src/index.css`)

| Token | Hex | Uso |
|---|---|---|
| `--color-primary` | `#005bbf` | Botones primarios, links activos |
| `--color-primary-dim` | `#0050a8` | Gradiente de botón primario (extremo) |
| `--color-surface` | `#f9f9fb` | Fondo general (canvas) |
| `--color-surface-container-low` | `#f2f4f6` | Sidebar, paneles secundarios |
| `--color-surface-container-lowest` | `#ffffff` | Cards activos, editor |
| `--color-surface-container` | `#ebeef2` | Contenedores intermedios |
| `--color-surface-container-high` | `#e4e9ee` | Items de lista en hover |
| `--color-surface-container-highest` | `#dde3e9` | Elemento más elevado |
| `--color-on-surface` | `#2d3338` | Texto principal |
| `--color-on-surface-variant` | `#596065` | Texto secundario / metadata |
| `--color-error-container` | `#fe8983` | Background badge Bloqueado |
| `--color-on-error-container` | `#752121` | Texto badge Bloqueado |
| `--color-tertiary-container` | `#69f6b8` | Background chip "Listo" |
| `--color-on-tertiary-fixed` | `#00452d` | Texto chip "Listo" |
| `--color-primary-container` | `#d7e2ff` | Background chip "En progreso" |
| `--color-on-primary-fixed` | `#003d84` | Texto chip "En progreso" |

### 7.2 Status chips

| Estado | Background | Texto | Etiqueta visible |
|---|---|---|---|
| `todo` | `surface-container-high` | `on-surface-variant` | Por hacer |
| `in_progress` | `primary-container` | `on-primary-fixed` | En progreso |
| `review` | `secondary-container` | `on-secondary-container` | Review |
| `done` | `tertiary-container` | `on-tertiary-fixed` | Listo |
| `is_blocked` | `error-container` | `on-error-container` | Bloqueado |

### 7.3 Tipografía

- Familia: **Inter** para todos los roles (headline, body, label).
- `label-sm`: `0.6875rem`, `all-caps`, `letter-spacing: +0.05em` → para metadata como ID del ticket.
- `body-md`: `0.875rem`, `line-height: 1.6` → texto de cuerpo.
- Títulos de proyecto: `2.75rem`, `letter-spacing: -0.02em`.

### 7.4 Reglas estructurales

| Regla | Valor |
|---|---|
| Bordes entre items de lista | **Prohibidos.** Separación mediante gap (`1.5rem`) o cambio de `surface-container` tier |
| Sombra flotante ("Air Shadow") | `0px 12px 32px rgba(12, 14, 16, 0.04)` |
| Glassmorphism (dropdowns, command palette) | `opacity: 80%` + `backdrop-filter: blur(24px)` |
| Gradiente botón primario | `linear-gradient(145deg, #005bbf, #0050a8)` |
| Border radius | DEFAULT `0.125rem` · `lg` `0.25rem` · `xl` `0.5rem` · `full` `0.75rem` |
| Negro puro | **Prohibido.** Usar `--color-inverse-surface` `#0c0e10` |
| Modo oscuro | **Out of scope en v1** |

---

## 8. Reglas de Negocio (frontend)

### 8.1 Control de permisos (visibilidad de acciones)

Las siguientes reglas se implementan con funciones puras en `src/utils/permissions.ts` y se consumen via `usePermissions` hook. El API también las aplica; el frontend las usa únicamente para ocultar/deshabilitar controles.

| Acción | Condición para mostrar el control |
|---|---|
| Botón "Editar" en ticket | `user.role === 'admin'` OR `ticket.created_by === user.id` |
| Botón "Eliminar" (archivar) en ticket | `user.role === 'admin'` OR `ticket.created_by === user.id` |
| Cambiar estado de un ticket | `user.role === 'admin'` OR `ticket.created_by === user.id` |
| Botón "Borrar" en comentario | `user.role === 'admin'` OR `comment.author_id === user.id` |
| Ver tickets archivados | `user.role === 'admin'` únicamente (toggle en FilterBar) |
| Acceder a `/dashboard` | Todos los roles autenticados |

> El botón en UI dice **"Eliminar"**. La acción subyacente es `PATCH /tickets/:id { archived_at }`. No hay borrado permanente.

### 8.2 Flujo de estados en el tablero

El Kanban muestra exactamente **4 columnas**: Por hacer · En progreso · Review · Listo.  
`Bloqueado` es un **flag lateral** (`is_blocked`): no ocupa columna. Se muestra como badge rojo en la card.

Transiciones permitidas vía drag & drop o selector en la vista de detalle:

```
todo  →  in_progress  →  review  →  done
                 ↑↓
           (cualquier estado activo puede ser bloqueado/desbloqueado)
```

No hay restricción de transición inversa en v1 (se puede volver de `done` a `todo`).

### 8.3 Optimistic Locking (error 409)

1. Al abrir un ticket para editar, el frontend guarda el `version` actual en el estado del formulario.
2. Al guardar (`PATCH /tickets/:id`), se envía `version` en el body.
3. Si el API responde **`409 Conflict`**:
   - Se muestra un toast (Sonner): _"Alguien modificó este ticket mientras lo editabas. Recarga para ver los cambios."_
   - Los cambios locales del formulario **se conservan** (no se descartan).
   - El usuario puede elegir recargar o continuar editando.
4. Al recargar con TanStack Query `invalidateQueries`, se obtiene el nuevo `version` del servidor.

### 8.4 Exportación CSV

1. Si el conjunto filtrado en el dashboard está vacío → el botón `ExportCSVButton` está `disabled` con `title="No hay datos para el rango seleccionado"`.
2. Si el conjunto tiene datos → clic dispara descarga directa (`window.location.assign` o `<a href download>`) hacia `GET /api/metrics/export?...`; sin modal de confirmación.
3. Nombre del archivo: `minijira-metrics-YYYY-MM.csv` donde `YYYY-MM` es el mes inicial del filtro `from`.
4. Si el API responde `400` → toast de error: _"Rango de fechas inválido."_
5. Si el API responde `401` → redirigir a `/login`.

### 8.5 Polling del tablero

- TanStack Query query key: `['tickets', filters]`.
- `refetchInterval`: **30 000 ms** (30 s) mientras la ventana tiene el foco (`refetchIntervalInBackground: false`).
- No hay WebSockets ni SSE en v1.

### 8.6 Scroll infinito en columnas

- Cada columna del Kanban usa `useInfiniteQuery` de TanStack Query.
- Parámetros: `page_size = 20`, cursor-based via `after` (ticket `id` del último item).
- Se muestra un botón "Cargar más" al final de la columna cuando `hasNextPage === true`.
- El indicador de carga es un `Skeleton` (shadcn/ui) con la forma de `TicketCard`.

### 8.7 Comentarios y menciones @handle

- Los comentarios son texto plano (sin Markdown en v1).
- Al enviar un comentario, el cliente parsea `@handle` con una regex (`/@(\w+)/g`) para extraer los handles mencionados y los envía en el payload al API.
- No hay autocomplete de menciones en v1.
- Un comentario archivado desaparece visualmente de `CommentList`; no se muestra como eliminado.

### 8.8 Autenticación y sesión

- Al cargarse la app, `useAuthStore` lee el `accessToken` de `localStorage`.
- El interceptor de Axios adjunta `Authorization: Bearer <token>` en todas las peticiones.
- Si el API responde `401`:
  - El interceptor intenta el refresh token via `POST /api/auth/refresh`.
  - Si el refresh falla → se limpia `useAuthStore` y se redirige a `/login`.
- El logout llama a `POST /api/auth/logout` (para añadir el JWT a la blacklist Redis) y limpia el store.

### 8.9 Idioma

Todos los strings de la UI están en **español**. No hay librería i18n en v1; los literales se hardcodean en los componentes.

---

## 9. Configuración de herramientas de calidad

### TypeScript (`tsconfig.json`)
```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  }
}
```

### ESLint (`.eslintrc.cjs`)
- Extends: `@typescript-eslint/recommended`, `plugin:react/recommended`, `plugin:react-hooks/recommended`, `prettier`
- Reglas adicionales: `@typescript-eslint/no-explicit-any: error`, `react/prop-types: off`

### Prettier (`.prettierrc`)
```json
{ "semi": true, "singleQuote": true, "printWidth": 100, "trailingComma": "all" }
```

### GitHub Actions CI
- Pipeline en `.github/workflows/ci.yml`
- Jobs: `lint` (ESLint + tsc --noEmit) y `test` (Vitest en modo `run`)
- Se ejecuta en cada PR a `main`

---

## 10. Rutas de API consumidas

> Todas las rutas llevan el prefijo `/api`. El cliente Axios usa `VITE_API_BASE_URL` como base.

| Método | Ruta | Uso en frontend |
|---|---|---|
| `GET` | `/auth/login` | Obtener URL de autorización OAuth (inicia flujo) |
| `POST` | `/auth/callback` | Intercambiar `code` por JWT |
| `POST` | `/auth/refresh` | Renovar `accessToken` |
| `POST` | `/auth/logout` | Invalidar JWT en Redis |
| `GET` | `/tickets` | Listar tickets con filtros + paginación cursor |
| `POST` | `/tickets` | Crear ticket |
| `GET` | `/tickets/:id` | Obtener detalle de ticket |
| `PATCH` | `/tickets/:id` | Actualizar campos + control de versión |
| `GET` | `/tickets/:id/comments` | Listar comentarios |
| `POST` | `/tickets/:id/comments` | Crear comentario |
| `DELETE` | `/tickets/:id/comments/:cid` | Archivar comentario (soft delete) |
| `GET` | `/users` | Listar usuarios (para selector de asignados) |
| `GET` | `/metrics` | Obtener datos del dashboard |
| `GET` | `/metrics/export` | Descargar CSV (stream) |

---

*Fin del documento. Confirma este spec para proceder a la implementación.*
