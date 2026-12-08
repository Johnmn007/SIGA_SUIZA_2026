# PRODUCT_BRIEF — SIGA IESTP Suiza (Visión Frontend 360°)

> **Versión:** 2.0.0 (Rama `front`)  
> **Institución:** Instituto de Educación Superior Tecnológico Público "Suiza" (Pucallpa, Ucayali — Perú)  
> **Marco Normativo:** Lineamientos Académicos MINEDU (sistema vigesimal `>= 13`, regla de promoción `>= 70%` créditos aprobados, tope `24` créditos/periodo, planes modulares de 6 ciclos).

---

## 1. Propósito del Producto

**SIGA (Sistema Integrado de Gestión Académica)** digitaliza y articula de extremo a extremo la operación académica, financiera, de admisión y seguimiento estudiantil del **IESTP Suiza**. Tras consolidar la arquitectura backend basada en **Core Gateway FastAPI + 7 microservicios**, esta nueva etapa en la rama `front` rediseña por completo la experiencia de usuario para transformar SIGA en una plataforma **vanguardista, intuitiva, visualmente memorable y de grado institucional**.

### Objetivos Estratégicos del Rediseño Frontend
1. **Experiencia Institucional 360°:** Unificar en una sola identidad coherente tanto la potencia operativa del personal administrativo/docente como un portal estudiantil ágil, claro y accesible desde cualquier smartphone.
2. **Flujo Visual Interactivo como Elemento Insignia:** Convertir procesos tradicionalmente rígidos y tabulares (malla curricular, ciclo de matrícula por casuísticas, determinación de prerrequisitos y avance de créditos) en **flujos visuales interactivos, comprensibles de un vistazo y accionables directamente**.
3. **Ergonomía por Contexto de Dispositivo (Dual-Device Strategy):**
   - **PC / Laptops (Desktop-First Productivity):** Todo el trabajo administrativo, académico, de coordinación, caja y evaluación docente está optimizado para pantallas panorámicas, densidad informativa inteligente, atajos de teclado y paneles laterales (*drawers*) que evitan perder el contexto.
   - **Smartphones y Tablets (Mobile-First Student Portal):** La experiencia del **Estudiante** (boletín de notas, estado de cuenta, constancias/QR, seguimiento de matrícula y trámites) se diseña prioritariamente para uso táctil vertical, tarjetas limpias y carga rápida en redes móviles.
4. **Identidad Cultural + Precisión Moderna:** Elevar la identidad visual del IESTP Suiza (azul institucional y geometría **Kené** Shipibo-Konibo) con soporte completo para **Modo Claro y Modo Oscuro**, evitando el exceso decorativo en tablas de trabajo.

---

## 2. Ecosistema de Usuarios y Roles (8 Perfiles Reales)

Todos los roles definidos en [role_seeder.py](../siga_backend/app/core/identity/seeds/role_seeder.py) y [permission_seeder.py](../siga_backend/app/core/identity/seeds/permission_seeder.py):

