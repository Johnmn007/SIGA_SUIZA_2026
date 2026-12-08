# INFORMATION_ARCHITECTURE — Navegación, Módulos y Jerarquía

> **Versión:** 2.0.0 (Rama `front`)  
> **Decisión Arquitectónica del Equipo:** Navegación Híbrida Adaptativa por Dispositivo y Rol (**Desktop Workspace Shell** + **Mobile Student Shell** + **Command Palette `Ctrl+K`**).

---

## 1. Diagnóstico de la Arquitectura Actual y Principios de Rediseño

En la implementación actual ([App.jsx](../siga_frontend/src/App.jsx), [DashboardLayout.jsx](../siga_frontend/src/layouts/DashboardLayout.jsx)):
- Toda la navegación depende de `useState(currentView)` sin URLs reales (`F5` pierde la vista actual y no funciona el botón Atrás).
- El sidebar muestra una lista plana de hasta 11 ítems sin agrupación semántica ni opción de colapso para ganar ancho horizontal en tablas de notas/horarios.
- Módulos complejos como **Matrícula** (9 pestañas planas en horizontal), **Coordinación de Programa** (5 pestañas) y **Administración** (7 pestañas) mezclan tareas de configuración con operación diaria en el mismo nivel.
- Los usuarios no administradores no aterrizan en un **Home 360° accionable**; saltan directo a una pantalla operativa sin resumen previo de alertas o pendientes.

### Principios de Organización Académica
1. **Agrupación por Dominios del Ciclo Académico:** Planificación Curricular → Admisión e Ingreso → Matrícula → Ejecución Docente → Evaluación y Actas → Finanzas → Gobierno TI.
2. **Progresión de lo Macro a lo Accionable:** Cada rol entra a un **Home 360°** (resumen vivo + accesos rápidos + pendientes urgentes) o salta por URL directa a cualquier submódulo.
3. **Máximo 2 Niveles de Profundidad en Navegación Persistente:** Evitar menús de 3 subniveles ocultos; dentro de módulos con múltiples flujos se usa **navegación secundaria limpia** (rail lateral contextual en desktop o flujo visual conectado en Matrícula).
4. **Cero Desbordamiento Horizontal en Navegación:** Toda barra de pestañas o sub-menú debe acomodarse responsivamente o convertirse en selector compacto/bottom-sheet en móvil.

---

## 2. Mapa Global de Rutas y Jerarquía del Sistema

```mermaid
flowchart TD
    Root["/ (Auth Gate)"] --> Public["Rutas Públicas QR"]
    Root --> Login["/login"]
    Root --> Shell["App Shell Autenticado"]

    Public --> PubRecibo["/verificar/recibo"]
    Public --> PubBoleta["/verificar/boleta"]
    Public --> PubEstado["/verificar/estado-cuenta"]

    Shell --> Home["/inicio (Home 360° por Rol)"]

    Shell --> Acad["/academico (Gestión Central)"]
    Acad --> AcadProg["/academico/programas"]
    Acad --> AcadMalla["/academico/programas/:id/malla"]
    Acad --> AcadCal["/academico/calendario"]

    Shell --> Est["/estudiantes (Padrón)"]
    Est --> EstFicha["/estudiantes/:id (Drawer/Vista 360°)"]

    Shell --> Mat["/matricula (Flujo Visual 360°)"]
    Mat --> MatMapa["/matricula/flujo"]
    Mat --> MatLista["/matricula/pendientes"]
    Mat --> MatAsist["/matricula/asistente/:estudianteId?"]
    Mat --> MatAdm["/matricula/admision"]
    Mat --> MatCas["/matricula/casuisticas"]
    Mat --> MatRes["/matricula/resultados"]

    Shell --> Coord["/coordinacion (Programa)"]
    Coord --> CoordCarga["/coordinacion/carga-lectiva"]
    Coord --> CoordHor["/coordinacion/horarios"]
    Coord --> CoordRev["/coordinacion/revision"]
    Coord --> CoordTut["/coordinacion/tutorias"]
    Coord --> CoordActas["/coordinacion/actas"]

    Shell --> Doc["/docente (Panel Docente)"]
    Doc --> DocNotas["/docente/calificaciones"]
    Doc --> DocPlan["/docente/documentos"]

    Shell --> Sup["/supervision-actas"]
    Shell --> Tram["/tramites"]
    Tram --> TramSol["/tramites/solicitudes"]
    Tram --> TramConv["/tramites/convalidaciones"]
    Tram --> TramBec["/tramites/becas"]

    Shell --> Fin["/finanzas"]
    Fin --> FinCaja["/finanzas/caja"]
    Fin --> FinHist["/finanzas/libro-diario"]
    Fin --> FinArq["/finanzas/arqueo"]
    Fin --> FinTupa["/finanzas/tarifario"]

    Shell --> PortalEst["/mi-portal (Estudiante 360° Móvil)"]
    PortalEst --> EstHome["/mi-portal/resumen"]
    PortalEst --> EstBol["/mi-portal/boletin"]
    PortalEst --> EstPagos["/mi-portal/pagos"]
    PortalEst --> EstPerf["/mi-portal/ficha"]

    Shell --> Admin["/admin (Administración TI)"]
    Admin --> AdminSys["/admin/sistema"]
    Admin --> AdminUsers["/admin/usuarios"]
    Admin --> AdminStaff["/admin/personal"]
    Admin --> AdminAdm["/admin/admision"]
    Admin --> AdminAudit["/admin/auditoria"]
```

