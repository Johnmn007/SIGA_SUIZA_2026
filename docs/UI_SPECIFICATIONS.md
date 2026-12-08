# UI_SPECIFICATIONS — Especificaciones Detalladas por Pantalla

> **Versión:** 2.0.0 (Rama `front`)  
> **Cobertura:** Todas las pantallas autenticadas, portales móviles y vistas públicas QR de SIGA.

---

## 1. Pantallas Transversales y Acceso

### 1.1 Login Institucional (`/login` — [LoginForm.jsx](../siga_frontend/src/core/auth/LoginForm.jsx))
- **Layout (Desktop `>= 1024px`):** *Split-screen* asimétrico `55% / 45%`:
  - *Izquierda (Identidad):* Fondo azul abisal (`--brand-deep`) con patrón geométrico **Kené** animado sutilmente, escudo/marca **IESTP Suiza**, lema institucional y 3 píldoras de capacidad (*Gestión Curricular MINEDU*, *Matrícula y Tesorería QR*, *Portal Estudiantil 360°*).
  - *Derecha (Formulario):* Superficie limpia (`--bg-surface`), selector discreto Claro/Oscuro en esquina superior derecha, campos `Correo institucional` y `Contraseña` (con toggle ver/ocultar clave), botón primario con estado de carga y mensaje de error inline claro ante `401`.
  - **Seguridad UX:** Eliminar valores pre-rellenados por defecto en producción (`admin@siga.edu` / `admin123` solo en modo desarrollo local opcional o placeholders limpios).
- **Layout (Móvil `< 640px`):** Colapsa el panel izquierdo en una cabecera compacta de `120px` con el logo y deja el formulario centrado al alcance del pulgar.

### 1.2 Home 360° por Rol (`/inicio` — evolución de [Dashboard.jsx](../siga_frontend/src/modules/dashboard/Dashboard.jsx))
Cada perfil ve un **Bento Grid** de 12 columnas adaptado a sus responsabilidades reales:
- **`superadmin` / `admin`:** Fila superior de 4 KPIs (`Módulos Saludables X/7`, `Estado Gateway/WS`, `Periodo Vigente`, `Eventos Outbox/Auditoría recientes`) + grilla de estado de los 7 microservicios + accesos rápidos (*Usuarios*, *Admisión*, *Carreras*, *Auditoría*).
- **`coordinador_programa`:** Cabecera con su carrera fija + 3 KPIs accionables (`Unidades con Docente Asignado`, `Sílabos/Planes por Revisar`, `Actas Abiertas vs Cerradas`) + acceso directo a *Control de Actas* y *Carga Lectiva*.
- **`docente`:** 3 KPIs (`Cursos Asignados`, `Próximo Cierre de Notas` con semáforo de días restantes en Lima UTC-5, `Documentos Presentados/Aprobados`) + lista de sus secciones listas para 1 clic hacia *Registrar Notas*.
- **`secretaria_programa` / `secretaria_academica`:** Periodo activo (indicando si habilita *Cachimbos* `*-I` o solo *Históricos* `*-II`/`*-III`), alumnos pendientes por matricular en su carrera, trámites abiertos.
- **`caja_tesoreria`:** Total recaudado hoy (`S/`), cantidad de recibos emitidos hoy, acceso directo *Cobrar por DNI* y *Arqueo de Turno*.

---

## 2. Gestión Académica Central (`/academico/*`)