| Rol Técnico | Usuario Tipo | Dispositivo Dominante | Necesidad Principal y Valor Esperado |
| :--- | :--- | :--- | :--- |
| **`superadmin` / `admin`** | Administrador de TI | PC / Laptop | Supervisar salud del Core y microservicios, administrar usuarios RBAC, personal, auditoría y carga masiva de admisión sin fricción. |
| **`director`** | Dirección General | PC / Laptop / Tablet | Visión ejecutiva del calendario lectivo, carreras vigentes, supervisión de actas y trámites institucionales sin navegar pantallas técnicas. |
| **`secretaria_academica`** | Secretaría Central | PC / Laptop | Administrar catálogo de carreras, importar planes MINEDU desde Excel, gestionar periodos lectivos, revisar padrón global y trámites. |
| **`secretaria_programa`** | Secretaría de Programa | PC / Laptop | Ejecutar la matrícula regular/extemporánea de su carrera asignada, validar pagos/documentos, evaluar casuísticas y emitir boletas QR. |
| **`coordinador_programa`** | Jefatura de Programa | PC / Laptop | Asignar carga lectiva, diseñar horarios sin cruces, aprobar sílabos/planes de trabajo, asignar tutorías y controlar fechas límite y cierre/reapertura de actas. |
| **`docente`** | Docente Titular | PC / Laptop / Tablet | Consultar su carga por periodo, subir sílabos y planes de trabajo, registrar notas vigesimales (`C1/C2/C3`) con rapidez (incluido dictado por voz) y ver actas oficiales. |
| **`caja_tesoreria`** | Caja y Tesorería | PC / Laptop | Cobrar conceptos TUPA con búsqueda instantánea por DNI, emitir recibos con sello QR verificable, consultar estados de cuenta y generar arqueo diario. |
| **`admin_admision`** | Oficina de Admisión | PC / Laptop | Cargar padrones de ingresantes desde Excel MINEDU, validar mapeo de carreras y sincronizar postulantes hacia Gestión Académica. |
| **`estudiante`** | Estudiante Regular | **Smartphone / Tablet** | Consultar su ficha, avance de créditos, horario/matrícula vigente, estado de cuenta y boletín oficial de notas desde el celular con lectura cómoda e impresión A4. |

> **Nota sobre accesos públicos sin login:** Cualquier persona o validador externo puede verificar la autenticidad de **recibos de caja, estados de cuenta y boletas de matrícula** mediante QR en [PublicVerification.jsx](../siga_frontend/src/modules/finances/PublicVerification.jsx) y `boleta.html`.

---

## 3. Capacidades y Flujos Funcionales Clave

### 3.1 Núcleo Académico y Planes Curriculares
- **Catálogo de Carreras y Parametrización:** Gestión de programas de estudio (actualmente hasta 11 carreras institucionales del IESTP Suiza), modalidad, duración en periodos y vinculación con plan vigente.
- **Parser MINEDU e Importación Curricular:** Carga de mallas Excel oficiales con vista previa interactiva antes de persistir módulos formativos y unidades didácticas (`mod-planes-estudio`).
- **Malla Curricular Interactiva (`CurriculumMesh`):** Exploración visual por ciclos (I–VI) con créditos, horas teóricas/prácticas y edición contextual.
- **Periodos Lectivos y Calendario:** Creación y edición completa (código, fechas de inicio/fin, cierre de matrícula regular y extemporánea, estado).

### 3.2 Flujo Visual Interactivo de Matrícula (Joya de la Corona)
- **Mapa Vivo del Proceso (8 Secciones del Diagrama):** En lugar de un gráfico estático desconectado, el diagrama de flujo de matrícula actúa como **mapa interactivo de estado y navegación** conectado a los módulos reales:
  1. **Admisión / Ingresantes** (carga Excel/JSON, vista previa `dry_run`, matrícula automática Ciclo I solo en periodos de inicio de año `*-I`/`*-1`).
  2. **Clasificación de Alumnos** (*Ingresante*, *Invicto*, *Jalado* con cursos a cargo, *Histórico* de plan anterior).
  3. **Validación Financiera y Documental** (verificación en línea con Tesorería/QR y plazo de documentos).
  4. **Determinación Automática de Ciclo y Unidades** (motor de reglas que separa unidades obligatorias, sugeridas y bloqueadas).
  5. **Casuísticas Especiales** (*Reingresante*, *Traslado*, *Convenio/Beca*).
  6. **Motor de Restricciones Académicas** (tope de créditos, límite de desaprobadas, prerrequisitos y bloqueo de tercera vez).
  7. **Boleta con Código QR y Verificación** (firma digital HMAC / ECDSA P-256).
  8. **Consolidación Final y Avance de Créditos** (generación de registro académico, habilitación de cuenta `DNI@siga.edu` y sincronización hacia Evaluación).
- **Asistente Guiado de Matrícula (4 pasos):** Selección de alumno, contexto académico, malla interactiva con estado visual por unidad didáctica y confirmación consolidada.