---

## 3. Arquitectura del Shell Dual (Desktop Workspace vs Mobile Student Shell)

### 3.1 Shell de Escritorio (`>= 1024px` — Gestión Administrativa y Docente)
- **Sidebar Colapsable (256px expandido / 72px rail de íconos):** Agrupado en 4 categorías colapsables para que la vista nunca abrume:
  1. **Inicio:** `Inicio 360°` (`/inicio`)
  2. **Gestión Académica:** `Carreras y Calendario`, `Estudiantes`, `Matrícula`, `Coordinación de Programa`, `Trámites y Becas`
  3. **Docencia y Evaluación:** `Panel Docente`, `Supervisión de Actas`
  4. **Finanzas y Gobierno:** `Finanzas y Caja`, `Administración TI`
- **Topbar Funcional (56px):**
  - *Izquierda:* Botón colapsar sidebar + **Breadcrumb contextual** (ej. `Coordinación › Control de Actas › 2026-I`).
  - *Centro:* Trigger de **Command Palette (`Ctrl + K` / `⌘K`)** para buscar estudiante por DNI/nombre, cambiar de carrera o saltar a cualquier módulo sin usar el ratón.
  - *Derecha:* Indicador de estado en tiempo real (`WebSocket` conectado/reconectando, con degradación discreta si no aplica), Selector **Periodo Activo / Carrera** (según rol), Toggle **Claro / Oscuro**, Asistente Institucional IA contextual y Menú de Perfil (`Cambiar Contraseña`, `Cerrar Sesión`).

### 3.2 Shell Móvil (`< 1024px`)
- **Para el rol `estudiante` (Mobile-First Real):**
  - Sin sidebar pesado. Encabezado compacto con saludo, código de estudiante (`2026-xxxxxxxx`) y selector Claro/Oscuro.
  - **Barra Inferior Fija (*Bottom Navigation*, 4 destinos):**
    1. `Resumen` (`/mi-portal/resumen`): situación académica actual, avance de créditos hacia la meta (`>= 70%`) y alertas de matrícula/pagos.
    2. `Boletín` (`/mi-portal/boletin`): notas por periodo y unidades didácticas con desglose táctil.
    3. `Pagos` (`/mi-portal/pagos`): estado de cuenta, boletas y QR mostrables al instante.
    4. `Mi Ficha` (`/mi-portal/ficha`): datos personales, carrera y cambio de contraseña.
- **Para personal/docente en Tablet o Móvil:**
  - Drawer lateral deslizable + barra superior limpia; las acciones de tabla pasan a tarjetas resumidas o vista apilada sin scroll horizontal roto.

---

## 4. Matriz de Visibilidad por Rol (Alineada al Backend Real)

| Ruta / Módulo | `superadmin` / `admin` | `director` | `secretaria_academica` | `secretaria_programa` | `coordinador_programa` | `docente` | `caja_tesoreria` | `admin_admision` | `estudiante` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `/inicio` (**Home 360°**) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ *(redirige a `/mi-portal`)* |
| `/academico/*` (Carreras/Planes/Periodos) | ✓ | ✓ | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `/estudiantes/*` (Padrón y Fichas) | ✓ | ✗ | ✗ *(ver nota)* | ✓ *(su carrera)* | ✗ | ✗ | ✗ | ✓ | ✗ |
| `/matricula/*` (Flujo y Matrícula) | ✓ | ✗ | ✗ | ✓ *(su carrera)* | ✗ | ✗ | ✗ | ✗ | ✗ |
| `/coordinacion/*` (Carga/Horarios/Actas) | ✓ | ✗ | ✗ | ✗ | ✓ *(su carrera)* | ✗ | ✗ | ✗ | ✗ |
| `/docente/*` (Notas y Planificación) | ✓ | ✗ | ✗ | ✗ | ✗ | ✓ *(su carga)* | ✗ | ✗ | ✗ |
| `/supervision-actas` | ✓ | ✓ | ✗ | ✗ | ✓ *(su carrera)* | ✗ | ✗ | ✗ | ✗ |
| `/tramites/*` (Solicitudes/Conval./Becas) | ✓ | ✓ | ✓ | ✓ *(su carrera)* | ✗ | ✗ | ✗ | ✗ | ✗ |
| `/finanzas/*` (Caja/Libro/Arqueo/TUPA) | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ | ✗ | ✗ |
| `/mi-portal/*` (Boletín/Pagos/Ficha) | ✓ *(selector)* | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✓ *(propio)* |
| `/admin/*` (Core/Usuarios/RRHH/Audit) | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