### 2.1 Catálogo de Carreras y Parametrización ([AcademicDashboard.jsx](../siga_frontend/src/modules/academic/AcademicDashboard.jsx))
- **Desktop Layout:** Hero compacto + barra de 3 métricas (`Carreras Activas`, `Planes Importados`, `Periodo Vigente`) + estructura 2 columnas (`280px` rail lateral de **Periodos Lectivos** + área principal de **Programas de Estudio**).
- **Rail de Periodos Lectivos:** Lista cronológica con badge de estado, botón de edición directa por periodo (`Edit3`) y botón `"Gestionar Calendario"` → abre `SideDrawer` ancho (`PeriodManager`).
- **Tarjetas / Lista de Carreras:** Alternador Grid/Tabla (`catalog-scrollbar`), búsqueda por nombre/código/resolución, filtros por estado/modalidad, menú de acciones: *Ver Malla Interactiva*, *Editar*, *Parametrizar* (turnos, coordinador, tope alumnos, periodo base), *Eliminar* (bloqueado con explicación si tiene alumnos).
- **Modal/Drawer Importar Plan MINEDU:** Dropzone `.xlsx`/`.xls`, vista previa estructurada de módulos y unidades antes de confirmar importación (`POST /api/mod-planes-estudio/planes/importar-minedu`).

### 2.2 Editor de Periodos Lectivos (`SideDrawer` — [PeriodManager.jsx](../siga_frontend/src/modules/academic/PeriodManager.jsx))
- **Diseño 2 paneles:** Izquierda formulario activo (creación o edición resaltada con `ring` de foco y auto-scroll); derecha lista histórica con badges de estado y acciones rápidas (`Editar periodo`, `Eliminar periodo`, cambio rápido de estado).
- **Campos editables completos:** `Código/Nombre` (normalizado a mayúsculas, validando unicidad), `Fecha Inicio`, `Fecha Fin`, `Cierre Matrícula Regular`, `Cierre Matrícula Extemporánea` y `Estado` (`planificacion`, `matricula_abierta`, `en_curso`, `historico`).

### 2.3 Malla Curricular Interactiva ([CurriculumMesh.jsx](../siga_frontend/src/modules/academic/CurriculumMesh.jsx))
- **Flujo Visual Interactivo:** Columnas por ciclo (`Ciclo I` → `Ciclo VI`) conectadas con líneas SVG sutiles.
  - Al pasar cursor o seleccionar una unidad didáctica: resalta su módulo formativo, horas teóricas/prácticas, créditos y prerrequisitos.
  - Barra superior con totales de créditos y horas del plan + botones contextuales `+ Agregar Módulo` y `+ Agregar Unidad` en `SideDrawer`.

---

## 3. Padrón y Ficha 360° de Estudiantes (`/estudiantes/*`)

### 3.1 Padrón de Estudiantes ([StudentMaster.jsx](../siga_frontend/src/modules/students/StudentMaster.jsx))
- **Toolbar unificada:** Búsqueda instantánea sin tildes (`filtrarEstudiantes`), filtro de Carrera (bloqueado a su carrera para `secretaria_programa`), selector de tamaño de página (`15/25/50/100`), botón `+ Nuevo Estudiante` y (solo `admin`/`superadmin`) `Sincronizar desde Admisión` con barra de progreso y resumen de altas/omitidos.
- **Tabla `DataTable`:** Avatar/foto protegida con carga diferida (`ProtectedImage`), código (`JetBrains Mono`), apellidos y nombres, DNI, carrera (`StatusPill`), estado de pago (`Pagado`/`Pendiente`) y acción `Ver Ficha` / `Editar`.

### 3.2 Ficha 360° (`SideDrawer` — [StudentDetail.jsx](../siga_frontend/src/modules/students/StudentDetail.jsx))
- Drawer amplio (`680px`) con cabecera fija (foto, código, DNI, carrera, botón Editar) y 5 pestañas envueltas:
  1. `Expediente` (identidad, contacto con Ubigeo, socioeconómico, salud/admisión)
  2. `Matrículas` (historial por periodo y unidades cursadas)
  3. `Beneficios` (becas/descuentos activos)
  4. `Convalidaciones` (resoluciones y unidades convalidadas)
  5. `Trámites` (solicitudes registradas y estado)