### 3.3 Coordinación de Programa y Docencia
- **Carga Lectiva y Clonación entre Periodos:** Asignación de docentes propios o invitados por carrera/unidad/turno/sección y clonación rápida desde periodos previos.
- **Constructor Visual de Horarios (`ScheduleBuilder`):** Tablero semanal Lunes–Viernes con detección visual de cruces horarios.
- **Flujo Documental (Sílabos y Planes de Trabajo):** Subida en base64 a BD (`documentos_archivo`) por el docente y bandeja de revisión/observación/aprobación por el coordinador.
- **Control de Actas y Registro de Notas:** Grilla ágil de calificaciones vigesimales (`0–20`, nota aprobatoria `>= 13`) con búsqueda y **dictado por voz** (`Web Speech API` + fallback local `Whisper WASM`), semaforización de fechas límite, cierre y reapertura auditada de actas, e impresión oficial A4.

### 3.4 Finanzas, Trámites y Portal Estudiantil 360°
- **Ventanilla de Caja y Tarifario TUPA:** Cobro rápido con cálculo por categoría/tarifa, soporte Efectivo, Banco de la Nación, POS y **QR dinámico Yape/Plin**, Libro Diario exportable a XLSX y Acta de Arqueo.
- **Trámites, Convalidaciones y Becas:** Registro y seguimiento de solicitudes, resoluciones de convalidación contra malla destino y beneficios/descuentos.
- **Portal Estudiantil Móvil (`estudiante`):** Vista limpia optimizada para pulgar y lectura móvil: resumen académico, malla/progreso en porcentaje (`70%` umbral MINEDU), boletín por periodo con desglose de competencias (`C1`, `C2`, `C3`), estado de cuenta y boletas QR listas para mostrar o descargar.

---

## 4. Métricas de Éxito del Rediseño Frontend

| Dimensión | Línea Base Actual | Meta del Nuevo Frontend |
| :--- | :--- | :--- |
| **Consistencia visual** | Mezcla de estilos (`index.css`, `enrollmentPremium.css`, clases ad-hoc) y tipografía declarada no cargada (`Outfit` vs `Inter`). | 100% unificado bajo tokens semánticos del Design System, con **Modo Claro y Modo Oscuro** consistentes. |
| **Experiencia Estudiantil Móvil** | Tablas anchas con scroll horizontal pensadas para escritorio. | Vistas 100% adaptativas en `360px–430px` con navegación táctil y tarjetas legibles sin zoom. |
| **Claridad en Flujos Complejos** | Diagrama estático en Matrícula; pestañas que se desbordaban; archivos monolíticos de >1,500 líneas. | Flujos interactivos en Matrícula y Malla; navegación jerárquica sin desbordes; arquitectura modular por *features*. |
| **Navegación y Estado** | Sin URLs reales (`useState` en `App.jsx`: `F5` reinicia la vista); recarga completa de API al cambiar pantalla. | Rutas reales con **React Router v7**, caché inteligente con **TanStack Query** y **Paleta `Ctrl+K`**. |
| **Velocidad Percibida** | Spinners bloqueantes de pantalla completa. | *Skeletons* estructurales, carga diferida (*lazy chunks* < 350 kB) y transiciones fluidas. |

---

## 5. Documentos Relacionados de la Suite (`docs/`)

1. [DESIGN_DIRECTION.md](DESIGN_DIRECTION.md) — Identidad visual, dirección artística y sistema Light/Dark.
2. [INFORMATION_ARCHITECTURE.md](INFORMATION_ARCHITECTURE.md) — Mapa de navegación, jerarquía modular y Home 360° por rol.
3. [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) — Tokens, tipografías, paleta Light/Dark y catálogo de componentes.
4. [UI_SPECIFICATIONS.md](UI_SPECIFICATIONS.md) — Especificaciones detalladas pantalla por pantalla.
5. [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md) — Arquitectura React por *features*, rutas, estado, API y pruebas.
6. [BACKEND_ARCHITECTURE.md](BACKEND_ARCHITECTURE.md) — Contrato real FastAPI, 7 microservicios, seguridad RBAC y despliegue.
