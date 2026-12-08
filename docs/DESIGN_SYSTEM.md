# DESIGN_SYSTEM — Tokens, Tipografías, Colores y Componentes

> **Versión:** 2.0.0 (Rama `front`)  
> **Motor:** Tailwind CSS v4 (`@import "tailwindcss";` + `@theme`) + CSS Custom Properties (`Light` / `Dark`)  
> **Iconografía:** `lucide-react` (trazo `1.75px`, tamaños `14/16/18/20/24px`)

---

## 1. Estrategia de Tokens Semánticos (Modo Claro + Modo Oscuro)

En la versión actual ([index.css](../siga_frontend/src/index.css#L5-L31)), los tokens son estáticos en `@theme` solo para fondo claro. En la versión 2.0, **Tailwind v4 apunta a CSS Custom Properties semánticas** definidas en `:root` (Modo Claro) y sobreescritas en `:root.dark` / `[data-theme="dark"]` (Modo Oscuro), respetando preferencia del sistema (`prefers-color-scheme`) con persistencia en `localStorage('siga_theme')`.

### 1.1 Paleta Base y Tokens Semánticos

```css
/* Cargar tipografías reales: Plus Jakarta Sans (Display), Inter (UI), JetBrains Mono (Datos) */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

:root {
  color-scheme: light;

  /* Superficies y lienzo */
  --bg-canvas: #F6F8FC;
  --bg-surface: #FFFFFF;
  --bg-surface-subtle: #F1F5F9;
  --bg-surface-elevated: rgba(255, 255, 255, 0.86);
  --bg-sidebar: #FFFFFF;

  /* Tintas y texto */
  --text-primary: #0B1324;
  --text-secondary: #475569;
  --text-muted: #64748B;
  --text-on-brand: #FFFFFF;

  /* Bordes */
  --border-subtle: #E2E8F0;
  --border-strong: #CBD5E1;

  /* Marca IESTP Suiza */
  --brand-primary: #0044B2;
  --brand-primary-hover: #003388;
  --brand-deep: #002D7A;
  --brand-soft: #E5EEFE;
  --brand-accent: #0284C7;      /* Cian Ucayali para conectores y focos activos */
  --brand-accent-soft: #E0F2FE;

  /* Semántica Académica / Operativa */
  --status-success: #059669;
  --status-success-bg: #ECFDF5;
  --status-success-border: #A7F3D0;

  --status-warning: #D97706;
  --status-warning-bg: #FFFBEB;
  --status-warning-border: #FDE68A;

  --status-danger: #DC2626;
  --status-danger-bg: #FEF2F2;
  --status-danger-border: #FECACA;

  --status-info: #6D28D9;
  --status-info-bg: #F5F3FF;
  --status-info-border: #DDD6FE;

  /* Patrón Kené & Sombras */
  --kene-stroke: #0044B2;
  --kene-opacity: 0.035;
  --shadow-sm: 0 1px 2px rgba(11, 19, 36, 0.05);
  --shadow-md: 0 8px 24px rgba(0, 45, 122, 0.08);
  --shadow-lg: 0 20px 44px rgba(0, 31, 88, 0.14);
  --focus-ring: 0 0 0 3px rgba(0, 68, 178, 0.22);
}

:root.dark {
  color-scheme: dark;

  /* Superficies y lienzo */
  --bg-canvas: #090E1A;
  --bg-surface: #0F172A;
  --bg-surface-subtle: #162033;
  --bg-surface-elevated: rgba(15, 23, 42, 0.84);
  --bg-sidebar: #0C1322;

  /* Tintas y texto */
  --text-primary: #F1F5F9;
  --text-secondary: #94A3B8;
  --text-muted: #64748B;
  --text-on-brand: #FFFFFF;

  /* Bordes */
  --border-subtle: rgba(148, 163, 184, 0.16);
  --border-strong: rgba(148, 163, 184, 0.28);

  /* Marca IESTP Suiza adaptada a noche */
  --brand-primary: #4F8BFF;
  --brand-primary-hover: #6BA0FF;
  --brand-deep: #0F2757;
  --brand-soft: rgba(79, 139, 255, 0.14);
  --brand-accent: #38BDF8;
  --brand-accent-soft: rgba(56, 189, 248, 0.14);

  /* Semántica Nocturna */
  --status-success: #34D399;
  --status-success-bg: rgba(16, 185, 129, 0.14);
  --status-success-border: rgba(52, 211, 153, 0.30);

  --status-warning: #FBBF24;
  --status-warning-bg: rgba(245, 158, 11, 0.14);
  --status-warning-border: rgba(251, 191, 36, 0.30);

  --status-danger: #F87171;
  --status-danger-bg: rgba(239, 68, 68, 0.15);
  --status-danger-border: rgba(248, 113, 113, 0.32);

  --status-info: #A78BFA;
  --status-info-bg: rgba(139, 92, 246, 0.16);
  --status-info-border: rgba(167, 139, 250, 0.32);

  /* Patrón Kené & Sombras */
  --kene-stroke: #60A5FA;
  --kene-opacity: 0.05;
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.35);
  --shadow-md: 0 10px 28px rgba(0, 0, 0, 0.45);
  --shadow-lg: 0 24px 52px rgba(0, 0, 0, 0.65);
  --focus-ring: 0 0 0 3px rgba(79, 139, 255, 0.32);
}
```

### 1.2 Mapeo en `@theme` (Tailwind CSS v4)

```css
@theme {
  --font-display: 'Plus Jakarta Sans', system-ui, sans-serif;
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;

  --color-canvas: var(--bg-canvas);
  --color-surface: var(--bg-surface);
  --color-surface-subtle: var(--bg-surface-subtle);
  --color-ink: var(--text-primary);
  --color-ink-secondary: var(--text-secondary);
  --color-ink-muted: var(--text-muted);
  --color-line: var(--border-subtle);
  --color-primary: var(--brand-primary);
  --color-primary-hover: var(--brand-primary-hover);
  --color-primary-soft: var(--brand-soft);
  --color-accent: var(--brand-accent);
}
```

---

## 2. Escala Tipográfica y Reglas de Legibilidad

| Token / Rol | Familia | Tamaño (Desktop / Móvil) | Peso | Tracking / Line-height | Uso |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`text-hero`** | `Plus Jakarta Sans` | `28px–32px` / `22px` | `800` | `-0.025em` / `1.15` | Hero banners de módulo, saludo en Home 360°. |
| **`text-h2`** | `Plus Jakarta Sans` | `20px–22px` / `18px` | `700` | `-0.02em` / `1.25` | Encabezados de sección, títulos de Drawer/Modal. |
| **`text-h3`** | `Plus Jakarta Sans` | `16px` | `700` | `-0.01em` / `1.35` | Títulos de tarjetas Bento, nodos de flujo visual. |
| **`text-body`** | `Inter` | `14px` | `400–500` | `0` / `1.5` | Contenido general, descripciones, celdas de tabla. |
| **`text-caption`** | `Inter` | `12px` | `500–600` | `0.01em` / `1.4` | Metadatos, subtítulos de tarjeta, pistas de validación. |
| **`text-overline`** | `Inter` | `10px–11px` | `700` | `0.08em` / `1.2` | Etiquetas uppercase de columnas, grupos de sidebar. |
| **`text-data`** | `JetBrains Mono` | `12px–14px` | `600` | `tabular-nums` | DNI, códigos (`2026-I`, `2026-0001`), notas (`13/20`), montos (`S/ 250.00`), recibos. |

---

## 3. Escala Espacial, Radios y Elevación

- **Escala base (`4px` grid):** `4, 8, 12, 16, 20, 24, 32, 40, 48px`.
- **Radios consistentes:**
  - `rounded-lg` (`8px`): inputs, badges internos, botones compactos, celdas seleccionadas.
  - `rounded-xl` (`12px`): botones principales, pestañas, alertas, ítems de menú.
  - `rounded-2xl` (`16px`): tarjetas Bento, tablas contenedoras, modales medianos.
  - `rounded-3xl` (`24px`): hero headers institucionales, card de login.
- **Z-index jerárquico estricto:**
  - `z-10`: cabeceros fijos de tabla (`thead sticky`).
  - `z-20`: sidebar y topbar del shell.
  - `z-30`: barra inferior móvil (*Bottom Tab Bar*).
  - `z-40`: *Side Drawers*, *Command Palette (`Ctrl+K`)* y modales estándar (vía `Portal`).
  - `z-50`: *ConfirmModal* destructivo y *Toasts* de notificación.

---

## 4. Catálogo Oficial de Componentes UI (`src/shared/ui/`)

Todo módulo nuevo o refactorizado debe consumir exclusivamente estos bloques estándar (eliminando estilos sueltos y botones ad-hoc):

### 4.1 Primitivos de Layout y Navegación
1. **`AppShell`**: Orquestador dual que alterna `DesktopWorkspace` (sidebar colapsable + topbar + breadcrumb + `Ctrl+K`) y `MobileStudentShell` (header compacto + bottom tab bar en `< 1024px` para estudiantes).
2. **`ModuleHero`**: Cabecero compacto institucional con fondo profundo (`--brand-deep`), patrón **Kené** SVG sutil (`var(--kene-opacity)`), título, descripción breve y slot derecho para *primary CTA* (sin ocupar más de `110px–130px` de altura en desktop).
3. **`SectionTabs`**: Barra de pestañas/estaciones **siempre con `flex-wrap`** (prohibido `overflow-x: auto` ocultando pestañas), con soporte para contador numérico (`Pendientes (45)`), versión `underline` (submódulos) y `pill` (filtros).
4. **`CommandPalette` (`Ctrl+K`)**: Buscador global instantáneo accesible desde cualquier pantalla para saltar entre vistas del rol, buscar estudiantes en caché o ejecutar acciones rápidas (*"Cambiar tema claro/oscuro"*, *"Ir a Control de Actas"*).

### 4.2 Componentes de Datos y Flujos Visuales
5. **`DataTable`**: Tabla unificada con:
   - Encabezado fijo (`sticky top-0`), densidad conmutable (`compact` `36px` / `comfortable` `48px` por fila), ordenamiento por columna, búsqueda instantánea y paginación integrada.
   - Modo móvil automático: bajo `768px` permite colapsar columnas secundarias o renderizar vista de tarjetas (*CardList*) para lectura sin scroll horizontal.
6. **`VisualFlowCanvas`**: Lienzo interactivo SVG + nodos HTML accesibles usado en **Malla Curricular (`CurriculumMesh`)** y **Mapa de Matrícula (`EnrollmentFlowDiagram`)**:
   - Nodos clicables con estado (`completed`, `active`, `pending`, `blocked`), conexiones bezier animadas y panel inspector al seleccionar un nodo.
   - Zoom/fit-to-screen en desktop y acordeón secuencial interactivo en smartphone.
7. **`KpiCard`**: Tarjeta Bento de métrica accionable (título `overline`, cifra en `Plus Jakarta Sans` + `tabular-nums`, delta/subtexto y opcional acción al clic).
8. **`StatusPill`**: Etiqueta semántica accesible (siempre ícono/punto + texto corto, nunca solo color) para estados académicos (`Aprobado >= 13`, `Desaprobado`, `Cachimbo`, `Histórico`, `Acta Cerrada`, `Matricula Abierta`, `Pagado`, `Pendiente`).

### 4.3 Sobreposición, Formularios y Feedback
9. **`SideDrawer`**: Panel deslizante lateral derecho (`480px` / `640px` / `800px` en desktop, *fullscreen sheet* en móvil) para ver expedientes (`StudentDetail`), editar periodos (`PeriodManager`) o inspeccionar boletas sin destruir el scroll de la tabla.
10. **`Modal` + `ConfirmModal` + `ToastProvider`**: Portales accesibles con *focus trap*, cierre con `Esc`, botón destructivo protegido y reemplazo total de diálogos nativos (`alert/confirm/prompt` prohibidos, validado por [native_dialogs_eradication.test.jsx](../siga_frontend/src/test/native_dialogs_eradication.test.jsx)).
11. **`SkeletonLoader` y `EmptyState`**:
    - *Skeletons* con geometría coincidente al componente real (tablas, tarjetas KPI, tarjetas móviles) con animación `shimmer` suave.
    - *Empty States* con ilustración SVG geométrica Kené, mensaje claro del motivo (ej. *"No hay alumnos habilitados en 2026-II porque no existen cachimbos"*) y botón de acción directa cuando corresponda.
12. **`PrintDocument`**: Wrapper `@media print` que fuerza variables de Modo Claro (`#FFFFFF` / `#000000`) exclusivamente al imprimir actas oficiales, boletas QR o recibos A4 (`.boletin-print`).

---

## 5. Reglas de Accesibilidad (WCAG 2.1 AA)

- Contraste mínimo `4.5:1` en texto normal y `3:1` en textos grandes/íconos tanto en **Modo Claro** como en **Modo Oscuro**.
- Todos los controles interactivos usan `cursor-pointer`, foco visible (`box-shadow: var(--focus-ring)`) y `aria-label` cuando solo muestran ícono.
- En pantallas móviles (`estudiante`), altura táctil mínima de `44px × 44px` en botones, pestañas inferiores y tarjetas expandibles.
- Regla institucional visual: notas `< 13` en carmesí con etiqueta o icono de alerta; notas `>= 13` en esmeralda, siempre con respaldo textual (`Aprobado` / `Desaprobado`) para usuarios daltónicos.