### 3.3 Wizard de Registro (5 Pasos — [StudentMaster.jsx](../siga_frontend/src/modules/students/StudentMaster.jsx))
- Stepper visual superior con indicador de avance y validación por sector antes de avanzar:
  `1. Identidad & Foto (compresión 240px)` → `2. Contacto & Ubigeo (Dep/Prov/Dist)` → `3. Socioeconómico` → `4. Salud & Admisión` → `5. Revisión Final`.
- Autopropuesta de siguiente código (`GET /estudiantes/siguiente-codigo`) e idempotencia ante doble clic.

---

## 4. Proceso de Matrícula 360° (`/matricula/*`)

### 4.1 Mapa Vivo del Proceso (`/matricula/flujo` — evolución de [EnrollmentFlowDiagram.jsx](../siga_frontend/src/modules/enrollment/EnrollmentFlowDiagram.jsx))
- **Interfaz Estrella:** Lienzo interactivo con las **8 estaciones del diagrama de matrícula** conectadas por flechas SVG animadas:
  - Cada estación muestra: número de paso, título, regla MINEDU clave y un **badge con datos en tiempo real** del periodo seleccionado (ej. *Pendientes: 45*, *Observados pago: 3*, *Consolidados: 12*).
  - Al hacer clic en cualquier nodo del diagrama, navega directamente a esa estación operativa o abre su resumen en un `SideDrawer`.

### 4.2 Bandeja de Pendientes y Estaciones Operativas ([EnrollmentDashboard.jsx](../siga_frontend/src/modules/enrollment/EnrollmentDashboard.jsx))
- **Barra de contexto fija:** Selector de `Periodo de Matrícula` (banner explicativo dinámico: *"2026-I habilita Cachimbos e Históricos"* vs *"2026-II solo Históricos"*), selector de `Carrera` (fijo para `secretaria_programa`, `ALL` disponible para `admin`), buscador por DNI/Nombre/Código y CTA `Matrícula Extraordinaria`.
- **Sub-navegación sin scroll horizontal (`SectionTabs`):** Agrupada en estaciones claras: *Mapa de Flujo*, *Estudiantes Pendientes*, *Admisión Ciclo I*, *Tipos de Alumnos*, *Determinación*, *Casuísticas Especiales*, *Restricciones*, *Validar Boleta QR*, *Resultado Final*.

### 4.3 Asistente de Matrícula Guiado (4 Pasos — [EnrollmentProcess.jsx](../siga_frontend/src/modules/enrollment/EnrollmentProcess.jsx))
1. **Paso 1 — Selección de Estudiante:** Búsqueda instantánea y verificación previa visual (`Pago Matrícula` verde/rojo, `Documentos` completos o prórroga, `Ventana de Periodo` regular/extemporánea/cerrada).
2. **Paso 2 — Carrera, Periodo y Casuística:** Auto-detección de periodo activo y casuística (`Ingresante`/`Regular`/`Irregular`/`Reingresante`/`Traslado`/`Convenio`), con bloqueo transparente en periodos `*-II`/`*-III` si el alumno es cachimbo nuevo.
3. **Paso 3 — Malla Interactiva de Unidades Didácticas:** Cards agrupadas por ciclo con codificación semántica del motor (`matriculas/propuesta`):
   - *Obligatorias* (cursos a cargo pre-marcados), *Sugeridas* (ciclo vigente), *Bloqueadas* (candado con motivo exacto: falta prerrequisito o tercera vez) y medidor en vivo de **Créditos seleccionados vs Tope máximo (`24` MINEDU)**.
4. **Paso 4 — Confirmación, Boleta QR y Consolidación:** Resumen final, emisión de boleta con `QRCodeSVG`, código de registro académico, estado de cuenta automática `DNI@siga.edu` y barra de progreso en 5 pasos de consolidación.

---

## 5. Coordinación de Programa (`/coordinacion/*`)

