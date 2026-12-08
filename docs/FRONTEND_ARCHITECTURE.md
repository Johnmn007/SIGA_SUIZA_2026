# FRONTEND_ARCHITECTURE — Componentes, Rutas, Estado y Estructura React

> **Versión:** 2.0.0 (Rama `front`)  
> **Stack Base Actual Verificado:** `React 19.3.1`, `Vite 8.3.4`, `Tailwind CSS 4.3.3` (`@tailwindcss/postcss`), `lucide-react 1.60.0`, `Vitest 5.0.5`, `@testing-library/react 16.3.3` ([package.json](../siga_frontend/package.json)).  
> **Evoluciones Propuestas:** `react-router` v7 (enrutamiento real + `lazy`), `@tanstack/react-query` v5 (caché y estado servidor), `ThemeContext` (Claro/Oscuro) y arquitectura modular *Feature-Based*.

---

## 1. Diagnóstico del Frontend Actual

A partir de la auditoría de `siga_frontend/src`:
1. **Navegación sin URLs reales ([App.jsx](../siga_frontend/src/App.jsx#L22-L86)):** El enrutamiento usa `useState(currentView)`, lo que impide usar `F5` sin perder la pantalla, compartir enlaces profundos (`/estudiantes/123`) o usar el botón Atrás del navegador. Excepción única: [main.jsx](../siga_frontend/src/main.jsx#L7-L16) intercepta `?recibo=` o `?estado-cuenta=` para `PublicVerification.jsx`.
2. **Fetch sin caché compartida:** Cada vista dispara `useEffect` + `fetch`/`apiClient` al montar, repitiendo llamadas idénticas (`/programas`, `/periodos`, `/estudiantes/`) cada vez que el usuario cambia de pestaña.
3. **Componentes monolíticos:** Seis archivos concentran entre `904` y `1,925` líneas mezclando estado, llamadas HTTP, lógica de formularios y tablas (`AcademicDashboard.jsx` 1925 líneas, `StudentMaster.jsx` 1774, `StudentReportCard.jsx` 1682, `FinancesDashboard.jsx` 1251, `EvaluationDashboard.jsx` 957, `CoordinatorAcademic.jsx` 904).
4. **Bundle monolítico:** El build actual de Vite emite un chunk principal superior a `1.3 MB` (`> 500 kB` warning) por no aplicar `React.lazy` por ruta.
5. **Derivación de WebSocket ([client.jsx](../siga_frontend/src/core/api/client.jsx#L1-L2)):** Si `VITE_WS_URL` falta en Vercel, `WS_BASE` apunta a `window.location.host` (Vercel) en vez de derivar `wss://` desde `VITE_API_URL` (Railway).

---

## 2. Arquitectura Objetivo *Feature-Based* (`src/`)

La refactorización en la rama `front` reorganiza el código por **dominios funcionales** manteniendo compatibilidad gradual con los módulos y pruebas existentes:

```text
siga_frontend/src/
├── app/                              # Bootstrap, Providers, Router y Shells
│   ├── main.jsx
│   ├── App.jsx
│   ├── router.jsx                    # createBrowserRouter (rutas reales + React.lazy)
│   ├── providers/
│   │   ├── AppProviders.jsx          # QueryClientProvider + Auth + Theme + Toast + Confirm
│   │   ├── QueryClient.js            # Configuración TanStack Query
│   │   └── ThemeProvider.jsx         # Light / Dark / System + <html class="dark">
│   └── layouts/
│       ├── AppShell.jsx              # Orquestador DesktopWorkspace vs MobileStudentShell
│       ├── DesktopWorkspace.jsx      # Sidebar colapsable + Topbar + Breadcrumbs + Ctrl+K
│       ├── MobileStudentShell.jsx    # Header compacto + Bottom Tab Bar (estudiante)
│       └── CommandPalette.jsx        # Paleta rápida Ctrl+K / ⌘K
│
├── shared/                           # Primitivos transversales agnósticos al negocio
│   ├── api/
│   │   ├── client.js                 # httpClient unificado (JWT, 401, Blob, errores tipados)
│   │   ├── wsClient.js               # WS con derivación automática desde VITE_API_URL
│   │   ├── documentos.js             # Subida base64 + descarga Blob segura
│   │   └── queryKeys.js              # Fábrica tipada de queryKeys
│   ├── auth/
│   │   ├── AuthContext.jsx
│   │   ├── AuthProvider.jsx
│   │   ├── useAuth.js
│   │   ├── ProtectedRoute.jsx        # Guard por sesión, roles e is_superuser
│   │   └── ChangePasswordModal.jsx
│   ├── ui/                           # Componentes del DESIGN_SYSTEM.md
│   │   ├── DataTable.jsx
│   │   ├── SideDrawer.jsx
│   │   ├── ModuleHero.jsx
│   │   ├── SectionTabs.jsx           # Siempre flex-wrap (cero scroll horizontal)
│   │   ├── VisualFlowCanvas.jsx
│   │   ├── KpiCard.jsx
│   │   ├── StatusPill.jsx
│   │   ├── SkeletonLoader.jsx
│   │   ├── EmptyState.jsx
│   │   ├── PrintDocument.jsx
│   │   ├── ToastContext.jsx          # Preserva testids y parches anti-alert/confirm nativos
│   │   └── ConfirmModal.jsx
│   └── lib/
│       ├── studentSearch.js          # normalizar, filtrarEstudiantes, programaInicial
│       └── periodUtils.js
│
├── features/                         # Módulos de dominio aislados
│   ├── auth/                         # LoginForm split-screen
│   ├── home/                         # Home 360° por rol (DashboardBento + widgets)
│   ├── academic/                     # Programas, Malla interactiva, PeriodManager, Planes MINEDU
│   ├── students/                     # StudentMaster, Wizard 5 pasos, StudentDetail Drawer, Ubigeo
│   ├── enrollment/                   # Mapa vivo, Pendientes, EnrollmentProcess 4 pasos, Admisión/QR
│   ├── coordination/                 # Carga Lectiva, ScheduleBuilder, Revisión, Tutorías, Actas
│   ├── evaluation/                   # Grilla Docente, Dictado por voz (vozWorker), Supervisión
│   ├── student-portal/               # Vista 360° Mobile-First para `estudiante` + Boletín A4
│   ├── tramites/                     # Solicitudes, Convalidaciones, Becas
│   ├── finances/                     # Caja, PaymentModal, Libro Diario XLSX, Arqueo, TUPA, Verificación QR
│   ├── admin/                        # Sistema/Módulos, Usuarios RBAC, Personal, Admisión, Auditoría
│   └── ai-assistant/                 # SIGAAIAssistant contextual
│
└── styles/
    ├── tokens.css                    # Variables :root (Light) y :root.dark (Dark)
    ├── index.css                     # @import "tailwindcss", @theme, Kené, @media print
    └── flow.css                      # Estilos de nodos/conectores de VisualFlowCanvas
```

---

## 3. Enrutamiento Real y Code Splitting (`router.jsx`)

Se adopta **React Router v7** con carga diferida por dominio (`React.lazy` + `Suspense` con `SkeletonLoader`):

```mermaid
flowchart LR
    URL["URL del Navegador"] --> Pub{"¿Ruta pública QR?"}
    Pub -- "/verificar/*" --> PubView["PublicVerification (Lazy)"]
    Pub -- "/login" --> Login["LoginForm"]
    Pub -- "Protegida" --> AuthGuard{"ProtectedRoute (JWT + Role)"}
    AuthGuard -- "Sin sesión" --> Login
    AuthGuard -- "Sin permiso" --> Forbidden["Vista Acceso Restringido + Volver"]
    AuthGuard -- "Autorizado" --> Shell["AppShell (Desktop o Mobile Student)"]
    Shell --> LazyFeature["Feature Page (Lazy Chunk)"]
```

### Mapa de Rutas Canónicas
| Ruta | Componente / Feature | Roles Permitidos | Chunk Lazy |
| :--- | :--- | :--- | :--- |
| `/login` | `LoginPage` | Público | `auth` |
| `/verificar/recibo`, `/verificar/boleta`, `/verificar/estado-cuenta` | `PublicVerification` | Público (sin token) | `public-qr` |
| `/inicio` | `HomePage` (redirige `estudiante` → `/mi-portal`) | Todos autenticados | `home` |
| `/academico/*` | `AcademicPage`, `CurriculumMeshPage` | `superadmin`, `admin`, `secretaria_academica`, `director` | `academic` |
| `/estudiantes/:id?` | `StudentsPage` + `StudentDetailDrawer` | `superadmin`, `admin`, `secretaria_academica`, `secretaria_programa`, `admin_admision` | `students` |
| `/matricula/*` | `EnrollmentLayout` (`flujo`, `pendientes`, `asistente`, `admision`, `casuisticas`, `resultados`) | `superadmin`, `admin`, `secretaria_programa` | `enrollment` |
| `/coordinacion/*` | `CoordinationPage` (`carga`, `horarios`, `revision`, `tutorias`, `actas`) | `superadmin`, `admin`, `coordinador_programa` | `coordination` |
| `/docente/*` | `DocenteEvaluationPage`, `DocentePlanningPage` | `superadmin`, `admin`, `docente` | `evaluation` |
| `/supervision-actas` | `CoordinatorSupervisionPage` | `superadmin`, `admin`, `coordinador_programa`, `director` | `supervision` |
| `/tramites/*` | `TramitesPage` | `superadmin`, `admin`, `secretaria_academica`, `secretaria_programa`, `director` | `tramites` |
| `/finanzas/*` | `FinancesPage` (`caja`, `libro-diario`, `arqueo`, `tarifario`) | `superadmin`, `admin`, `caja_tesoreria` | `finances` |
| `/mi-portal/*` | `StudentPortalLayout` (`resumen`, `boletin`, `pagos`, `ficha`) | `estudiante`, `superadmin`, `admin` | `student-portal` |
| `/admin/*` | `AdminPage` (`sistema`, `usuarios`, `personal`, `admision`, `auditoria`) | `superadmin`, `admin` | `admin` |

> **Compatibilidad con QR antiguos:** Mantener en [main.jsx](../siga_frontend/src/main.jsx) / [index.html](../siga_frontend/index.html) la compatibilidad con `/?recibo=...`, `/?estado-cuenta=...` y `/?boleta=...` redirigiendo limpiamente a las rutas correspondientes.

---

## 4. Estrategia de Estado y Sincronización de Datos

### 4.1 Separación Estricta de Estado
| Tipo de Estado | Herramienta | Ejemplos en SIGA |
| :--- | :--- | :--- |
| **Estado del Servidor (Cacheable)** | **TanStack Query v5** | Catálogo de programas, periodos, padrón de estudiantes, carga lectiva, actas, pagos TUPA, logs de auditoría. |
| **Identidad y Sesión** | `AuthContext` | `user` (`/auth/me`), `roles`, `permissions`, `programa_id`, token JWT en `localStorage('token')` / `apiClient.token`. |
| **Preferencias UI Globales** | `ThemeContext` + `localStorage` | `theme` (`light` \| `dark`), estado colapsado del sidebar (`sidebar_collapsed`). |
| **Estado Efímero Local** | `useState` / `URLSearchParams` | Búsquedas, filtros de periodo/carrera/estado, pestaña activa, celda enfocada en grilla de notas, pasos de wizard. |
| **Feedback Global** | `ToastContext` + `ConfirmModal` | Alertas no bloqueantes y confirmaciones destructivas (prohibido `alert`/`confirm`/`prompt` nativos). |

### 4.2 Convención de `queryKeys` e Invalidaciones
- `['programas']` → invalidado al crear/editar/eliminar carrera o vincular plan.
- `['periodos']` → invalidado al crear/editar/eliminar/cambiar estado en `PeriodManager`.
- `['estudiantes', { programaId, periodoId }]` → invalidado al registrar alumno, importar admisión, actualizar pago o consolidar matrícula.
- `['actas', { periodoId, programaId }]` y `['notas', { unidadId, periodoId }]` → invalidados al guardar notas batch, cambiar fechas límite, cerrar o reabrir acta.
- `['tesoreria', 'pagos', { fecha }]` y `['tesoreria', 'estado-cuenta', estudianteId]` → invalidados al registrar un cobro en Caja.

---

## 5. Capa de Comunicación HTTP y WebSocket (`shared/api/`)

### 5.1 Cliente HTTP Estandarizado
Evolución de [client.jsx](../siga_frontend/src/core/api/client.jsx):
- **Base URL:** `API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')`.
- **WebSocket Base Automático:**
  ```js
  const inferWsFromApi = (apiUrl) => {
    if (!apiUrl || !/^https?:\/\//i.test(apiUrl)) return '';
    return apiUrl.replace(/^http:/i, 'ws:').replace(/^https:/i, 'wss:');
  };
  export const WS_BASE =
    (import.meta.env.VITE_WS_URL || '').replace(/\/+$/, '') ||
    inferWsFromApi(API_BASE) ||
    `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}`;
  ```
  Esto resuelve definitivamente el indicador rojo *"Sin conexión"* en Vercel cuando solo se define `VITE_API_URL`.
- **Métodos dedicados:** `requestJson()`, `requestBlob()` (para PDFs/Word/Excel/imágenes con `Bearer` token), `uploadFormData()` (para Excel de planes/admisión).
- **Normalización de errores:** Traduce consistentemente respuestas FastAPI (`400`, `403`, `404`, `409`, `422` con arreglo `detail: [{loc, msg}]`) a un `ApiError` legible sin `[object Object]`.
- **Regla anti-puenteo:** Ningún componente llama directo a puertos internos (`:8001`–`:8009`); toda petición pasa por `/api/{modulo}/...` del Core Gateway.

### 5.2 Regla de Oro de `wsClient`
Si la conexión WebSocket falla tras los reintentos máximos (ej. modo offline o bloqueo de red corporativa), el badge del encabezado muestra **"Modo estándar"** o **"Tiempo real pausado"** con opción de reconexión manual en 1 clic, sin alarmar al usuario haciéndole creer que toda la aplicación está caída.

---

## 6. Rendimiento, Dictado por Voz y Testing

1. **Code Splitting en `vite.config.js`:**
   - Separar *vendor chunks* (`react-vendor`, `tanstack-query`, `lucide`, `qr-scanner` con `html5-qrcode`/`jsqr`, y `vozWorker` con `@huggingface/transformers` cargado solo cuando el usuario pulsa el micrófono).
   - Objetivo: chunk inicial `< 250 kB` gzip.
2. **Estrategia de Pruebas (`Vitest` + `@testing-library/react`):**
   - Mantener e incrementar la cobertura existente en `src/test/`:
     - Pruebas unitarias de `shared/ui` (incluyendo **Modo Claro y Modo Oscuro**, accesibilidad de `ConfirmModal` y `Toast`).
     - Pruebas de integración por feature (mockeando `apiClient` y `QueryClient`): *Control de Actas*, *Evaluación Docente*, *PeriodManager*, *Enrolamiento/Restricciones por periodo*, *Tab wrapping* (sin regresiones de scroll horizontal) y *Portal Estudiantil en viewport móvil (`375px`)*.
     - Guard estático obligatorio ([native_dialogs_eradication.test.jsx](../siga_frontend/src/test/native_dialogs_eradication.test.jsx)) extendido a todos los archivos nuevos.
