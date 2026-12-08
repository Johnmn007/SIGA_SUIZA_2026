# DESIGN_DIRECTION — Identidad Visual y Dirección Artística

> **Concepto Director:** **"Neo-Institucional Amazónico · Precision Editorial"**  
> **Versión:** 2.0.0 (Rama `front`)  
> **Alcance:** Modo Claro (Institucional Diurno) + Modo Oscuro (Nocturno de Alta Legibilidad)

---

## 1. Tesis Artística: Cómo Lograr un Aspecto Vanguardista y Fuera de lo Común

La mayoría de los sistemas académicos universitarios/tecnológicos pecan de dos extremos: o lucen como formularios grises de los años 2000, o abusan de gradientes genéricos y tarjetas flotantes sin jerarquía que cansan la vista tras 4 horas de trabajo en secretaría o caja.

Nuestra dirección artística propone **tres pilares diferenciadores** pensados específicamente para el **IESTP Suiza (Pucallpa, Amazonía peruana)**:

1. **Precisión Editorial tipo SaaS de Élite (Linear / Stripe / Vercel):**
   - Superficies nítidas con bordes *hairline* (`1px`), contraste tipográfico claro y alineación numérica rigurosa (`tabular-nums`) para notas, créditos, DNIs y montos en soles (`S/`).
   - **La decoración nunca compite con los datos:** las tablas de notas, padrones y grillas de caja viven sobre superficies limpias y calmadas; el impacto visual se concentra en la **arquitectura espacial**, los **cabeceros contextuales** y los **flujos interactivos**.
