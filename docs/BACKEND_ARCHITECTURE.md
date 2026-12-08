# BACKEND_ARCHITECTURE — FastAPI, Servicios, Endpoints y Seguridad

> **Versión:** 2.0.0 (Contrato Real Observado — Rama `front`)  
> **Propósito:** Servir como especificación técnica exacta del backend actual para que el rediseño frontend consuma cada servicio, encabezado de seguridad, payload y regla de negocio sin ambigüedades, junto con el registro puntual de mejoras de API recomendadas.

---

## 1. Topología de Despliegue y Procesos

El backend sigue una arquitectura **Gateway Centralizado + 7 Microservicios FastAPI** sobre una base de datos PostgreSQL compartida (con aislamiento lógico por tablas y mensajería asíncrona Outbox/NATS).

```mermaid
flowchart LR
    Browser["Frontend SPA (Vercel / Vite)"] -->|HTTPS + JWT Bearer| GW["Core Gateway: siga-core (Puerto 8000 / $PORT)"]
    Browser -->|WSS /ws| GW

    GW -->|HTTP Proxy + X-Internal-Token + X-User-ID| M1["mod-usuarios (:8001)"]
    GW --> M2["mod-planes-estudio (:8002)"]
    GW --> M3["mod-programas-estudio (:8005)"]
    GW --> M4["mod-gestion-academica (:8006)"]
    GW --> M5["mod-auditoria (:8007)"]
    GW --> M6["mod-evaluacion (:8008)"]
    GW --> M7["mod-admision (:8009)"]

    GW <--> Redis["Redis Cache (Fallback)"]
    GW <--> NATS["NATS Event Bus"]
    M1 & M2 & M3 & M4 & M6 -->|OutboxWorker| NATS
    NATS -->|"*.*.*"| M5
    M1 & M2 & M3 & M4 & M5 & M6 & M7 <--> PG[("PostgreSQL (siga_core / railway)")]
```

### 1.1 Modos de Ejecución
- **Producción (Railway — [start_railway.sh](../siga_backend/start_railway.sh)):** Un único contenedor ejecuta `alembic upgrade head` (salvo `SKIP_MIGRATIONS=true`), levanta secuencialmente los 7 microservicios en `127.0.0.1` (`8001`, `8002`, `8005`, `8006`, `8007`, `8008`, `8009`) configurando las variables `SIGA_MODULE_<SLUG>_URL`, y expone `app.main:app` en `0.0.0.0:$PORT`.
- **Desarrollo Local (`docker-compose.yml`):** Cada servicio corre en su propio contenedor comunicándose por nombres DNS de Docker (`http://mod-*:puerto`), junto con `postgres:16-alpine`, `nats:2.9-alpine` y `redis:7-alpine`.

---

## 2. Core Gateway (`siga_backend/app/`)

### 2.1 Endpoints Nativos del Core ([app/main.py](../siga_backend/app/main.py), [runtime.py](../siga_backend/app/core/registry/runtime.py))
| Método | Ruta | Autenticación | Propósito |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Pública | Metadata del Gateway y total de módulos registrados. |
| `GET` | `/health` | Pública | Health check del Core (`status: "healthy"`). |
| `GET` | `/core/status` | Pública | Conteo de módulos saludables/totales y estado HTTP/WS. |
| `GET` | `/core/modules` | Pública | Lista detallada de los 7 módulos y cumplimiento `MODULE-STD`. |
| `POST` | `/core/modules/register` | Pública (uso interno) | Registro dinámico por manifiesto JSON. |
| `GET` | `/core/modules/{module_name}/health` | Pública | Sondeo de salud en vivo al módulo destino. |
| `GET` | `/core/modules/{module_name}/compliance` | Pública | Resultado de validación de estándar del módulo. |
| `POST` | `/auth/login` | Pública | Query params `email`, `password` → retorna `access_token` JWT (`HS256`, expira en `30 min`) + objeto `user` con `roles`, `permissions` y `programa_id`. |
| `POST` | `/auth/register` | Pública | Query params `email`, `password`, `full_name`. |
| `GET` | `/auth/me` | `Bearer <token>` | Devuelve `{id, email, full_name, role, roles, permissions, is_superuser, programa_id}`. |
| `PUT` | `/auth/change-password` | `Bearer <token>` | Body JSON `{old_password, new_password}`. |
| `ANY` | `/api/{module_name}/{path}` | `SecurityMiddleware` | Proxy HTTP transparente hacia el microservicio destino. |
| `WS` | `/ws` | Abierto actualmente | Canal WebSocket (`ping` → `pong`, broadcast de eventos). |