### 5.1 Tablero del Coordinador ([CoordinatorAcademic.jsx](../siga_frontend/src/modules/academic/CoordinatorAcademic.jsx))
- Selector de Carrera (fija para `coordinador_programa`) y Periodo Activo + 5 pestañas envueltas (`SectionTabs`) sin scroll:
  1. **Carga Lectiva:** Tabla de asignaciones por unidad/docente/turno/sección, badge indicador de paridad de ciclo (`Par` vs `Impar` respecto al periodo), botones *Asignar Docente*, *Clonar desde otro periodo* y *Exportar Excel*.
  2. **Horarios del Periodo:** Sub-vista dual: subida/tabla de horario oficial + **Constructor Visual Drag & Drop** (`ScheduleBuilder` Lunes–Viernes `14:15–19:50`) con alerta instantánea de cruce de docente o aula/turno.
  3. **Revisión (Sílabos y Planes):** Bandeja unificada con vista/descarga directa de archivo (`abrirDocumento`), botones `Aprobar` y `Observar` (modal con comentario obligatorio).
  4. **Tutorías:** Asignación ágil de docente tutor por ciclo (`I–VI`).
  5. **Control de Actas ([CoordinatorActas.jsx](../siga_frontend/src/modules/academic/CoordinatorActas.jsx)):** Filtros `Todas | Abiertas | Cerradas`, barra de progreso `evaluados / total_matriculas` por unidad, acción masiva e individual de *Fecha Límite*, *Cerrar Acta* (bloqueado con detalle si hay alumnos sin nota) y *Reabrir Acta* (requiere motivo `>= 10` caracteres y nueva fecha límite).

---

## 6. Panel Docente y Supervisión (`/docente/*`, `/supervision-actas`)

### 6.1 Registro de Calificaciones y Planificación ([EvaluationDashboard.jsx](../siga_frontend/src/modules/evaluation/EvaluationDashboard.jsx), [DocentePlanning.jsx](../siga_frontend/src/modules/academic/DocentePlanning.jsx))
- **Cabecera contextual:** Selectores de Carrera y Periodo + Unidad Didáctica de su carga + banner semáforo de días restantes para cierre de notas (`<= 3 días` en ámbar, vencida/acta cerrada en rojo/solo lectura).
- **Grilla Tipo Hoja de Cálculo:** Filas de alumnos ordenadas alfabéticamente con columnas numéricas tabulares (`C1`, `C2`, `C3`, `Nota Final` calculada/resaltada en esmeralda `>= 13` o carmesí `< 13`), validación en vivo `[0–20]`, navegación con teclado (`Enter`/`Tab`/flechas), barra flotante de cambios sin guardar y **Asistente de Dictado por Voz** (`Web Speech` + `Whisper WASM` offline) con feedback visual de micrófono activo.
- **Vista Previa / Acta Oficial Imprimible:** Modal con vista fiel A4 (`.boletin-print`) diferenciando claramente `VISTA PREVIA - ACTA NO CERRADA` de `ACTA OFICIAL CONSOLIDADA (CERRADA)`.
- **Pestaña Planificación Docente:** Carga de Sílabos por unidad y Plan de Trabajo por periodo (PDF/Word/Excel `<= 8 MB`) con chip de estado (`borrador`, `presentado`, `aprobado`, `observado`) y lectura de observaciones del coordinador.

### 6.2 Supervisión de Actas ([CoordinatorSupervision.jsx](../siga_frontend/src/modules/evaluation/CoordinatorSupervision.jsx))
- Tablero de monitoreo de solo lectura por unidad/ciclo con barras de avance de registro de notas, estado de acta e impresión directa de acta oficial (`buildActaHtml`).

---

## 7. Portal Estudiantil Mobile-First (`/mi-portal/*` — evolución de [StudentReportCard.jsx](../siga_frontend/src/modules/evaluation/StudentReportCard.jsx))