2. **Identidad Amazónica y Geometría Kené Evolucionada:**
   - SIGA ya posee un germen valioso en `.kene-texture` ([index.css](../siga_frontend/src/index.css#L61-L75)): un patrón geométrico **Shipibo-Konibo (Kené)**.
   - En lugar de usarlo como fondo repetitivo difuso, lo elevamos a **firma visual de autor**:
     - Líneas vectoriales Kené de ultra-baja opacidad (`2%–4%`) en la pantalla de *Login*, *Hero Headers* de módulos, portadas de carreras y *Empty States* ilustrados.
     - Separadores y acentos geométricos sutiles en certificados/boletas QR oficiales (`.boletin-print` y recibos TUPA), otorgando identidad territorial auténtica e inconfundible.
3. **Sistema Dual Claro / Oscuro Calibrado (No "Negro Puro + Blanco Puro"):**
   - **Modo Claro ("Porcelana & Cobalto"):** Fondo cálido-mineral ultra suave (`#F6F8FC`), tarjetas blanco puro (`#FFFFFF`) con bordes `#E2E8F0` y tinta profunda azulada (`#0B1324`). Evita el blanco clínico frío que fatiga.
   - **Modo Oscuro ("Noche Amazónica / Obsidian Slate"):** Base azul-pizarra profunda (`#090E1A`), superficies elevadas escalonadas (`#0F172A`, `#162033`), bordes translúcidos (`rgba(148, 163, 184, 0.14)`) y azul institucional iluminado (`#4F8BFF` / `#60A5FA`) para mantener exactamente el mismo ADN de marca con contraste AA/AAA sin deslumbramiento nocturno.

---

## 2. Evolución de la Paleta de Marca (Sin Perder Identidad)

Partimos del azul institucional existente (`#0044B2` y `#002D7A`), refinándolo con un sistema armónico de acentos y neutros con temperatura coherente:

| Rol Cromático | Modo Claro | Modo Oscuro | Intención de Uso |
| :--- | :--- | :--- | :--- |
| **Primario Institucional (Cobalto Suiza)** | `#0044B2` (hover `#003388`) | `#4F8BFF` (hover `#6BA0FF`) | Acciones principales, pestaña activa, foco, identidad IESTP Suiza. |
| **Profundo de Marca (Azul Abisal)** | `#002D7A` | `#0F2757` | Bandas hero, encabezados institucionales, sellos y navegación destacada. |
| **Acento Eléctrico (Cian Ucayali)** | `#0EA5E9` / `#0284C7` | `#38BDF8` | Conectores de flujo visual interactivo, resaltados de IA/progreso, cursor activo. |
| **Éxito / Aprobado (Esmeralda Amazónico)** | `#059669` (fondo `#ECFDF5`) | `#34D399` (fondo `rgba(16,185,129,0.14)`) | Notas `>= 13`, actas cerradas, matrículas confirmadas, pagos validados, WS conectado. |
| **Advertencia / Extemporáneo (Ámbar Solar)** | `#D97706` (fondo `#FFFBEB`) | `#FBBF24` (fondo `rgba(245,158,11,0.14)`) | Plazos próximos a vencer (`<= 3 días`), documentos condicionales, matrícula extemporánea. |
| **Error / Desaprobado / Bloqueo (Carmesí)** | `#DC2626` (fondo `#FEF2F2`) | `#F87171` (fondo `rgba(239,68,68,0.14)`) | Notas `< 13`, tercera vez bloqueada, errores de validación, actas vencidas. |
| **Especial / Histórico / Beca (Índigo/Violeta)** | `#6D28D9` (fondo `#F5F3FF`) | `#A78BFA` (fondo `rgba(139,92,246,0.15)`) | Alumnos históricos, convalidaciones, casuísticas especiales. |

### Regla de Proporción 60 / 30 / 10
- **60% Neutros de Lienzo:** Fondo general (`#F6F8FC` / `#090E1A`) y superficies de lectura (`#FFFFFF` / `#0F172A`).
- **30% Estructura y Tipografía:** Tintas (`#0B1324` / `#F1F5F9`), textos secundarios (`#475569` / `#94A3B8`) y bordes finos.
- **10% Marca y Semántica:** Azul Cobalto para acción primaria + colores semánticos exclusivamente donde comuniquen estado real.

---

## 3. Tipografía con Carácter y Legibilidad Quirúrgica

Se corrige la inconsistencia actual de [index.css](../siga_frontend/src/index.css#L1-L19) (donde se importaba `Inter` pero se declaraba `Outfit`) adoptando una **tríada tipográfica profesional**:

1. **Display / Títulos (`Plus Jakarta Sans`, pesos `600`, `700`, `800`):**
   - Geométrica, contemporánea y autoritativa para encabezados de módulo, KPIs, nombres de carrera y la marca `IESTP Suiza · SIGA`.
2. **Interfaz / Lectura (`Inter`, pesos `400`, `500`, `600`):**
   - Máxima legibilidad en menús, formularios densos, tablas de notas, etiquetas móviles y párrafos normativos.
3. **Datos Técnicos y Numéricos (`JetBrains Mono`, pesos `500`, `600`, `700`):**
   - Obligatoria para códigos de estudiante (`2026-61549304`), DNIs, notas vigesimales (`00–20`), créditos, códigos de periodo (`2026-I`), recibos (`REC-...`) y hashes de verificación QR, siempre con `font-variant-numeric: tabular-nums`.

---

## 4. Lenguaje Espacial, Profundidad y Flujo Visual Interactivo

### 4.1 Superficies: Adiós al "Glassmorphism Genérico", Bienvenida a la "Profundidad Estratificada"
- **Nivel 0 (Canvas):** Lienzo con un único resplandor radial muy tenue en la parte superior (sin sombras pesadas en todos los bloques).
- **Nivel 1 (Contenedores de Trabajo — Tablas, Grillas, Mallas):** Superficie sólida opaca (`#FFFFFF` en claro / `#0F172A` en oscuro) con borde de `1px` y sombra imperceptible. Garantiza contraste perfecto al escanear 50+ filas.
- **Nivel 2 (Shell, Command Bar, Sticky Headers y Modales/Drawers):** Vidrio esmerilado real (`backdrop-blur-md` con `82%–88%` de opacidad) únicamente en barras flotantes, header superior y modales, donde el *glass* aporta contexto espacial sin reducir legibilidad.

### 4.2 Flujo Visual Interactivo (Estética de Nodos y Conexiones)
Para el diagrama de matrícula, la malla curricular (`I → VI`) y el avance estudiantil:
- **Nodos con Estado Vivo:** Cada paso o unidad didáctica muestra borde, ícono, insignia numérica y estado mediante color + forma (no solo color, garantizando accesibilidad daltónica):
  - *Aprobado/Completado* (check esmeralda), *En curso/Activo* (pulso cobalto-cian), *Pendiente/Disponible* (borde punteado neutro), *Bloqueado por prerrequisito/3ra vez* (candado carmesí con tooltip explicativo al instante).
- **Conectores SVG Animados:** Líneas vectoriales curvas (*bezier*) con flujo direccional sutil al pasar el cursor (`hover`) o seleccionar una unidad didáctica para resaltar automáticamente sus **prerrequisitos previos** y **cursos que desbloquea**.

### 4.3 Dual-Device Ergonomics (PC vs Smartphone)
- **En PC / Laptop (`>= 1024px`):**
  - *Side Drawers* (paneles deslizantes a la derecha de `480px–680px`) para ver fichas de estudiante, detalles de matrícula o editar un periodo sin perder de vista la tabla principal.
  - Grillas tipo *spreadsheet* para ingreso rápido de notas (`Tab` / `Enter` / flechas) y cobranza en Caja.
- **En Smartphone / Tablet (`360px–1023px`, foco en Estudiantes):**
  - Navegación inferior fija (*Bottom Tab Bar* con 4–5 destinos clave para `estudiante`: *Inicio*, *Boletín*, *Pagos*, *Mi Ficha*) al alcance del pulgar.
  - Tarjetas apilables con *disclosure* progresivo (expandir notas `C1/C2/C3` por unidad) en lugar de tablas de 10 columnas.

---

## 5. Lenguaje de Movimiento (Motion Principles)

Las animaciones deben comunicar **causalidad física**, nunca retrasar la operación diaria:
- **Curva estándar:** `cubic-bezier(0.22, 1, 0.36, 1)` (desaceleración firme, sin rebotes infantiles).
- **Duraciones estrictas:**
  - Micro-estados (hover, toggle, focus): `120ms–160ms`.
  - Aperturas de *Drawers*, *Command Palette* y *Dropdowns*: `200ms–240ms`.
  - Transiciones entre pasos de *Wizards* y flujos visuales: `260ms`.
- **Accesibilidad:** Respeto obligatorio de `@media (prefers-reduced-motion: reduce)` desactivando desplazamientos y pulsos.

---

## 6. Impresión Oficial y Documentos Institucionales

El diseño vanguardista convive con salidas documentales sobrias e impecables en hoja **A4 (`@media print`)**:
- **Siempre sobre fondo blanco puro `#FFFFFF` y tinta negra `#0F172A`**, independientemente de si el usuario trabaja en **Modo Oscuro** en pantalla.
- Escudo/identidad **IESTP Suiza**, sello de agua cuando un acta no está cerrada (`VISTA PREVIA - ACTA NO CERRADA`), QR nítido de verificación y tipografía monoespaciada tabular para actas oficiales, boletas de matrícula y recibos TUPA.