### 2.2 Seguridad, Headers Internos y Resiliencia
1. **Validación en Gateway ([security_middleware.py](../siga_backend/app/core/gateway/security_middleware.py)):**
   - Rutas públicas exentas: `/`, `/health`, `/core/status`, `/core/modules`, `/docs`, `/redoc`, `/openapi.json` y **`GET /api/mod-gestion-academica/tesoreria/publico/*`** (verificación pública de recibos, boletas y estados de cuenta por QR).
   - Para `/api/{module_name}/...`: exige `{module_name}:read` (`GET/OPTIONS/HEAD`) o `{module_name}:write` (`POST/PUT/DELETE/PATCH`), `{module_name}:manage`, `core:module:manage*`, o `is_superuser=True`.
   - Excepción explícita para `docente` en `/api/mod-programas-estudio/silabos*` y `/planes-trabajo*`.
   - CORS configurado con `allow_origin_regex=r"https?://.*"`, `allow_credentials=True`, `allow_methods=["*"]`, `allow_headers=["*"]`.
2. **Headers Reenviados al Microservicio ([http_proxy.py](../siga_backend/app/core/gateway/http_proxy.py#L305-L347)):**
   - `X-Request-ID` (UUID generado por middleware y devuelto al cliente), `X-Module-Target`, `X-Gateway-Version: "2.0.0"`.
   - `X-User-ID`, `X-User-Email`, `X-User-Permissions`.
   - `X-Internal-Token`: JWT `HS256` (`type="module_access"`, `exp=24h`) verificado por [shared/identity.py](../siga_backend/shared/identity.py#L49-L132), que además consulta en BD `core_users.is_active`, `core_user_roles` y `perfiles_personal.programa_estudio_id`.
   - Sanitización de respuestas (`_sanitize_response_headers`): elimina headers hop-by-hop y reescribe redirecciones `Location` de hosts internos (`http://mod-*:puerto`) al prefijo público `/api/{module_name}/...`.
3. **Resiliencia ([app/core/resilience/](../siga_backend/app/core/resilience/)):**
   - **Circuit Breaker:** por módulo (`failure_threshold = 5`, `recovery_timeout = 30s` en clase / `60s` en `CoreSettings`), abre circuito ante excepciones o respuestas `>= 500`.
   - **Fallback + Redis Cache:** cachea respuestas `GET 200 JSON` en Redis (`TTL 600s`) para servir datos cacheados (`X-Fallback: true`) o degradado `503` si un módulo falla.

---

## 3. Contrato de Microservicios y Endpoints Reales

> Todos los endpoints se consumen desde el frontend con el prefijo `/api/{modulo}/...`.

### 3.1 `mod-usuarios` (Puerto `8001`)
- **Guards internos:** `solo_admin_usuarios` (`superadmin`/`admin`) y `puede_ver_personal` (`superadmin`/`admin`/`director`/`coordinador_programa`).
- **Endpoints:**
  - `GET/POST /roles`
  - `GET/POST /usuarios`, `GET/PUT/DELETE /usuarios/{usuario_id}` *(soft delete `is_active=False`)*
  - `GET/POST /personal`, `PUT /personal/{perfil_id}` *(sincroniza `Usuario` + `PerfilPersonal` + rol por `cargo_funcional`)*

### 3.2 `mod-planes-estudio` (Puerto `8002`)
- **Endpoints:**
  - `GET/POST /planes`, `GET/PUT/DELETE /planes/{plan_id}`, `GET /planes/{plan_id}/estructura`
  - `POST /planes/parse-minedu` *(preview Excel sin escribir en BD)*, `POST /planes/importar-minedu`
  - `POST /planes/{plan_id}/modulos`, `PUT/DELETE /modulos/{modulo_id}`
  - `POST /modulos/{modulo_id}/unidades`, `PUT/DELETE /unidades/{unidad_id}`

### 3.3 `mod-programas-estudio` (Puerto `8005`)
- **Programas y Malla:**
  - `GET/POST /programas`, `GET/PUT/DELETE /programas/{programa_id}`, `GET /programas/{programa_id}/estructura-completa`, `GET /programas/{programa_id}/malla`
  - `GET/POST /programas/{programa_id}/configuracion`
  - `POST /programas/{programa_id}/modulos`, `DELETE /modulos/{modulo_id}`, `POST /modulos/{modulo_id}/unidades`, `DELETE /unidades/{unidad_id}`
- **Periodos Lectivos:**
  - `GET/POST /periodos`
  - `PUT /periodos/{periodo_id}` *(edita `codigo`, `estado` y las 4 fechas; guard: `superadmin`/`admin`/`secretaria_academica`/`director`)*
  - `DELETE /periodos/{periodo_id}` *(bloqueado con `409` si tiene matrículas/notas/carga/horarios/etc.; mismo guard)*
  - `PUT /periodos/{periodo_id}/estado`
- **Carga Lectiva, Horarios, Documentos y Tutorías:**
  - `GET/POST /programas/{programa_id}/carga-lectiva`, `POST .../carga-lectiva/clonar`, `PUT/DELETE .../carga-lectiva/{carga_id}` *(guard: `es_coordinador_de` / `superadmin`; bloquea si `acta_cerrada` o periodo cerrado)*
  - `GET /docentes/{docente_id}/carga-lectiva` y alias `GET /docente/{docente_id}/carga-lectiva` *(guard: `_validar_acceso_docente`)*
  - `GET/POST /programas/{programa_id}/horarios`, `PUT/DELETE .../horarios/{horario_id}`
  - `POST /silabos`, `GET /docente/{docente_id}/silabos`, `GET /programas/{programa_id}/silabos`, `PUT /silabos/{silabo_id}`, `PUT /silabos/{silabo_id}/estado`
  - `POST /planes-trabajo`, `GET /docente/{docente_id}/planes-trabajo`, `GET /programas/{programa_id}/planes-trabajo`, `PUT /planes-trabajo/{plan_id}`, `PUT /planes-trabajo/{plan_id}/estado`
  - `GET/POST /programas/{programa_id}/tutorias`, `DELETE /programas/{programa_id}/tutorias/{tutoria_id}`
  - `POST /archivos` *(sube documento base64 `<= 8 MB` en BD `documentos_archivo`)*, `GET /archivos/{archivo_id}` *(descarga binaria autenticada)*

### 3.4 `mod-gestion-academica` (Puerto `8006`)
- **Guards internos ([seguridad.py](../siga_backend/modules/mod-gestion-academica/seguridad.py)):** `solo_padron`, `solo_caja`, `solo_personal`, `acceso_estudiante`, `filtrar_programa` (limita `secretaria_programa` y `coordinador_programa` a su `programa_id`).
- **Estudiantes y Padrón (`routes.py`):**
  - `GET/POST /estudiantes/`, `GET /estudiantes/siguiente-codigo`, `GET /estudiantes/mi-ficha`, `GET/PUT/DELETE /estudiantes/{estudiante_id}`
  - `POST /estudiantes/{estudiante_id}/foto`, `DELETE .../foto`, `GET /fotos/{filename}`
  - `PUT /estudiantes/{estudiante_id}/pago_matricula`, `GET /estudiantes/{estudiante_id}/boletin`
  - `POST /estudiantes/cuentas/sincronizar` *(dry-run / alta de cuentas `DNI@siga.edu`, solo `admin`)*
  - `POST /admision/ingesta` *(ingesta masiva desde `mod-admision`)*
- **Matrículas y Motor de Reglas (`routes.py` + `matricula_routes.py`):**
  - `GET/POST /matriculas/`, `DELETE /matriculas/{matricula_id}` *(anulación)*, `GET /matriculas/estudiante/{estudiante_id}`, `GET /matriculas/unidad/{unidad_id}/periodo/{periodo_id}`, `POST .../sincronizar`
  - `POST /admision/upload-excel` *(preview `dry_run` y matrícula automática Ciclo I solo en periodos inicio de año `*-I`/`*-1`)*, `POST /admision/matricular-ingresantes`
  - `GET /estudiantes/{estudiante_id}/ficha`, `GET /estudiantes/{estudiante_id}/historial`, `POST /historial/`, `GET /estudiantes/{estudiante_id}/avance`
  - `GET /matriculas/propuesta`, `GET /matriculas/restricciones`, `GET /matriculas/tipos-alumnos`, `POST /casuisticas/evaluar`
  - `POST /matriculas/{matricula_id}/boleta`, `GET /matriculas/boletas`, `GET /boletas/validar/{codigo}`
  - `POST /matriculas/{matricula_id}/consolidar`, `GET /matriculas/resultado`, `PUT /matriculas/detalle/{detalle_id}/estado`
- **Trámites, Convalidaciones y Beneficios (`routes.py`):**
  - `GET/POST /tramites/`, `PUT /tramites/{tramite_id}/estado`
  - `GET/POST /convalidaciones/`, `GET /convalidaciones/estudiante/{estudiante_id}`
  - `GET/POST /beneficios/`, `PUT /beneficios/{beneficio_id}/desactivar`, `GET /beneficios/estudiante/{estudiante_id}`
- **Tesorería y Verificación Pública QR (`tesoreria_routes.py`):**
  - `GET/POST /tesoreria/conceptos`, `PUT/DELETE /tesoreria/conceptos/{concepto_id}`, `POST /tesoreria/conceptos/restaurar`
  - `GET/PUT /tesoreria/config`, `POST /tesoreria/importar`
  - `GET/POST /tesoreria/pagos` *(solo caja)*, `GET /tesoreria/estudiantes/{estudiante_id}/estado-cuenta`
  - `GET /tesoreria/pagos/consultar`, `POST /tesoreria/pagos/validar`, `GET /tesoreria/boletas-disponibles`
  - **Públicos (HMAC / ECDSA P-256):** `GET /tesoreria/publico/recibo`, `/publico/clave-sello`, `/publico/boleta`, `/publico/estado-cuenta`

### 3.5 `mod-evaluacion` (Puerto `8008`)
- `POST /registros`, `PUT /registros/{registro_id}`, `POST|PUT /registros/batch` *(validación vigesimal `[0, 20]`, BOLA, periodo abierto y acta no cerrada/vencida)*
- `GET /registros/unidad/{unidad_id}/periodo/{periodo_id}`, `GET /resumen/periodo/{periodo_id}`
- `GET /actas/unidad/{unidad_id}/periodo/{periodo_id}`, `GET /actas/periodo/{periodo_id}/programa/{programa_id}`
- `PUT /actas/carga/{carga_id}/fecha-limite`, `POST /actas/programa/{programa_id}/periodo/{periodo_id}/fecha-limite`
- `POST /actas/carga/{carga_id}/cerrar`, `POST /actas/carga/{carga_id}/reabrir` *(motivo `>= 10` chars + `nueva_fecha_limite`)*
- `POST /registros/sync-matricula`, `POST /seccion/{unidad_id}/periodo/{periodo_id}/sincronizar`

### 3.6 `mod-auditoria` (Puerto `8007`) y `mod-admision` (Puerto `8009`)
- **`mod-auditoria`:** `GET /api/v1/auditoria` (filtros `limit`, `skip`, `source`, `event_type`, `user_id`), alimentado por `event_listener` NATS `*.*.*`.
- **`mod-admision`:** `GET /` (panel HTML), `POST /upload` (parsea Excel `B_Datos` + `B_Datos_Exonerados`), `GET /admitidos` (mapea `programa_id` contra `programas_estudio`, fallback `99`).

---

## 4. Modelo de Datos y Migraciones

- **Core & Auditoría (Alembic — head `b1c2d3e4f5a6`):** `core_users`, `core_roles`, `core_permissions`, `core_user_roles`, `core_role_permissions`, `core_modules`, `core_audit_logs`.
- **Mensajería Outbox compartida:** `outbox_events` (publicada a NATS por 5 *outbox workers*).
- **Planes & Programas:** `planes_estudio`, `modulos_plan`, `unidades_plan`, `programas_estudio`, `periodos_academicos`, `programa_configuraciones`, `programa_modulos`, `programa_unidades`, `programa_requisitos`, `carga_lectiva`, `silabos`, `planes_trabajo_docente`, `tutorias`, `horarios_periodo`, `documentos_archivo`.
- **Gestión Académica, Matrícula y Caja:** `estudiantes`, `matriculas`, `matricula_detalles`, `historial_academico`, `beneficios_estudiante`, `registros_practicas`, `resoluciones_convalidacion`, `convalidaciones_detalle`, `solicitudes_tramites`, `tesoreria_conceptos`, `tesoreria_pagos`, `tesoreria_configuracion`.
- **Evaluación y Admisión:** `evaluacion_registros`, `admision_postulantes`.

---

## 5. Gaps y Mejoras Acotadas Detectadas para Soportar el Frontend 360°

Aunque el frontend 2.0 funcionará completamente sobre el contrato actual, el análisis detectó mejoras puntuales recomendables en fases futuras del backend (sin romper compatibilidad):
1. **Paginación y filtros en servidor:** `/estudiantes/` y `/tesoreria/pagos` devuelven listas completas; añadir parámetros opcionales `?page=&page_size=&q=` mantendrá latencia baja cuando el padrón crezca a varios miles de registros.
2. **Endpoint agregado para Home 360°:** Un endpoint liviano por rol (ej. `GET /dashboard/resumen`) evitaría disparar 4–5 peticiones paralelas solo para pintar KPIs iniciales.
3. **Endurecimiento de autorización a nivel de módulo:** Varias rutas de escritura en `mod-planes-estudio`, `mod-programas-estudio` (`/programas`, `/periodos/*/estado`), `mod-gestion-academica` (`POST /estudiantes/`, `POST /matriculas/`, `/tesoreria/conceptos`) y `mod-admision` confían únicamente en el permiso de módulo del Gateway (`SecurityMiddleware`) sin declarar `Depends(get_identity)` interno; conviene reforzarlas progresivamente.
4. **Ruta duplicada menor:** En `mod-programas-estudio/routes.py`, `@router.delete("/programas/{programa_id}")` aparece definido dos veces (líneas 354 y 581); conviene unificar en una sola ruta explícita.
5. **Autenticación WebSocket y horarios persistentes:** `WS /ws` actualmente acepta conexiones sin validar token JWT; y `ScheduleBuilder` visual aún no persiste bloques de celdas en `horarios_periodo` más allá de los registros por archivo/texto.