Diseñado **prioritariamente para Smartphone (`360px–430px`) y Tablet**, además de vista completa para personal cuando consulta boletines:
1. **Resumen (`/mi-portal/resumen`):** Tarjeta Hero con saludo, código, carrera, ciclo actual, anillo/barra de progreso de créditos hacia la regla MINEDU (`>= 70%`) y alertas rápidas (pagos pendientes o documentos).
2. **Boletín de Notas (`/mi-portal/boletin`):**
   - Selector táctil de Periodo + alternador `Vista Móvil (Tarjetas)` / `Vista Oficial A4`.
   - En móvil: cada Unidad Didáctica es una tarjeta expansible con nota final destacada (`>= 13` esmeralda / `< 13` carmesí), créditos y desglose `C1 · C2 · C3` al tocar; botón flotante o superior para **Imprimir / Guardar PDF A4** (`BoletinImpresion`).
3. **Pagos y Boletas (`/mi-portal/pagos`):** Estado de cuenta anual, historial de recibos pagados y tarjeta QR ampliable al tocar para mostrar en ventanilla o portería.
4. **Mi Ficha (`/mi-portal/ficha`):** Datos personales/contacto, preferencia de Modo Claro/Oscuro y acceso a `Cambiar Contraseña`.
*(Nota: cuando `admin` o personal entra a consultar un boletín ajeno, se mantiene la barra superior con búsqueda de estudiante por texto o voz).*

---

## 8. Finanzas, Trámites y Administración (`/finanzas/*`, `/tramites/*`, `/admin/*`)

### 8.1 Finanzas y Caja ([FinancesDashboard.jsx](../siga_frontend/src/modules/finances/FinancesDashboard.jsx))
- **Ventanilla de Caja:** Búsqueda instantánea por DNI de 8 dígitos o nombre → abre contexto del alumno + modal rápido de cobro (`PaymentModal`) con selector de concepto TUPA (`fijo`/`tarifas`/`libre`), método de pago (`Efectivo`, `Banco de la Nación`, `POS`, `Yape/Plin` con `QrCodeView`) y emisión inmediata de recibo imprimible con QR.
- **Libro Diario, Arqueo y Tarifario:** Filtros por fecha/método, exportación XLSX real (`libroDiarioExport`), generación de **Acta de Arqueo de Turno** (`actaArqueo.js`) y gestor de conceptos TUPA + configuración Yape/Plin/BN + descarga de verificador offline `boleta.html`.

### 8.2 Trámites y Casuísticas ([TramitesDashboard.jsx](../siga_frontend/src/modules/academic/TramitesDashboard.jsx))
- 3 pestañas envueltas: `Solicitudes de Trámite` (cambio de estado en línea), `Resoluciones de Convalidación` (cruce contra malla del programa) y `Beneficios y Becas` (descuentos activos/desactivación).

### 8.3 Administración TI ([AdminDashboard.jsx](../siga_frontend/src/modules/admin/AdminDashboard.jsx))
- Pestañas envueltas sin scroll horizontal: `Sistema y Módulos` (tarjetas de los 7 microservicios con latencia/salud), `Usuarios RBAC` (`UserManagement` con badges de roles), `Plana Docente y RRHH` (`StaffManagement` con asignación de carrera), `Admisión Excel` (`AdmissionModule`) y `Auditoría` (`AuditLogs` filtrable por módulo/evento/usuario).
- **Asistente IA (`SIGAAIAssistant`):** Drawer lateral o modal rápido con la base de conocimiento institucional MINEDU y chips de consulta contextual según la pantalla activa.

### 8.4 Verificación Pública QR (`/verificar/*` — [PublicVerification.jsx](../siga_frontend/src/modules/finances/PublicVerification.jsx))
- Página liviana sin login ni sidebar: muestra cabecera oficial **IESTP Suiza**, sello gigante verde **DOCUMENTO AUTÉNTICO** (o rojo **INVÁLIDO / ADULTERADO**), detalle del comprobante/boleta/estado de cuenta verificado criptográficamente contra el backend y soporte Light/Dark automático.