> **Nota técnica verificada:** En el código actual de [DashboardLayout.jsx](../siga_frontend/src/layouts/DashboardLayout.jsx#L287) y [App.jsx](../siga_frontend/src/App.jsx#L43), `secretaria_academica` aterrizaba en `'students'` aunque no estaba incluida en el `NavItem` de `'students'` del sidebar (sí tiene `mod-gestion-academica:read/write` en [permission_seeder.py](../siga_backend/app/core/identity/seeds/permission_seeder.py#L45-L46) y en `ROLES_TODAS_CARRERAS` en [seguridad.py](../siga_backend/modules/mod-gestion-academica/seguridad.py#L73)). En la nueva IA se unifica su acceso coherente al padrón de estudiantes y reportes globales.

---

## 5. Reorganización Interna de Módulos con Alta Densidad

### 5.1 Proceso de Matrícula (`/matricula`) — De "9 pestañas sueltas" a "Flujo Visual Interactivo + Estaciones"
En vez de mostrar 9 pestañas sueltas sin jerarquía, el módulo adopta un **Switcher Dual**:
- **Vista Mapa de Proceso (`/matricula/flujo`):** Diagrama interactivo de 8 estaciones (Admisión → Tipos → Boleta QR → Determinación → Casuísticas → Restricciones → Consolidación → Historial). Cada nodo muestra conteos reales del periodo activo y abre el panel o drawer correspondiente al hacer clic.
- **Vista Operativa por Estaciones (Sub-navegación agrupada en 4 bloques lógicos):**
  1. **Ingresantes y Padrón:** *Pendientes por Matricular* (`/matricula/pendientes` con filtro Cachimbos/Históricos + botón *Matricular* → Asistente 4 pasos) y *Admisión Ciclo I* (`/matricula/admision`).
  2. **Evaluación Académica Previa:** *Tipos de Alumnos*, *Determinación de Ciclo/UD*, *Restricciones* y *Casuísticas Especiales*.
  3. **Validación y Cierre:** *Validación Boleta QR* y *Consolidación / Resultado Final*.
  4. **Mapa Interactivo:** *Diagrama Vivo del Proceso*.

### 5.2 Coordinación de Programa (`/coordinacion`)
Barra contextual limpia de 5 estaciones alineadas al ciclo semestral (sin scroll horizontal):
`1. Carga Lectiva` → `2. Horarios (Matriz + Drag&Drop)` → `3. Revisión Documental (Sílabos/Planes)` → `4. Tutorías` → `5. Control de Actas`.

### 5.3 Administración (`/admin`)
Sub-navegación limpia en 5 áreas operativas (fusionando `Resumen` + `Módulos` + `Configuración` en **Centro de Sistema**):
1. `Centro de Sistema y Módulos` (salud Gateway, 7 microservicios, entorno)
2. `Usuarios y Roles RBAC`
3. `Plana Docente y Personal`
4. `Carga Masiva de Admisión`
5. `Auditoría y Trazabilidad`

---

## 6. Home 360° Personalizado por Rol (`/inicio`)

Al iniciar sesión, en vez de mostrar métricas técnicas a perfiles no-TI, cada rol ve un **Bento Dashboard accionable**:
- **Admin / Superadmin:** Salud de los 7 microservicios, último evento de auditoría, accesos directos a Usuarios, Admisión y Periodos.
- **Coordinador de Programa:** Carrera asignada + progreso de Carga Lectiva asignada vs malla, Sílabos/Planes pendientes de aprobar, Actas abiertas vs cerradas con días restantes.
- **Docente:** Unidades asignadas en el periodo activo, semáforo de fechas límite de notas, estado de su Sílabo/Plan de Trabajo y acceso directo *"Registrar Notas"*.
- **Secretaría de Programa / Académica:** Periodo vigente (inicio de año vs continuador), resumen de estudiantes pendientes de matrícula, trámites recientes sin resolver.
- **Caja / Tesorería:** Recaudación del día, últimos comprobantes emitidos, acceso inmediato *"Cobrar por DNI"* y *"Cierre/Arqueo"*.
- **Estudiante:** Redirección limpia a `/mi-portal/resumen` con su ciclo actual, avance de créditos (`X / Y` créditos y barra hacia el `70%` MINEDU), último promedio y acceso de 1 toque a su **Boletín** y **Estado de Cuenta QR**.
