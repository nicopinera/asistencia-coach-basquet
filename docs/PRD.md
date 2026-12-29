# PRD — Plataforma de asistencia para entrenadores de básquet

---

## 1. Descripción general del producto

### 1.1 Planteamiento del problema

| Problema                                                                         | Impacto operativo                                                                                                      | Línea base actual                    |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| La asistencia se lleva en Excel: una hoja por categoría y una columna por clase. | Cargar la clase implica abrir la planilla, buscar la hoja y la columna correcta; es incómodo de hacer desde la cancha. | 100% manual en Excel.                |
| Los recuentos mensuales y anuales se arman a mano con fórmulas.                  | Cada hoja nueva o mes nuevo requiere copiar y ajustar fórmulas; un error de rango falsea los números.                  | Fórmulas mantenidas a mano por hoja. |
| El ranking de asistencia se calcula a mano.                                      | Hay que reordenar y recalcular porcentajes cada vez que se quiere consultar.                                           | Manual, sin cálculo automático.      |
| No hay datos de altas ni abandonos en el tiempo.                                 | No se puede responder "¿cuántos chicos nuevos entraron este año?" o "¿cuántos dejaron?" sin revisar hoja por hoja.     | No medido.                           |
| Entrenadores con varios clubes/escuelitas tienen la información dispersa.        | No hay una vista consolidada por club.                                                                                 | Un archivo (o más) por club.         |

**Síntesis:** el entrenador ya sabe qué quiere medir (lo hacía en Excel), pero el costo de
mantener la planilla es alto y las métricas de evolución del plantel (nuevos, abandonos) no
salen solas. El producto reemplaza la planilla con una carga rápida de asistencia y
estadísticas calculadas automáticamente.

### 1.2 Visión del producto

Una aplicación web, usable desde el celular en la cancha, donde un entrenador organiza sus
clubes y categorías, toma asistencia clase por clase y obtiene, sin fórmulas, las estadísticas
que antes armaba en Excel.

Es **ambas cosas**: un proyecto de aprendizaje (PostgreSQL y desarrollo frontend son objetivos
explícitos) y una herramienta pensada para ser útil a cualquier entrenador. Por eso el
documento prioriza que el modelo de datos y las estadísticas vivan en PostgreSQL (vistas SQL,
constraints, Row Level Security) en lugar de resolverse todo en el frontend.

Pilares:

1. **Carga rápida:** tomar asistencia de una clase en menos de un minuto desde el celular.
2. **Estadísticas sin fórmulas:** todo lo que el Excel calculaba, calculado por la base.
3. **Multi-club:** un entrenador con N clubes y N categorías por club.

### 1.3 Metas y no metas

**En el alcance (v1.0):**

- Registro e inicio de sesión del entrenador.
- ABM de clubes, categorías (por temporada) y jugadores.
- Alta y baja (abandono) de jugadores con fecha.
- Inicio de temporada: crear las categorías del año nuevo y pasar a cada jugador a su
  categoría.
- Trayectoria de cada jugador en el club (categorías por temporada y % de asistencia).
- Carga de clases por fecha y toma de asistencia por clase.
- Vista mensual por categoría (jugadores × clases), equivalente a la hoja de Excel.
- Estadísticas: jugadores por categoría mes a mes, total por club, % de nuevos (por categoría
  y total del club), abandonos, clases por mes y por año, ranking de asistencia con %.
- Landing pública y guía de uso paso a paso (US-206).
- PDF de la categoría: jugadores activos, asistencias y estadísticas (US-503, D-14).
- Pruebas de carga y observabilidad de la web y la base (US-504, US-505, D-27).
- Contacto del tutor de cada jugador (US-207) y plan escrito de cada clase (US-306).
- Después de v1.0 (v1.1): clubes compartidos entre varios entrenadores (Hito 6, D-04).
- Después de v1.1 (v1.2, Hito 7): carga rápida y ficha ampliada del jugador, apto médico con
  vencimiento, campanita de avisos, clases recurrentes, alerta de inasistencias consecutivas,
  exportar el mes a Excel y resumen del mes para WhatsApp.
- Después de v1.2 (v1.3, Hito 8): planificación con una biblioteca de ejercicios y
  periodización por mes.
- **Toda la app es gratuita** (D-43). El cobro de suscripciones queda para el futuro.

**Fuera de alcance:**

- Compartir categorías sueltas entre entrenadores (se comparte el club entero, D-04).
- Importar planillas de Excel existentes (ver D-14).
- Estado "ausente justificado" (ver D-09).
- Modo offline (ver D-15).
- App nativa móvil (se cubre con web responsive).
- Asignación automática de categoría por año de nacimiento (ver D-25).
- Cobro de suscripciones (D-43) y evaluaciones periódicas de jugadores (D-44): roadmap.
- Número de camiseta del jugador (descartado por el autor).

### 1.4 Métricas de éxito

| Métrica                                                 | Definición                                                                                            | Objetivo                                                       |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| **North Star:** clases con asistencia tomada por semana | Cantidad de clases con al menos un presente registradas en la semana, sumando todos los entrenadores. | ≥ 4 por entrenador activo (equivalente al uso real del autor). |
| Tiempo de carga de una clase                            | Desde abrir la clase hasta guardar, con 20 jugadores.                                                 | < 60 s en celular.                                             |
| Paridad con el Excel                                    | Estadísticas del Excel original reproducidas por la app.                                              | 6 de 6 (las de `CLAUDE.md`).                                   |
| Uso propio                                              | El autor deja de usar el Excel para sus categorías.                                                   | 1 temporada completa sólo con la app.                          |

---

## 2. Contexto del dominio

Básquet formativo y juvenil: un club tiene varias **categorías** (por ejemplo, por edad). Un
entrenador puede trabajar en varios clubes y escuelitas de minibásquet. Cada categoría entrena
varias veces por semana; cada entrenamiento es una **clase**. La asistencia por clase es la
unidad de dato; todo lo demás (recuentos, porcentajes, rankings) se deriva.

**Temporadas.** La temporada coincide con el año calendario. Las categorías se arman por año
de nacimiento y los años que abarca cada una cambian de una temporada a otra (ejemplo real:
U13 fue "2009", al año siguiente "2010/2011" y después "2011/2012"). Por eso cada año el
plantel de una categoría cambia casi entero y los jugadores pasan de categoría. En el Excel se
empezaba un archivo nuevo por año. En la app, cada categoría pertenece a una temporada
("U13 2026" y "U13 2027" son categorías distintas). El jugador es la misma persona en todas
las temporadas y su paso por cada categoría queda registrado como una **pertenencia**.

### 2.1 Definiciones de cálculo

Estas definiciones son la base de todas las estadísticas y se usan igual en todo el sistema.

| Concepto                                         | Definición                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mes                                              | Mes calendario (1 al último día).                                                                                                                                                                                                                                                                                                       |
| Año / temporada                                  | Año calendario (1/1 al 31/12). Cada categoría pertenece a una sola temporada.                                                                                                                                                                                                                                                           |
| **Pertenencia**                                  | Período en que un jugador estuvo en una categoría: `fecha_alta` y `fecha_baja` (nula si no se dio de baja). Su fin efectivo es `fecha_baja` o el 31/12 de la temporada de la categoría.                                                                                                                                                 |
| Jugador **activo** en la categoría C en el mes M | Tiene una pertenencia en C con `fecha_alta ≤ último día de M` y fin efectivo `≥ primer día de M`.                                                                                                                                                                                                                                       |
| Jugador **activo** en el club en el mes M        | Activo en al menos una categoría del club en M. Se cuenta **una vez** aunque esté en dos categorías.                                                                                                                                                                                                                                    |
| Jugador **nuevo** en el mes M                    | La `fecha_alta` de su **primera pertenencia en el club** (en cualquier categoría y temporada) cae dentro de M. Pasar de categoría o volver después de una baja **no** lo hace nuevo. En una categoría, es nuevo si esa primera pertenencia es en esa categoría. Una **prueba no continuada** no es nuevo (D-29).                        |
| Jugador **en prueba** (US-305)                   | Entró al club con la marca "Viene a probar" y todavía no fue a `N` clases, con `N` = `trial_sessions` del club. Cuentan las clases a las que **fue**, en cualquier categoría del club; las ausencias no suman. Al llegar a `N` presentes queda **confirmado**. Sus primeras `N` presencias son clases **de prueba** ("P" en la grilla). |
| **Prueba no continuada** en el mes M             | Una baja con fecha dentro de M de un jugador que todavía estaba en prueba. **No** es abandono.                                                                                                                                                                                                                                          |
| **% de nuevos** en M                             | nuevos en M ÷ activos en M × 100.                                                                                                                                                                                                                                                                                                       |
| **Abandono** en el mes M                         | Una pertenencia con `fecha_baja` dentro de M. La baja la marca el entrenador. Terminar la temporada sin pasar a otra categoría **no** es abandono. Una baja durante la prueba tampoco: es una prueba no continuada (D-29).                                                                                                              |
| **Clases** del período                           | Clases **dadas** con fecha dentro del período: no son futuras y tienen al menos un presente. Las demás están "sin cargar" y no cuentan (D-45).                                                                                                                                                                                          |
| **% de asistencia** de un jugador en un período  | presentes ÷ clases del período en las que el jugador estaba activo (fecha dentro de alguna de sus pertenencias en esa categoría) × 100. Si el divisor es 0, no se muestra porcentaje.                                                                                                                                                   |

---

## 3. Perfiles de usuario

| Perfil                | Rol y contexto                                                                       | Objetivo principal                                          | Problema actual                                        |
| --------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------- | ------------------------------------------------------ |
| Entrenador de un club | Dirige 1 club con varias categorías (caso del autor: 4 categorías).                  | Tomar asistencia rápido y tener ranking y recuentos al día. | Mantener una hoja de Excel por categoría con fórmulas. |
| Entrenador multi-club | Dirige varios clubes y/o escuelitas de minibásquet, con 1 o más categorías cada uno. | Ver cada club por separado sin mezclar planteles.           | Información dispersa en varios archivos.               |

Hay **un solo rol** en el sistema: el entrenador. Cada entrenador ve sólo sus datos.

**Perfil ampliado (usuario principal).** El autor entrena básquet formativo y juvenil en un
club con 4 categorías. En cada clase sabe quién vino; después pasaba esa información a una
hoja de Excel por categoría, con una columna por clase, y mantenía recuentos mensuales,
anuales y un ranking de asistencia. Quiere hacer lo mismo desde el celular, al terminar o
durante la clase, sin mantener fórmulas.

---

## 4. Arquitectura de datos

### 4.1 Entidades principales

| Entidad                 | Campos principales                                                                                                                                                              | Notas                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `auth.users` (Supabase) | `id`, `email`                                                                                                                                                                   | El entrenador. No se crea tabla de perfil propia en v1.                                                        |
| `clubs`                 | `id`, `coach_id → auth.users`, `name`, `trial_sessions` (smallint, 0 = sin prueba), `created_at`                                                                                | `trial_sessions` lo agrega US-305.                                                                             |
| `categories`            | `id`, `club_id → clubs`, `name`, `season_year` (smallint), `created_at`                                                                                                         | Una categoría de **una** temporada ("U13 2026").                                                               |
| `players`               | `id`, `club_id → clubs`, `first_name`, `last_name`, `birth_year` (smallint, nullable), `started_on_trial` (boolean), `guardian_name`, `guardian_phone` (nullable), `created_at` | La **persona**. Es la misma en todas las temporadas. `started_on_trial` lo agrega US-305; el contacto, US-207. |
| `category_players`      | `id`, `category_id → categories`, `player_id → players`, `joined_on`, `left_on` (nullable), `created_at`                                                                        | **Pertenencia**: `joined_on` = alta, `left_on` = baja.                                                         |
| `sessions`              | `id`, `category_id → categories`, `held_on` (date), `plan` (text, nullable), `created_at`                                                                                       | Una clase. `plan` lo agrega US-306.                                                                            |
| `club_members`          | `club_id → clubs`, `user_id → auth.users`, `role` (`owner` / `coach`), PK compuesta                                                                                             | Quién tiene acceso a un club (Hito 6).                                                                         |
| `club_invites`          | `id`, `club_id → clubs`, `token`, `role`, `expires_at`, `created_by`                                                                                                            | Invitación de un solo uso (Hito 6).                                                                            |
| `attendances`           | `session_id → sessions`, `player_id → players`, PK compuesta                                                                                                                    | Existe una fila sólo si el jugador estuvo **presente**.                                                        |
| `exercises`             | `id`, `source_id` (id en el repo de ejercicios), `name`, `fundamentals` (text[]), `minutes`, `description`                                                                      | Biblioteca de ejercicios (Hito 8). Campos finales según el JSON del autor (ADR-05).                            |
| `session_exercises`     | `session_id → sessions`, `exercise_id → exercises`, `position`, `minutes`                                                                                                       | Ejercicios de una clase, en orden (Hito 8).                                                                    |
| `category_month_goals`  | `category_id → categories`, `month` (date, día 1), `goal` (text), PK compuesta                                                                                                  | Objetivo del mes de una categoría: periodización (Hito 8).                                                     |

Columnas que agrega el Hito 7: `players.medical_cleared_until` (date, nullable; US-702),
`categories.training_days` (smallint[], días de la semana; US-704) y
`clubs.absence_alert_sessions` (smallint, 0 = sin alerta; US-705). Los datos de la ficha
ampliada (US-701) se definen con el autor (D-38).

Relaciones:

```mermaid
erDiagram
    AUTH_USERS ||--o{ CLUBS : dirige
    CLUBS ||--o{ CATEGORIES : tiene
    CLUBS ||--o{ PLAYERS : tiene
    CATEGORIES ||--o{ CATEGORY_PLAYERS : agrupa
    PLAYERS ||--o{ CATEGORY_PLAYERS : pertenece
    CATEGORIES ||--o{ SESSIONS : programa
    SESSIONS ||--o{ ATTENDANCES : registra
    PLAYERS ||--o{ ATTENDANCES : asiste
```

Ejemplo: Juan entra al club en marzo de 2025 a U13. En 2026 pasa a U15. Deja en mayo de 2026 y
vuelve en septiembre.

| player | category | joined_on  | left_on    | Qué cuenta                                   |
| ------ | -------- | ---------- | ---------- | -------------------------------------------- |
| Juan   | U13 2025 | 2025-03-03 | —          | Nuevo en marzo 2025 (primera vez en el club) |
| Juan   | U15 2026 | 2026-03-02 | 2026-05-15 | No es nuevo; abandono en mayo 2026           |
| Juan   | U15 2026 | 2026-09-07 | —          | No es nuevo (ya tenía historial)             |

### 4.2 Reglas de integridad

- `clubs`: `unique(coach_id, name)`; `name` no vacío.
- `categories`: `unique(club_id, name, season_year)`; borrado en cascada desde `clubs`.
- `players`: `birth_year` entre 1900 y el año actual (si existe); borrado en cascada desde
  `clubs`.
- `category_players`: `check (left_on is null or left_on >= joined_on)`; `joined_on` y
  `left_on` dentro del `season_year` de la categoría (trigger); dos pertenencias del mismo
  jugador en la misma categoría **no se superponen** (restricción de exclusión
  `exclude using gist (category_id with =, player_id with =, daterange(joined_on, left_on, '[]') with &&)`,
  requiere la extensión `btree_gist`); el jugador y la categoría son del mismo club; borrado
  en cascada desde `categories` y `players`.
- `sessions`: `unique(category_id, held_on)`; `held_on` dentro del `season_year` de la
  categoría; borrado en cascada desde `categories`.
- `attendances`: PK `(session_id, player_id)`; borrado en cascada desde `sessions` y `players`.
- Trigger `attendances_validate`: el jugador debe tener una **pertenencia en la categoría de
  la clase** que incluya la fecha de la clase.
- `sessions.plan` hasta 2000 caracteres; `players.guardian_name` hasta 80 y
  `players.guardian_phone` hasta 30 (US-207, US-306).
- Row Level Security en todas las tablas: un entrenador sólo lee/escribe filas cuyo club tiene
  `coach_id = auth.uid()` (desde el Hito 6: cuyo club lo tiene en `club_members`). Se implementa con las funciones SQL `owns_club(club_id)` y
  `owns_category(category_id)`.

### 4.3 Vistas (agregados)

Creadas en `0012_stats_views.sql` (US-401), salvo `player_seasons`, de
`0014_player_seasons.sql` (US-405), y `club_season_stats` y `held_sessions`, de
`0015_club_season_stats.sql` (US-406).

| Vista                    | Granularidad              | Contenido                                                                                           |
| ------------------------ | ------------------------- | --------------------------------------------------------------------------------------------------- |
| `category_monthly_stats` | categoría × mes           | activos (y cuántos en prueba), nuevos, % nuevos, abandonos, pruebas no continuadas, clases.         |
| `club_monthly_stats`     | club × mes                | lo mismo por club, contando **personas distintas**.                                                 |
| `player_attendance`      | jugador × clase aplicable | 1/0 presente, para calcular % en cualquier período.                                                 |
| `category_season_stats`  | categoría × temporada     | jugadores distintos, nuevos, abandonos, clases y asistencia del año. Alimenta el interanual (D-46). |
| `membership_facts`       | pertenencia               | si es nueva, si está en prueba y cuándo la completó. Base de las anteriores.                        |
| `club_season_stats`      | club × temporada          | lo mismo que `category_season_stats`, contando **personas distintas** (US-406).                     |
| `held_sessions`          | clase                     | sólo las clases dadas (D-45). Las demás vistas leen de acá.                                         |
| `player_seasons`         | pertenencia               | temporada, categoría, alta, baja, presentes y clases aplicables. Alimenta la trayectoria (D-48).    |

Las vistas se crean con `security_invoker = true` para que respeten RLS.

---

## 5. Arquitectura de software

### 5.1 Stack

Next.js (App Router) + TypeScript + Tailwind CSS en Vercel; Supabase (PostgreSQL + Auth) usando `@supabase/ssr`. **Por qué:** es el stack ya considerado en `CLAUDE.md`; Next.js es el framework con despliegue nativo en Vercel; TypeScript ayuda a aprender con errores tempranos; Tailwind evita mantener CSS a mano.

### 5.2 Capas

| Capa          | Ubicación                     | Responsabilidad                                                                                           |
| ------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------- |
| Base de datos | `supabase/migrations/`        | Tablas, constraints, triggers, RLS, vistas de estadísticas.                                               |
| Dominio       | `src/domain/`                 | Tipos y funciones puras (validaciones, cálculos de fechas de mes). Sin dependencias de Supabase ni React. |
| Datos         | `src/data/`                   | Consultas a Supabase (una función por operación) y Server Actions.                                        |
| UI            | `src/app/`, `src/components/` | Páginas, formularios, componentes. Sólo llama a `src/data/`.                                              |

```mermaid
flowchart TD
    UI[UI: app / components] --> Data[Datos: data]
    Data --> Domain[Dominio: domain]
    UI --> Domain
    Data --> DB[(Supabase / PostgreSQL)]
    UI -.->|prohibido| DB
```

Regla: la UI nunca llama a Supabase directo; el dominio no importa nada de las otras capas.

### 5.3 Patrones

- **Server Components** para lectura y **Server Actions** para escritura (sin API REST propia).
- **Repository simple:** un archivo por entidad en `src/data/` (`clubs.ts`, `players.ts`, …).
- **Cálculo en la base:** las estadísticas se resuelven en vistas SQL, no en TypeScript.

### 5.4 Qué va en cada capa (guía práctica)

- ¿Es una regla que la base puede garantizar (unicidad, fechas válidas)? → migración SQL.
- ¿Es una validación de formulario o un cálculo con fechas sin acceso a datos? → `src/domain/`.
- ¿Lee o escribe en Supabase? → `src/data/`.
- ¿Se ve en pantalla? → `src/app/` o `src/components/`.

---

## 6. Acuerdo de ingeniería y estándares

- **Principios:** dos desarrolladores; ramas cortas por historia de usuario con PR a `main`
  (autorrevisión + CI verde para mergear); migraciones SQL versionadas, nunca cambios a mano en
  la base de producción.
- **Pruebas:** Vitest para dominio (unitarias); Vitest contra Supabase local para RLS, triggers y
  vistas (integración); Playwright sólo para el flujo principal (Hito 5). Sin cobertura mínima
  obligatoria; toda regla de la sección 7 tiene al menos un test.
- **Esfuerzo:** S (1-2 días) · M (3-5 días) · L (6-10 días) · XL (>10, partir).
- **Prioridad:** Urgente (bloqueante) · Alta · Media · Baja.
- **Gestión:** el orden de trabajo es el de la sección 10; dentro de un hito, por dependencias.

---

## 7. Reglas de negocio consolidadas

- **RN-01** Cada entrenador ve y modifica sólo sus clubes y todo lo que cuelga de ellos. Desde
  el Hito 6, "sus clubes" son aquellos de los que es miembro.
- **RN-02** Un jugador es una persona del club. En cada temporada puede tener una o más
  pertenencias a categorías de esa temporada (D-10, D-24).
- **RN-03** Un jugador puede tener asistencia sólo en clases de una categoría donde tiene una
  pertenencia que incluye la fecha de la clase.
- **RN-04** Dar de baja un jugador no borra su historial; sigue contando en los meses en que
  estuvo activo.
- **RN-05** Un jugador (o una pertenencia) con asistencias registradas no se puede eliminar,
  sólo dar de baja. Sin asistencias sí se puede eliminar (para corregir errores de carga).
- **RN-06** No puede haber dos clases de la misma categoría en la misma fecha (D-11).
- **RN-07** Eliminar un club o una categoría elimina todo su contenido, previa confirmación
  escribiendo el nombre.
- **RN-08** Todas las estadísticas usan las definiciones de la sección 2.1.
- **RN-09** Un jugador es "nuevo" sólo la primera vez que entra al club. Pasar de categoría o
  volver después de una baja no lo hace nuevo (D-05, D-21).
- **RN-10** La baja (abandono) la marca el entrenador con fecha. El fin de temporada no es una
  baja (D-06).
- **RN-11** Un jugador que entra al club a prueba está en prueba hasta ir a `N` clases
  (configurable por club, en cualquier categoría del club; las ausencias no suman). Si se da de
  baja antes, es una prueba no continuada: no cuenta como nuevo ni como abandono (D-28, D-29).
- **RN-12** En un club compartido, el `owner` puede borrar el club, invitar y quitar
  miembros; el `coach` gestiona todo lo demás. Un club tiene siempre al menos un `owner`
  (D-04).
- **RN-13** Un jugador tiene apto médico sólo si su fecha de vencimiento es hoy o posterior.
  Vencido, el apto se muestra destildado y bloqueado hasta cargar una fecha nueva (D-39).
- **RN-14** Un jugador con `N` ausencias seguidas en clases de su categoría genera un aviso
  (`N` por club, 0 = sin aviso). El aviso es una sugerencia: la baja sigue siendo manual
  (RN-10, D-36).
- **RN-15** Todas las funciones son gratuitas para todos los entrenadores (D-43).

---

## 8. Requisitos No Funcionales

| Categoría      | Requisito                                                                                                                      | Objetivo                       |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| Usabilidad     | Diseño mobile-first; toda pantalla usable en 360 px de ancho.                                                                  | 100% de pantallas.             |
| Usabilidad     | Toma de asistencia con 20 jugadores.                                                                                           | < 60 s.                        |
| Rendimiento    | Carga de pantallas de estadísticas con 1 año de datos de 4 categorías.                                                         | < 2 s en 4G.                   |
| Seguridad      | RLS activo en todas las tablas; tests que verifican que un entrenador no lee datos de otro.                                    | 0 tablas sin RLS.              |
| Seguridad      | La clave `service_role` nunca llega al navegador.                                                                              | Verificado en revisión.        |
| Seguridad      | El token del repo de ejercicios vive sólo en el servidor (sin `NEXT_PUBLIC_`), de sólo lectura y limitado a ese repo (Hito 8). | Verificado en revisión.        |
| Rendimiento    | Prueba de carga k6 sobre estadísticas y toma de asistencia (US-504).                                                           | p95 < 2 s, errores < 1 %.      |
| Observabilidad | Errores de producción (servidor y navegador) registrados con contexto (US-505).                                                | 100% en Sentry.                |
| Disponibilidad | La que dan los planes de Vercel y Supabase.                                                                                    | Sin objetivo propio en v1.     |
| Accesibilidad  | Controles con etiqueta, contraste AA, operables con teclado.                                                                   | Lighthouse Accesibilidad ≥ 90. |
| Costo          | Funcionar dentro de los planes gratuitos de Vercel y Supabase.                                                                 | USD 0/mes en v1.               |

---

## 9. ADRs y registro de decisiones

### 9.1 Decisiones tomadas en este documento (a validar)

| ID   | Tema                                     | Decisión                                                                     | Estado      |
| ---- | ---------------------------------------- | ---------------------------------------------------------------------------- | ----------- |
| D-01 | Métricas de éxito                        | Sección 1.4                                                                  | A controlar |
| D-02 | Stack                                    | Next.js + TS + Tailwind en Vercel, Supabase                                  | Confirmada  |
| D-03 | NFR                                      | Mobile-first, costo 0                                                        | A controlar |
| D-04 | Clubes compartidos                       | Sí, club entero, roles `owner`/`coach`; en v1.1 (Hito 6)                     | Confirmada  |
| D-05 | Jugador nuevo                            | Primera pertenencia en el club                                               | Confirmada  |
| D-06 | Abandono                                 | Baja manual con fecha; fin de año no cuenta                                  | Confirmada  |
| D-07 | Período anual                            | Año calendario = temporada                                                   | Confirmada  |
| D-08 | Clases recurrentes                       | Sí (Hito 7): días por categoría y "Generar clases del mes"                   | A controlar |
| D-09 | Ausencias                                | Sólo se guardan presentes; sin justificados                                  | Confirmada  |
| D-10 | Jugador en varias categorías a la vez    | Sí; en el club cuenta una vez                                                | A controlar |
| D-11 | Dos clases el mismo día                  | No                                                                           | Confirmada  |
| D-12 | Idioma del código                        | Inglés en código/base, español en UI/docs                                    | A controlar |
| D-13 | Prácticas de ingeniería                  | Sección 6                                                                    | A controlar |
| D-14 | Importar/exportar Excel; exportar PDF    | PDF en v1; exportar el mes a Excel (CSV) en v1.2; importar, fuera            | A controlar |
| D-15 | Offline                                  | Fuera de v1                                                                  | A controlar |
| D-16 | Borrado                                  | RN-05 y RN-07                                                                | A controlar |
| D-17 | Autenticación                            | Email + contraseña                                                           | A controlar |
| D-18 | Ranking: período                         | Mes, año o rango, por categoría                                              | A controlar |
| D-19 | Versionado y ramas                       | Sección 13                                                                   | A controlar |
| D-20 | "% nuevos en total"                      | Total del club, no de todos los clubes                                       | A controlar |
| D-21 | Jugador que vuelve después de una baja   | Pertenencia nueva; no cuenta como nuevo                                      | Confirmada  |
| D-22 | Corregir fechas con asistencias cargadas | Se rechaza el cambio                                                         | Confirmada  |
| D-23 | Temporadas                               | `season_year` en cada categoría                                              | Confirmada  |
| D-24 | Pase de categoría                        | Persona + pertenencias (`category_players`)                                  | Confirmada  |
| D-25 | Año de nacimiento                        | Opcional, informativo; asignación manual                                     | Confirmada  |
| D-26 | Landing y guía de uso                    | `/` y `/guia` públicas, guía estática                                        | Confirmada  |
| D-27 | Pruebas de carga y observabilidad        | k6 + Grafana, Sentry, Speed Insights, pg_stat_statements; planes gratis      | Confirmada  |
| D-28 | Período de prueba                        | `N` clases presentes por club, en todas sus categorías; baja manual          | Confirmada  |
| D-29 | Prueba en las estadísticas               | Activo sí; nuevo y abandono no si deja en prueba; se cuenta aparte           | A controlar |
| D-31 | Plan de la clase                         | Texto plano con saltos de línea, hasta 2000 caracteres                       | Confirmada  |
| D-32 | Contacto del tutor                       | Uno por jugador, opcional, nombre + teléfono tal como se escribe             | A controlar |
| D-33 | Invitación a un club                     | Link de un solo uso, vence a los 7 días                                      | Confirmada  |
| D-34 | Asistencia simultánea                    | Concurrencia optimista: el segundo en guardar recibe aviso                   | A controlar |
| D-30 | Quién entra a prueba                     | Marca "Viene a probar" en el alta; por defecto sí desde una clase            | A controlar |
| D-35 | Keepalive y backup de Supabase           | GET diario a la REST API; dump semanal cifrado como artifact (90 días)       | Confirmada  |
| D-36 | Alerta de inasistencias                  | `N` ausencias seguidas por club; aviso, la baja sigue manual                 | A controlar |
| D-37 | Resumen del mes por WhatsApp             | Link `wa.me` con texto armado, sin número; sólo nombres y conteos            | A controlar |
| D-38 | Carga rápida y ficha ampliada            | Rápida: nombre, apellido y teléfono del tutor; campos de la ficha, a definir | Pendiente   |
| D-39 | Apto médico                              | Sólo se guarda el vencimiento; "tiene apto" se calcula                       | A controlar |
| D-40 | Campanita de avisos                      | Calculada al leer, sin tabla; aptos vencidos e inasistencias                 | A controlar |
| D-41 | Biblioteca de ejercicios                 | Fuente: repo privado del autor con JSON; lectura según ADR-05                | Confirmada  |
| D-42 | Periodización                            | Objetivo por categoría y mes + minutos por fundamento                        | A controlar |
| D-43 | Monetización                             | Todo gratis por ahora; cobro futuro con Mercado Pago Suscripciones           | Confirmada  |
| D-44 | Evaluaciones periódicas de jugadores     | Roadmap, no por ahora                                                        | Confirmada  |
| D-45 | Clases que cuentan ("dadas")             | No son futuras y tienen al menos un presente; el resto, "sin cargar"         | Confirmada  |
| D-46 | Interanual de una categoría              | Se compara con la del mismo nombre en el club, la temporada anterior         | A controlar |
| D-47 | "Vino a todas"                           | Presente en todas las clases dadas del mes, con 4 o más                      | A controlar |
| D-48 | Trayectoria: tramos en una categoría     | Una fila por pertenencia y, si hubo más de una, el total de la categoría     | Confirmada  |
| D-49 | Listado de personas del club             | Categorías sin baja del año, o "Sin categoría"; búsqueda en la URL (`?q=`)   | Confirmada  |

### 9.2 ADRs pendientes

| ADR    | Pregunta                                                                                                                     | Bloquea         |
| ------ | ---------------------------------------------------------------------------------------------------------------------------- | --------------- |
| ADR-05 | La biblioteca de ejercicios: ¿la app lee el repo de GitHub en cada pedido o se sincroniza a Supabase? Y el formato del JSON. | US-801 a US-803 |

### 9.3 ADRs resueltos

- **ADR-01 — Stack** (D-02). Confirmado por el autor el 2026-11-21. Next.js 16 (App Router) +
  TypeScript estricto + Tailwind 4 en Vercel; Supabase (PostgreSQL + Auth) con `@supabase/ssr`.
  Se usan las claves nuevas de Supabase (`sb_publishable_...`), por eso la variable es
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y no `ANON_KEY`.
- **ADR-02 — Nuevo, abandono, año y temporadas** (D-05, D-06, D-07, D-21, D-23, D-24, D-25).
  Confirmado por el autor el 2026-11-21. La temporada es el año calendario; las categorías se
  crean por temporada; el jugador es una persona del club con una pertenencia por cada paso
  por una categoría; "nuevo" = primera vez en el club; "abandono" = baja marcada por el
  entrenador; quien vuelve se carga con una pertenencia nueva y no cuenta como nuevo.
- **ADR-04 — PDF de la categoría** (US-503). **A controlar.** Hoja de estilos de impresión y
  "Guardar como PDF" del navegador: sin dependencias ni costo en el servidor, y usa los mismos
  componentes que la pantalla. Costo: el entrenador elige "Guardar como PDF" en la ventana de
  impresión en vez de recibir el archivo directo.
- **ADR-03 — Modelo de asistencia** (D-09, D-11, D-22). Confirmado por el autor el
  2026-12-09. Sólo se guardan los presentes (sin "ausente justificado"); una clase por
  categoría y por día; un cambio de fechas que deje asistencias fuera de una pertenencia o de
  una clase se rechaza con aviso, nunca borra asistencias.

---

## 10. Hitos → Épicas → Historias de Usuario

### Hito 1 — Fundaciones (v0.1)

- **Objetivo del hito:** proyecto desplegado en Vercel, conectado a Supabase, con login y la
  estructura de navegación vacía.
- **Épicas:** 2 · **Historias:** 3 · **Esfuerzo total estimado:** ~7 días·persona

#### Épica H1-E1: Infraestructura del proyecto

#### US-101 — Proyecto base desplegado

- **Esfuerzo:** S (2 días) · **Prioridad:** Urgente · **Dependencias:** ninguna
- **Objetivo Funcional:** tener un esqueleto que compila, se testea y se despliega solo.
- **Narrativa:** Como desarrollador, quiero un proyecto base con CI y deploy automático, para
  que cada historia siguiente se pueda probar en producción desde el primer día.
- **Detalle técnico:**
  - Next.js (App Router) + TypeScript estricto + Tailwind + ESLint + Prettier.
  - Vitest configurado con un test trivial.
  - Supabase CLI inicializado (`supabase/`), proyecto Supabase creado, variables
    `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en Vercel.
  - `src/lib/supabase/server.ts` y `client.ts` con `@supabase/ssr`.
  - GitHub Actions: lint + typecheck + test en cada PR; el job levanta Supabase local
    (`supabase start`) para que los tests de integración de los hitos siguientes corran en CI.
- **Criterios de Aceptación:**
  - AC1: `npm run lint`, `npm run typecheck` y `npm test` pasan en local y en CI.
  - AC2: un push a `main` despliega en Vercel y la URL muestra una página inicial.
  - AC3: `supabase start` levanta la base local sin errores.
- **Entidades:** ninguna.
- **Testing Mínimo:** test trivial de Vitest que valida la configuración.

#### Épica H1-E2: Acceso del entrenador

#### US-102 — Registro, inicio y cierre de sesión

- **Esfuerzo:** M (3 días) · **Prioridad:** Urgente · **Dependencias:** US-101
- **Objetivo Funcional:** que cada entrenador tenga su cuenta y sus datos queden aislados.
- **Narrativa:** Como entrenador, quiero crear una cuenta e ingresar con email y contraseña,
  para que mis planteles sean sólo míos.
- **Detalle técnico:**
  - Supabase Auth con email + contraseña y confirmación por email.
  - Páginas `/login`, `/registro`, `/recuperar` (envío de email de recuperación) y
    `/nueva-contrasena` (privada: se llega desde el link de recuperación).
  - Route Handler `/auth/confirm`: canjea el `code` (flujo PKCE de `@supabase/ssr`) con el que
    Supabase vuelve a la app desde los links de los emails, y crea la sesión. Se usan las plantillas
    de email por defecto de Supabase (personalizarlas exige SMTP propio).
  - `src/proxy.ts` (en Next 16 `middleware.ts` se renombró a `proxy.ts`): refresca la sesión y
    aplica `getAuthRedirect` (lista de rutas públicas; todo lo demás es privado).
  - Server Actions `signIn`, `signUp`, `signOut`, `requestPasswordReset`, `updatePassword`.
  - `/clubes` mínima ("Hola, email" + cerrar sesión), que US-103 reemplaza.
- **Criterios de Aceptación:**
  - AC1: un usuario nuevo se registra, confirma el email e ingresa.
  - AC2: con credenciales incorrectas se muestra un error en español sin revelar si el email
    existe.
  - AC3: sin sesión, cualquier ruta privada redirige a `/login`.
  - AC4: "Cerrar sesión" invalida la sesión y vuelve a `/login`.
  - AC5: se puede pedir el email de recuperación y definir una contraseña nueva.
- **Reglas de Negocio:** RN-01 (base del aislamiento).
- **Entidades:** `auth.users`.
- **Testing Mínimo:** unitario de la lógica de redirección (`getAuthRedirect`); prueba manual del
  flujo completo documentada en el PR (`docs/pruebas/us-102.md`).

#### US-103 — Estructura de navegación privada

- **Esfuerzo:** S (2 días) · **Prioridad:** Alta · **Dependencias:** US-102
- **Objetivo Funcional:** un marco común para todas las pantallas privadas.
- **Narrativa:** Como entrenador, quiero una navegación clara desde el celular, para moverme
  entre clubes y categorías sin perderme.
- **Detalle técnico:**
  - Layout `src/app/(app)/layout.tsx` con encabezado (nombre de la app, email, cerrar sesión).
  - Componente `Breadcrumbs` (Clubes › Club › Categoría › …) que recibe los tramos por props.
  - Componentes base reutilizables: `Button`, `Input`, `ConfirmDialog`, `EmptyState`.
  - Página `/clubes` con el `EmptyState` "Todavía no tenés clubes" (el listado real llega en
    US-201).
- **Criterios de Aceptación:**
  - AC1: tras iniciar sesión, el entrenador llega a `/clubes`.
  - AC2: el layout se ve correctamente en 360 px de ancho.
  - AC3: `ConfirmDialog` admite modo "escribir el nombre para confirmar" (usado por RN-07).
- **Entidades:** ninguna.
- **Testing Mínimo:** test de componente de `ConfirmDialog` (botón deshabilitado hasta escribir
  el nombre exacto).

---

### Hito 2 — Estructura del entrenador (v0.2)

- **Objetivo del hito:** el entrenador carga sus clubes, categorías y jugadores, y puede
  pasar de una temporada a la siguiente.
- **Épicas:** 3 · **Historias:** 7 · **Esfuerzo total estimado:** ~17 días·persona

#### Épica H2-E1: Clubes y categorías

#### US-201 — Gestionar clubes

- **Esfuerzo:** S (2 días) · **Prioridad:** Urgente · **Dependencias:** US-103
- **Objetivo Funcional:** representar cada club o escuelita donde trabaja el entrenador.
- **Narrativa:** Como entrenador, quiero crear, renombrar y eliminar mis clubes, para organizar
  mis categorías por institución.
- **Detalle técnico:**
  - Migración: tabla `clubs` con RLS (`coach_id = auth.uid()`), `unique(coach_id, name)`.
  - `src/data/clubs.ts`: `listClubs`, `createClub`, `renameClub`, `deleteClub`.
  - `src/domain/names.ts`: `normalizeName` (trim, espacios simples, no vacío, máx. 80).
  - `/clubes` lista los clubes; cada uno enlaza a `/clubes/[clubId]`.
- **Criterios de Aceptación:**
  - AC1: crear un club lo muestra en el listado.
  - AC2: un nombre repetido (para el mismo entrenador) muestra "Ya tenés un club con ese
    nombre".
  - AC3: eliminar pide escribir el nombre (RN-07) y borra el club.
  - AC4: un entrenador no ve los clubes de otro.
- **Reglas de Negocio:** RN-01, RN-07.
- **Entidades:** `clubs`.
- **Testing Mínimo:** unitario de `normalizeName`; integración RLS: usuario B no puede leer ni
  modificar un club de A.

#### US-202 — Gestionar categorías de un club

- **Esfuerzo:** S (2 días) · **Prioridad:** Urgente · **Dependencias:** US-201
- **Objetivo Funcional:** representar cada grupo de entrenamiento de una temporada dentro de
  un club.
- **Narrativa:** Como entrenador, quiero crear, renombrar y eliminar categorías de una
  temporada dentro de un club, para llevar la asistencia de cada grupo por separado.
- **Detalle técnico:**
  - Migración: tabla `categories` con `season_year` (cascada desde `clubs`,
    `unique(club_id, name, season_year)`), funciones SQL `owns_club(club_id)` y
    `owns_category(category_id)` y políticas RLS que las usan.
  - `src/data/categories.ts`: `listCategories(clubId, seasonYear)`, `createCategory`,
    `renameCategory`, `deleteCategory`.
  - `/clubes/[clubId]` lista las categorías de la temporada elegida (selector de año, por
    defecto el actual); cada una enlaza a `/clubes/[clubId]/categorias/[categoryId]`.
  - Layout de la categoría con pestañas Grilla · Jugadores · Clases · Estadísticas; cada
    pestaña muestra `EmptyState` hasta que su historia la completa (US-303, US-203, US-301,
    US-402).
- **Criterios de Aceptación:**
  - AC1: crear, renombrar y eliminar (con confirmación por nombre) funcionan.
  - AC2: nombre repetido en el mismo club y la misma temporada se rechaza; en otra temporada
    u otro club se permite.
  - AC3: eliminar un club elimina sus categorías.
  - AC4: cambiar el selector de temporada muestra sólo las categorías de ese año.
- **Reglas de Negocio:** RN-01, RN-07.
- **Entidades:** `categories`.
- **Testing Mínimo:** integración: cascada club → categorías; RLS sobre categorías.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0003_categories.sql
  src/data/categories.ts
  src/data/categories-actions.ts
  src/domain/season.ts
  src/app/(app)/clubes/[clubId]/categorias/[categoryId]/layout.tsx
  src/app/(app)/clubes/[clubId]/categorias/[categoryId]/page.tsx
  src/app/(app)/clubes/[clubId]/categorias/[categoryId]/{jugadores,clases,estadisticas}/page.tsx
  tests/db/categories.test.sql
  tests/integration/categories.test.ts
  ```

#### Épica H2-E2: Jugadores

#### US-203 — Alta y edición de jugadores

- **Esfuerzo:** M (5 días) · **Prioridad:** Urgente · **Dependencias:** US-202
- **Objetivo Funcional:** tener el plantel de cada categoría con su fecha de alta, sin
  duplicar personas entre temporadas.
- **Narrativa:** Como entrenador, quiero agregar jugadores a una categoría con su fecha de
  alta y corregir sus datos, para saber quién forma parte del plantel y desde cuándo.
- **Detalle técnico:**
  - Migración: tablas `players` (cascada desde `clubs`, RLS con `owns_club`) y
    `category_players` (cascada desde `categories` y `players`, RLS con `owns_category`,
    restricción de exclusión de la sección 4.2, trigger de fechas dentro de la temporada).
  - `src/data/players.ts`: `listPlayers(categoryId, { includeInactive })` (vía
    `category_players`), `createPlayer` (crea persona + pertenencia), `addExistingPlayer`
    (pertenencia nueva para una persona que ya está en el club), `updatePlayer`,
    `deletePlayer`.
  - Componente `PlayerForm` (nombre, apellido, año de nacimiento opcional, fecha de alta; por
    defecto hoy). Antes de crear, busca personas del club con el mismo nombre y apellido y
    ofrece "¿Es este jugador?" para no duplicarlo. Se reutiliza en US-302.
  - Pestaña "Jugadores" de la categoría: listado ordenado por apellido, con año de nacimiento.
  - Eliminar sólo si no tiene asistencias (RN-05). En esta historia todavía no existe la tabla
    de asistencias, así que la regla se agrega en US-304.
- **Criterios de Aceptación:**
  - AC1: se agrega un jugador con nombre, apellido, año de nacimiento (opcional) y fecha de
    alta.
  - AC2: se edita nombre, apellido, año de nacimiento y fecha de alta.
  - AC3: el listado muestra sólo activos por defecto, con opción "mostrar dados de baja".
  - AC4: se puede eliminar un jugador (con confirmación simple).
  - AC5: una fecha de alta fuera de la temporada de la categoría se rechaza.
  - AC6: si ya existe en el club alguien con el mismo nombre y apellido, se ofrece reutilizarlo.
- **Reglas de Negocio:** RN-02; D-24, D-25.
- **Entidades:** `players`, `category_players`.
- **Testing Mínimo:** unitario de validación del formulario; integración de RLS sobre
  `players` y `category_players`; integración: la restricción de exclusión rechaza dos
  pertenencias superpuestas en la misma categoría.

#### US-204 — Baja (abandono) y reactivación de jugadores

- **Esfuerzo:** S (2 días) · **Prioridad:** Alta · **Dependencias:** US-203
- **Objetivo Funcional:** registrar abandonos con fecha, que alimentan la estadística de
  abandonos.
- **Narrativa:** Como entrenador, quiero dar de baja a un jugador que dejó, indicando la
  fecha, y volver a cargarlo si regresa, para que no aparezca en las clases mientras no
  viene pero conserve su historial.
- **Detalle técnico:**
  - `src/data/players.ts`: `markLeft(categoryPlayerId, leftOn)` (cierra la pertenencia) y
    `rejoin(playerId, categoryId, joinedOn)` (pertenencia nueva; es `addExistingPlayer` de
    US-203).
  - Acciones "Dar de baja" (pide fecha, por defecto hoy) y "Volver a cargar" en el listado de
    dados de baja.
- **Criterios de Aceptación:**
  - AC1: dar de baja con fecha anterior a la de alta se rechaza (constraint de la base).
  - AC2: el jugador dado de baja deja de aparecer en el listado por defecto.
  - AC3: volver a cargarlo crea una pertenencia nueva desde la fecha indicada; el período de
    baja queda como hueco (no tiene clases aplicables).
  - AC4: un jugador que vuelve **no** cuenta como nuevo (RN-09).
- **Reglas de Negocio:** RN-04, RN-09, RN-10; D-06, D-21.
- **Entidades:** `category_players`.
- **Testing Mínimo:** integración: el check `left_on >= joined_on` rechaza fechas inválidas;
  volver a cargar con fecha anterior a la baja se rechaza (superposición).
- **Archivos a crear:** sin archivos nuevos (amplía `src/data/players.ts` y la página de
  jugadores).

> ✅ **Confirmada** (D-21) — **Pregunta:** si un jugador vuelve después de una baja (meses o
> años después), ¿es "nuevo" de nuevo? **Decisión:** no; se lo vuelve a cargar con una
> pertenencia nueva y, como ya tiene historial en el club, no cuenta como nuevo. **Por qué:**
> "nuevo" significa primera vez en el club (D-05). La baja anterior sigue contando como
> abandono en su mes.

#### US-205 — Inicio de temporada

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-204
- **Objetivo Funcional:** arrancar el año nuevo sin cargar todo de cero (el equivalente a
  "empezar un Excel nuevo", pero conservando a las personas).
- **Narrativa:** Como entrenador, quiero crear las categorías del año nuevo a partir de las
  del año anterior y pasar a cada jugador a su nueva categoría, para empezar la temporada en
  minutos.
- **Detalle técnico:**
  - `src/data/seasons.ts`: `copyCategories(clubId, fromYear, toYear)` (mismos nombres, año
    nuevo; omite los que ya existen) y `assignPlayers(toYear, [{ playerId, categoryId }], joinedOn)`
    (crea las pertenencias en una transacción vía función SQL).
  - Página `/clubes/[clubId]/temporada/[year]`: lista de jugadores activos al cierre de la
    temporada anterior, con su categoría anterior y su año de nacimiento; para cada uno, un
    selector "Categoría nueva" o "No sigue". La asignación es **manual** (D-25).
  - Fecha de alta de las pertenencias nuevas: la elige el entrenador (por defecto, la de la
    primera clase del año o hoy).
- **Criterios de Aceptación:**
  - AC1: copiar categorías crea las del año nuevo con los mismos nombres.
  - AC2: los jugadores asignados aparecen en su categoría nueva y **no** cuentan como nuevos.
  - AC3: "No sigue" no crea pertenencia y **no** cuenta como abandono (RN-10).
  - AC4: las categorías y estadísticas del año anterior no cambian.
- **Reglas de Negocio:** RN-09, RN-10; D-23, D-24, D-25.
- **Entidades:** `categories`, `category_players`.
- **Testing Mínimo:** integración: copia de categorías y asignación; las estadísticas del año
  anterior quedan iguales.

> ✅ **Confirmada** (D-25) — **Pregunta:** ¿se guarda el año de nacimiento para asignar la
> categoría automáticamente? **Decisión:** se guarda `birth_year` como dato opcional e
> informativo (ayuda a decidir el pase), pero la asignación de categoría la hace el entrenador
> a mano. **Por qué:** los años de cada categoría cambian de forma irregular entre temporadas;
> la sugerencia automática queda en el roadmap.

#### US-207 — Contacto del tutor del jugador

- **Esfuerzo:** S (2 días) · **Prioridad:** Media · **Dependencias:** US-203
- **Objetivo Funcional:** tener a mano a quién llamar por un chico (lesión, suspensión de
  clase).
- **Narrativa:** Como entrenador, quiero guardar el teléfono del padre, madre o tutor de cada
  jugador, para poder avisarle algo rápido desde el celular.
- **Detalle técnico:**
  - Migración: `players.guardian_name text` y `players.guardian_phone text`, ambos opcionales
    (`null` = sin dato), con `check` de largo máximo (80 y 30). En `players` y no en la
    pertenencia: el tutor es el mismo en todas las categorías y temporadas.
  - `src/domain/players.ts`: `parsePlayerInput` suma los dos campos. Vacío → `null`; el
    teléfono acepta sólo dígitos, espacios, `+`, `-` y paréntesis, con al menos 6 dígitos. Se
    guarda como lo escribió el entrenador (D-32).
  - `PlayerForm`: campos "Contacto (ej.: Mamá – Laura)" y "Teléfono del contacto", ambos
    opcionales.
  - Página del jugador: el teléfono como link `tel:` (en el celular, tocarlo llama).
- **Criterios de Aceptación:**
  - AC1: se puede dar de alta y editar un jugador con o sin contacto.
  - AC2: un teléfono con letras o con menos de 6 dígitos se rechaza con un mensaje claro.
  - AC3: en la página del jugador, tocar el teléfono abre el marcador del celular.
  - AC4: el contacto es el mismo en todas las categorías del jugador.
- **Reglas de Negocio:** RN-01, RN-12; D-32.
- **Entidades:** `players`.
- **Testing Mínimo:** unitario de la validación del teléfono (vacío, válido con `+54`, con
  letras, demasiado corto); pgTAP de los `check`.

> ⚠️ **Esto tiene que controlarse** (D-32) — **Pregunta:** ¿cómo se guarda el contacto?
> **Decisión:** un solo contacto por jugador (nombre libre + teléfono), opcional, tal como lo
> escribe el entrenador. **Por qué:** alcanza para llamar; varios contactos con parentesco
> serían una tabla aparte, y normalizar a formato internacional sólo hace falta para un botón
> de WhatsApp (roadmap). **Datos personales:** es un dato de un adulto vinculado a un menor
> (Ley 25.326): se guarda sólo si el entrenador lo carga, lo protege RLS y no se exporta en el
> PDF (US-503).

#### Épica H2-E3: Bienvenida y ayuda

#### US-206 — Landing y guía de uso

- **Esfuerzo:** S (1 día) · **Prioridad:** Media · **Dependencias:** US-205
- **Objetivo Funcional:** que un entrenador que llega por primera vez entienda para qué sirve
  la app y en qué orden se usa.
- **Narrativa:** Como entrenador nuevo, quiero una página de bienvenida y una guía paso a paso,
  para saber por dónde empezar sin que nadie me explique.
- **Detalle técnico:**
  - `/` deja de redirigir: es una landing pública con el fin de la app y botones según la
    sesión ("Crear cuenta" / "Ingresar" o "Ir a mis clubes").
  - `/guia`: página pública y estática con los pasos club → categorías → jugadores → bajas →
    inicio de temporada. Link a la guía en la landing, en el header privado y en las páginas
    de acceso.
  - `getAuthRedirect`: `/` y `/guia` pasan con o sin sesión (D-26).
  - La guía muestra sólo lo que ya funciona: US-301 y US-302 suman su paso al terminar.
- **Criterios de Aceptación:**
  - AC1: sin sesión, `/` muestra la landing con "Crear cuenta" e "Ingresar".
  - AC2: con sesión, `/` muestra "Ir a mis clubes".
  - AC3: `/guia` se ve con y sin sesión, y se llega desde todas las pantallas.
- **Entidades:** ninguna.
- **Testing Mínimo:** unitario de `getAuthRedirect` para `/` y `/guia`.

---

### Hito 3 — Clases y asistencia (v0.3)

- **Objetivo del hito:** reemplazar la hoja de Excel: cargar clases, tomar asistencia y ver
  la grilla mensual.
- **Épicas:** 3 · **Historias:** 7 · **Esfuerzo total estimado:** ~18 días·persona

#### Épica H3-E1: Clases

#### US-301 — Gestionar clases del mes

- **Esfuerzo:** M (3 días) · **Prioridad:** Urgente · **Dependencias:** US-202
- **Objetivo Funcional:** registrar qué días hubo clase en cada categoría.
- **Narrativa:** Como entrenador, quiero agregar, cambiar la fecha y eliminar las clases de un
  mes, para tener el calendario real de entrenamientos.
- **Detalle técnico:**
  - Migración: tabla `sessions` (cascada desde `categories`, `unique(category_id, held_on)`,
    `held_on` dentro del `season_year` de la categoría, RLS).
  - `src/data/sessions.ts`: `listSessions(categoryId, month)`, `createSession`,
    `updateSessionDate`, `deleteSession`.
  - `src/domain/months.ts`: `monthRange(yyyyMm)`, `previousMonth`, `nextMonth`.
  - Componente `MonthPicker` (mes anterior / siguiente). Se reutiliza en US-303 y Hito 4.
  - Pestaña "Clases" de la categoría: lista de fechas del mes seleccionado.
  - Sumar a `/guia` el paso "Planificar las clases del mes" (US-206).
- **Criterios de Aceptación:**
  - AC1: se agrega una clase eligiendo la fecha (por defecto hoy).
  - AC2: una fecha repetida en la misma categoría muestra "Ya hay una clase ese día".
  - AC3: se puede cambiar la fecha y eliminar (con confirmación simple).
  - AC4: el listado se filtra por mes con `MonthPicker`, limitado a los meses de la temporada
    de la categoría.
  - AC5: una fecha fuera de la temporada de la categoría se rechaza.
- **Reglas de Negocio:** RN-06; D-08, D-23.
- **Entidades:** `sessions`.
- **Testing Mínimo:** unitario de `monthRange` (incluye febrero bisiesto y diciembre);
  integración del `unique`.

> ⚠️ **Esto tiene que controlarse** (D-08) — **Pregunta:** ¿las clases se generan solas según
> los días de entrenamiento? **Decisión:** no; se cargan una por una. **Por qué:** `CLAUDE.md`
> dice "se agregan las clases del mes"; generar calendarios requiere manejar feriados y
> suspensiones. Queda en roadmap.

#### Épica H3-E2: Asistencia

#### US-302 — Tomar asistencia de una clase

- **Esfuerzo:** M (4 días) · **Prioridad:** Urgente · **Dependencias:** US-301, US-203
- **Objetivo Funcional:** registrar quién vino, quién faltó y quién empezó nuevo en una clase.
- **Narrativa:** Como entrenador, quiero marcar en el celular quién vino a la clase y agregar
  ahí mismo a un chico nuevo, para cargar la asistencia en la cancha.
- **Detalle técnico:**
  - Migración: tabla `attendances` (PK compuesta, cascadas, RLS) y trigger
    `attendances_validate` (el jugador tiene una pertenencia en la categoría de la clase que
    incluye la fecha).
  - `src/data/attendances.ts`: `getSessionAttendance(sessionId)` (jugadores con pertenencia
    activa en la fecha + presente sí/no), `saveSessionAttendance(sessionId, presentPlayerIds[])`
    (reemplaza el conjunto en una transacción vía función SQL `set_session_attendance`).
  - Página `/clases/[sessionId]`: lista de jugadores activos en la fecha con un toggle
    grande por jugador, contador "X de Y presentes", botón Guardar.
  - Botón "Agregar jugador" que abre `PlayerForm` (US-203) con fecha de alta = fecha de la
    clase; al guardarse aparece marcado presente. Si la persona ya existe en el club, se le
    crea sólo la pertenencia (no cuenta como nuevo).
  - Sumar a `/guia` el paso "Tomar asistencia" (US-206).
- **Criterios de Aceptación:**
  - AC1: la lista muestra sólo jugadores activos en la fecha de la clase.
  - AC2: guardar registra presentes; los no marcados quedan como ausentes (D-09).
  - AC3: reabrir la clase muestra lo guardado y permite corregirlo.
  - AC4: un jugador agregado desde la clase queda con alta en esa fecha y presente.
  - AC5: con 20 jugadores, la carga completa lleva menos de 60 s en un celular (NFR).
- **Reglas de Negocio:** RN-03, RN-09; D-05, D-09.
- **Entidades:** `attendances`, `players`, `category_players`, `sessions`.
- **Testing Mínimo:** integración: trigger rechaza jugador sin pertenencia en la categoría y
  fecha fuera de su pertenencia; `set_session_attendance` reemplaza el conjunto.

#### US-303 — Grilla mensual de la categoría

- **Esfuerzo:** M (4 días) · **Prioridad:** Alta · **Dependencias:** US-302
- **Objetivo Funcional:** ver el mes completo como en la hoja de Excel.
- **Narrativa:** Como entrenador, quiero ver el listado de jugadores del mes con una columna
  por clase, para revisar de un vistazo quién vino a qué.
- **Detalle técnico:**
  - `src/data/attendances.ts`: `getMonthGrid(categoryId, month)` → jugadores activos en el
    mes, clases del mes, presentes.
  - Página principal de la categoría (`/categorias/[categoryId]`): tabla jugadores × clases
    con ✓/–, columna de presentes del mes, marca "Nuevo" para quien entró al club en el mes
    (RN-09) y "Baja" para quien tiene baja en el mes. Celdas fuera de las pertenencias del
    jugador se muestran vacías (no aplica).
  - Encabezado de cada clase enlaza a su toma de asistencia (US-302). La grilla es de sólo
    lectura.
  - Primera columna fija y scroll horizontal en celular. Usa `MonthPicker`.
- **Criterios de Aceptación:**
  - AC1: la grilla coincide con lo cargado en cada clase del mes.
  - AC2: los jugadores nuevos y dados de baja del mes tienen su marca.
  - AC3: tocar el encabezado de una clase abre su toma de asistencia.
  - AC4: es usable en 360 px (primera columna fija).
- **Reglas de Negocio:** RN-08 (definición de activo, nuevo y abandono).
- **Entidades:** `players`, `category_players`, `sessions`, `attendances`.
- **Testing Mínimo:** unitario de la función que arma la matriz a partir de las tres listas
  (`src/domain/grid.ts`).
- **Archivos a crear:**

  ```txt
  src/domain/grid.ts
  src/components/MonthGrid.tsx
  src/app/(app)/clubes/[clubId]/categorias/[categoryId]/page.tsx (actualizar)
  tests/domain/grid.test.ts
  ```

#### US-304 — Proteger la asistencia ante cambios de jugadores y clases

- **Esfuerzo:** S (2 días) · **Prioridad:** Alta · **Dependencias:** US-302
- **Objetivo Funcional:** que editar o borrar jugadores y clases no deje asistencias
  inconsistentes ni pierda historial.
- **Narrativa:** Como entrenador, quiero que la app me avise si una corrección rompería la
  asistencia ya cargada, para no perder ni falsear datos.
- **Detalle técnico:**
  - Migración: triggers en `players` y `category_players` que impiden borrar un jugador o una
    pertenencia con asistencias (RN-05) y que rechazan cambiar `joined_on`/`left_on` de una
    pertenencia si deja asistencias fuera de ella (RN-03).
  - Trigger en `sessions` al cambiar `held_on`: rechaza si algún presente queda fuera de su
    período.
  - `deletePlayer`, `updatePlayer`, `markLeft` y `updateSessionDate` traducen el error a
    mensajes en español ("Tiene asistencias: dalo de baja", "Hay asistencias fuera de esas
    fechas").
- **Criterios de Aceptación:**
  - AC1: borrar un jugador con asistencias se rechaza con el mensaje indicado; sin asistencias
    se borra.
  - AC2: dar de baja con fecha anterior a su última asistencia se rechaza.
  - AC3: mover una clase a una fecha en la que algún presente no estaba activo se rechaza.
- **Reglas de Negocio:** RN-03, RN-05.
- **Entidades:** `players`, `category_players`, `sessions`, `attendances`.
- **Testing Mínimo:** integración: un test por cada AC.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0009_attendance_integrity.sql
  tests/integration/attendance-integrity.test.ts
  ```

> ⚠️ **Esto tiene que controlarse** (D-22) — **Pregunta:** ¿qué pasa con las asistencias si se
> corrigen fechas de un jugador o de una clase? **Decisión:** se rechaza el cambio y se avisa;
> no se borran asistencias automáticamente. **Por qué:** el historial de asistencia es el dato
> más valioso (nivel Crítico en sección 12); borrarlo en silencio sería peor que pedir una
> corrección manual.

#### US-305 — Jugadores en prueba

- **Esfuerzo:** M (3 días) · **Prioridad:** Media · **Dependencias:** US-204, US-302, US-303
- **Objetivo Funcional:** distinguir a los chicos que vienen a probar de los que ya forman
  parte del plantel, sin ensuciar las estadísticas de nuevos y abandonos.
- **Narrativa:** Como entrenador, quiero que un chico nuevo quede "en prueba" hasta que venga
  a una cantidad de clases que defino para el club, para saber quién está probando y que los
  que no siguen no cuenten como abandono.
- **Detalle técnico:**
  - Migración: `clubs.trial_sessions smallint not null default 0` (0 = el club no usa prueba;
    `check` entre 0 y 20) y `players.started_on_trial boolean not null default false` (D-30).
    Grants y RLS no cambian.
  - Configuración del club: campo "Clases de prueba" en la página del club, junto a renombrar.
  - `PlayerForm`: casilla "Viene a probar". Marcada por defecto al agregar desde una clase
    (US-302); desmarcada en el plantel. El inicio de temporada (US-205) no crea personas, así
    que no la usa.
  - `src/domain/trial.ts`: `trialStatus(attendedDates[], trialSessions)` → en prueba
    (`k` de `N`) o confirmado, y cuáles de las fechas son de prueba. Función pura: el estado
    se **calcula**, no se guarda, así cambiar `N` recalcula todo (incluso hacia atrás).
  - `src/data/trial.ts`: presencias del jugador en todas las categorías del club, ordenadas
    por fecha.
  - Plantel (US-203) y toma de asistencia (US-302): marca "En prueba · k de N".
  - Grilla (US-303): las primeras `N` presencias de un jugador en prueba se muestran como "P"
    en vez de ✓; siguen contando como presentes.
  - Dar de baja (US-204) a alguien en prueba avisa: "Está en prueba: no cuenta como abandono".
    La baja sigue siendo manual (RN-10).
  - Sumar a `/guia` cómo configurar y usar la prueba (US-206).
- **Criterios de Aceptación:**
  - AC1: el club define `N`; con `N` = 0 nadie está en prueba y nada cambia.
  - AC2: un jugador dado de alta con "Viene a probar" queda en prueba hasta su `N`-ésima
    presencia en cualquier categoría del club; las ausencias no suman.
  - AC3: en la grilla, sus primeras `N` presencias se ven como "P".
  - AC4: al llegar a `N` presencias deja de mostrarse "En prueba".
  - AC5: una baja durante la prueba se cuenta como prueba no continuada, no como abandono ni
    como nuevo (la regla la implementa US-401 con la sección 2.1).
  - AC6: cambiar `N` recalcula el estado de todos los jugadores del club.
- **Reglas de Negocio:** RN-09, RN-10, RN-11; D-28, D-29, D-30.
- **Entidades:** `clubs`, `players`, `attendances`, `sessions`, `category_players`.
- **Testing Mínimo:** unitario de `trialStatus` (sin prueba, en prueba, justo `N`, ausencias
  intercaladas, presencias en dos categorías el mismo día); pgTAP del `check` de
  `trial_sessions`.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0010_trial.sql
  src/domain/trial.ts
  src/data/trial.ts
  src/components/PlayerForm.tsx (actualizar)
  src/app/(app)/clubes/[clubId]/page.tsx (actualizar)
  tests/domain/trial.test.ts
  tests/db/trial.test.sql
  ```

> ⚠️ **Esto tiene que controlarse** (D-29) — **Pregunta:** ¿cómo cuenta un jugador en prueba en
> las estadísticas? **Decisión:** la prueba **no borra nada, sólo reclasifica altas y bajas**.
> Mientras está en la grilla cuenta como activo, y sus presencias "P" cuentan para la
> asistencia y el ranking. Si se da de baja antes de completar la prueba, esa baja no es
> abandono sino "prueba no continuada" (columna aparte) y su alta deja de contar como nuevo.
> Las estadísticas muestran cuántos de los activos están en prueba. **Por qué:** lo que se ve
> en la grilla y lo que cuentan las estadísticas coinciden (un chico que vino a 2 clases
> aparece en esas 2 clases y en esos activos), y los números que la prueba cambia quedan a la
> vista en su propia columna en vez de desaparecer. **Consecuencia:** los "nuevos" de un mes
> pueden bajar después, cuando alguien deja la prueba; la columna "pruebas no continuadas"
> explica la diferencia.

> ⚠️ **Esto tiene que controlarse** (D-30) — **Pregunta:** ¿quién entra a prueba? **Decisión:**
> sólo quien se da de alta con "Viene a probar". **Por qué:** si fuera todo jugador nuevo en el
> club, al empezar a usar la app el plantel que ya venía entrenando quedaría entero en prueba.
> Agregar a un chico desde una clase (el caso típico de "vino a probar") trae la casilla
> marcada.

#### US-306 — Planificación de la clase

- **Esfuerzo:** S (1 día) · **Prioridad:** Media · **Dependencias:** US-301, US-302
- **Objetivo Funcional:** escribir qué se va a trabajar en cada clase y tenerlo a mano en la
  cancha.
- **Narrativa:** Como entrenador, quiero anotar el plan de cada clase, para preparar el
  entrenamiento y leerlo mientras tomo asistencia.
- **Detalle técnico:**
  - Migración: `sessions.plan text` opcional (`null` = sin plan) con
    `check (char_length(plan) <= 2000)`. RLS y grants no cambian.
  - `src/data/sessions-actions.ts`: `updateSessionPlan(categoryId, sessionId, …)`; texto vacío
    o sólo espacios se guarda como `null`.
  - Página de la clase (`/clases/[sessionId]`): `<details>` "Plan de la clase" arriba de la
    asistencia, con `<textarea>` y botón "Guardar plan". Se muestra como texto plano
    respetando los saltos de línea (`whitespace-pre-line`), abierto si hay plan.
  - Lista de clases (US-301): marca "Con plan" en las clases que lo tienen.
  - Sumar a `/guia` el paso "Planificá la clase" (US-206).
- **Criterios de Aceptación:**
  - AC1: se puede escribir, editar y borrar el plan de una clase.
  - AC2: el plan se ve con sus saltos de línea y no interpreta HTML.
  - AC3: un plan de más de 2000 caracteres se rechaza con un mensaje claro.
  - AC4: la lista de clases muestra cuáles tienen plan.
- **Reglas de Negocio:** RN-01; D-31.
- **Entidades:** `sessions`.
- **Testing Mínimo:** test de la acción (vacío → `null`, demasiado largo); pgTAP del `check`.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0008_session_plan.sql
  src/data/sessions-actions.ts (actualizar)
  src/app/(app)/clubes/[clubId]/categorias/[categoryId]/clases/[sessionId]/page.tsx (actualizar)
  tests/data/sessions-actions.test.ts (actualizar)
  tests/db/sessions.test.sql (actualizar)
  ```

> ✅ **Confirmada** (D-31) — **Pregunta:** ¿el plan admite formato (negritas, listas)?
> **Decisión:** texto plano con saltos de línea. **Por qué:** Markdown necesita una librería
> para mostrarse y sanitizar HTML; para planificar una clase alcanza con renglones.

#### Épica H3-E3: Operación

#### US-307 — Keepalive diario y backup semanal de Supabase

- **Esfuerzo:** S (1 día) · **Prioridad:** Alta · **Dependencias:** US-101
- **Objetivo Funcional:** que el proyecto de Supabase (plan Free) no se pause por inactividad
  y que exista una copia de los datos fuera de Supabase.
- **Narrativa:** Como entrenador, quiero que la app no se apague una semana sin uso y que mis
  datos tengan un respaldo, para no perder el historial de asistencia.
- **Detalle técnico:**
  - `.github/workflows/keepalive.yml`: todos los días (`cron`) y a mano (`workflow_dispatch`),
    un `curl` a `https://<SUPABASE_PROJECT_ID>.supabase.co/rest/v1/clubs?select=id&limit=1`
    con la clave publicable. La consulta llega a PostgreSQL (RLS devuelve `[]`), que es la
    actividad que evita la pausa de los 7 días.
  - `.github/workflows/backup.yml`: todas las semanas y a mano, `supabase db dump --remote` en
    tres archivos (roles, esquema y datos), comprimidos y cifrados con GPG simétrico
    (AES-256) usando el secreto `BACKUP_PASSPHRASE`; se suben como artifact con retención de
    90 días. El repo es público: el backup **nunca** se sube sin cifrar.
  - Secretos nuevos en el environment `production`: `SUPABASE_PUBLISHABLE_KEY` y
    `BACKUP_PASSPHRASE`. Restauración documentada en `docs/configuracion-produccion.md`.
- **Criterios de Aceptación:**
  - AC1: el keepalive corre una vez por día y falla (rojo) si la API no responde 200.
  - AC2: el backup corre una vez por semana y deja un artifact cifrado que vence a los 90 días.
  - AC3: el artifact no se puede leer sin `BACKUP_PASSPHRASE` y la guía explica cómo
    restaurarlo.
- **Reglas de Negocio:** ninguna; criticidad "Crítico" de la sección 12 (pérdida de datos).
- **Entidades:** todas (sólo lectura).
- **Testing Mínimo:** ejecución manual de ambos workflows (`workflow_dispatch`) y
  descifrado de un backup en local.

> ✅ **Confirmada** (D-35) — **Pregunta:** ¿cómo se mantiene vivo y respaldado el proyecto en
> el plan Free? **Decisión:** keepalive con la acción más corta posible (un `curl`) y backup
> semanal cifrado como artifact de GitHub Actions. **Por qué:** Supabase Free pausa el
> proyecto tras 7 días sin actividad y no ofrece backups descargables; el repo es público, así
> que un dump sin cifrar expondría datos de menores y teléfonos de tutores.

---

### Hito 4 — Estadísticas (v0.4)

- **Objetivo del hito:** todas las estadísticas de `CLAUDE.md` calculadas por la base, y la
  trayectoria de cada jugador.
- **Épicas:** 2 · **Historias:** 5 · **Esfuerzo total estimado:** ~14 días·persona

#### Épica H4-E1: Cálculo en PostgreSQL

#### US-401 — Vistas SQL de estadísticas

- **Esfuerzo:** M (4 días) · **Prioridad:** Urgente · **Dependencias:** US-204, US-302, US-305
- **Objetivo Funcional:** una única fuente de verdad para todos los números.
- **Narrativa:** Como entrenador, quiero que los números se calculen siempre igual, para
  confiar en ellos como confiaba en mis fórmulas.
- **Detalle técnico:**
  - Migración con las vistas `category_monthly_stats`, `club_monthly_stats`,
    `player_attendance` y `player_seasons` (sección 4.3), con `security_invoker = true`. Meses
    generados con `generate_series` sobre los 12 meses de la temporada de la categoría.
  - Seed de datos de prueba (`supabase/seed.sql`) con casos borde: alta y baja en el mismo
    mes, jugador sin clases aplicables, mes sin clases, pase de categoría entre temporadas,
    jugador que vuelve después de una baja, jugador en dos categorías a la vez, jugador que
    completa la prueba y jugador que se da de baja durante la prueba (RN-11).
- **Criterios de Aceptación:**
  - AC1: las vistas cumplen exactamente las definiciones de la sección 2.1.
  - AC2: un mes sin clases aparece con 0 clases (no desaparece).
  - AC3: un entrenador no ve filas de otro a través de las vistas.
  - AC4: un pase de categoría y una vuelta después de una baja no cuentan como nuevos.
- **Reglas de Negocio:** RN-08.
- **Entidades:** vistas nuevas sobre todas las tablas.
- **Testing Mínimo:** integración contra el seed: un test por definición de la sección 2.1 y
  uno de RLS a través de las vistas.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0012_stats_views.sql
  supabase/seed.sql
  src/data/stats.ts
  tests/integration/stats.test.ts
  ```

#### Épica H4-E2: Pantallas de estadísticas

#### US-402 — Estadísticas de la categoría

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-401
- **Objetivo Funcional:** ver la evolución del plantel de una categoría.
- **Narrativa:** Como entrenador, quiero ver mes a mes cuántos jugadores tuvo una categoría,
  cuántos fueron nuevos y cuántos dejaron, y cuántas clases hubo, para seguir su evolución.
- **Detalle técnico:**
  - Pestaña "Estadísticas" de la categoría (la temporada es la de la categoría).
  - Tabla mes a mes: activos, nuevos, % nuevos, abandonos, clases; fila de totales de la
    temporada (clases del año, nuevos del año, abandonos del año).
  - Gráfico de barras simple de activos por mes (SVG propio, sin librería).
- **Criterios de Aceptación:**
  - AC1: los valores coinciden con `category_monthly_stats`.
  - AC2: la fila anual muestra el recuento de clases del año.
  - AC3: una categoría sin datos muestra `EmptyState`.
- **Reglas de Negocio:** RN-08; D-07, D-23.
- **Entidades:** `category_monthly_stats`.
- **Testing Mínimo:** unitario del cálculo de la fila de totales.
- **Archivos a crear:**

  ```txt
  src/app/(app)/clubes/[clubId]/categorias/[categoryId]/estadisticas/page.tsx
  src/components/BarChart.tsx
  src/domain/totals.ts
  tests/domain/totals.test.ts
  ```

#### US-403 — Ranking de asistencia

- **Esfuerzo:** S (2 días) · **Prioridad:** Alta · **Dependencias:** US-401
- **Objetivo Funcional:** saber quién asiste más y quién menos.
- **Narrativa:** Como entrenador, quiero un ranking de asistencia con porcentaje por jugador,
  para reconocer a los más constantes y detectar a los que vienen poco.
- **Detalle técnico:**
  - `src/data/stats.ts`: `getAttendanceRanking(categoryId, from, to)` sobre
    `player_attendance`.
  - Sección "Ranking" en la pestaña de estadísticas: selector Mes / Año / Rango; tabla con
    posición, jugador, presentes, clases aplicables y %. Orden: % desc, presentes desc,
    apellido.
- **Criterios de Aceptación:**
  - AC1: el % usa sólo las clases en que el jugador estaba activo (sección 2.1).
  - AC2: jugadores sin clases aplicables aparecen al final con "–".
  - AC3: los dados de baja aparecen si estuvieron activos en el período, con su marca.
- **Reglas de Negocio:** RN-08; D-18.
- **Entidades:** `player_attendance`.
- **Testing Mínimo:** integración: ranking del seed con empate resuelto por la regla de orden.
- **Archivos a crear:**

  ```txt
  src/components/RankingTable.tsx
  src/app/(app)/clubes/[clubId]/categorias/[categoryId]/estadisticas/page.tsx (actualizar)
  ```

> ⚠️ **Esto tiene que controlarse** (D-18) — **Pregunta:** ¿el ranking es por categoría o por
> club, y de qué período? **Decisión:** por categoría, con período mes, año o rango libre.
> **Por qué:** en el Excel el ranking estaba en cada hoja (categoría); comparar porcentajes
> entre categorías con distinta cantidad de clases no es justo.

#### US-404 — Resumen del club

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-401
- **Objetivo Funcional:** ver el total de jugadores que maneja el entrenador en un club.
- **Narrativa:** Como entrenador, quiero ver cuántos jugadores tengo en total en un club, el %
  de nuevos y los abandonos, comparando sus categorías, para tener la foto completa del club.
- **Detalle técnico:**
  - Página del club (`/clubes/[clubId]`): encima del listado de categorías, tarjetas del mes
    seleccionado (activos totales, % nuevos total, abandonos, clases del mes y del año) desde
    `club_monthly_stats`.
  - Tabla por categoría del mes (activos, nuevos, abandonos, clases) desde
    `category_monthly_stats`.
- **Criterios de Aceptación:**
  - AC1: los activos del club son las **personas distintas** activas en sus categorías (un
    jugador en dos categorías cuenta una vez).
  - AC2: el % de nuevos total es nuevos del club ÷ activos del club.
  - AC3: las clases del club son la suma de las clases de sus categorías.
  - AC4: el selector de mes usa `MonthPicker`.
- **Reglas de Negocio:** RN-08, RN-09; D-10, D-20.
- **Entidades:** `club_monthly_stats`, `category_monthly_stats`.
- **Testing Mínimo:** integración: en el seed, el jugador que está en dos categorías cuenta
  una vez en el club; las clases del club son la suma de sus categorías.
- **Archivos a crear:**

  ```txt
  src/components/StatCard.tsx
  src/app/(app)/clubes/[clubId]/page.tsx (actualizar)
  ```

> ⚠️ **Esto tiene que controlarse** (D-20) — **Pregunta:** "porcentaje de nuevos en
> total", ¿total del club o de todos los clubes del entrenador? **Decisión:** total del club.
> **Por qué:** `CLAUDE.md` pide el total de jugadores "en un club"; una vista que sume todos
> los clubes queda en roadmap.

#### US-405 — Trayectoria del jugador

- **Esfuerzo:** S (2 días) · **Prioridad:** Media · **Dependencias:** US-401
- **Objetivo Funcional:** ver el recorrido de un jugador en el club a lo largo de los años.
- **Narrativa:** Como entrenador, quiero una página de resumen de cada jugador con las
  categorías por las que pasó y su asistencia en cada una, para conocer su historia en el
  club.
- **Detalle técnico:**
  - `src/data/stats.ts`: `getPlayerTrajectory(playerId)` sobre `player_seasons`.
  - Página `/clubes/[clubId]/jugadores`: listado de todas las personas del club (buscador por
    apellido), con su categoría actual o "Sin categoría este año".
  - Página `/clubes/[clubId]/jugadores/[playerId]`: datos del jugador (nombre, año de
    nacimiento, fecha de entrada al club) y tabla por temporada: categoría, alta, baja,
    presentes, clases aplicables, %. Los huecos (bajas y años sin jugar) se ven como filas
    separadas.
  - El nombre del jugador en la grilla (US-303) y el ranking (US-403) enlaza a esta página.
- **Criterios de Aceptación:**
  - AC1: la trayectoria muestra todas las pertenencias, ordenadas por fecha.
  - AC2: el % de cada fila coincide con el ranking de esa categoría en el mismo período.
  - AC3: la fecha de entrada al club es la de su primera pertenencia.
- **Reglas de Negocio:** RN-08, RN-09; D-24.
- **Entidades:** `player_seasons`.
- **Testing Mínimo:** integración: la trayectoria del jugador del seed que pasó de categoría y
  volvió después de una baja.
- **Archivos a crear:**

  ```txt
  src/app/(app)/clubes/[clubId]/jugadores/page.tsx
  src/app/(app)/clubes/[clubId]/jugadores/[playerId]/page.tsx
  ```

#### US-406 — Resumen de temporada del club

- **Prioridad:** Alta · **Dependencias:** US-404
- **Objetivo Funcional:** entender cómo viene el club en el año sin recorrer mes por mes.
- **Narrativa:** Como entrenador, quiero que al entrar al club se vea la temporada hasta hoy, y
  poder pasar al mes o al interanual, para tener primero la foto completa.
- **Criterios de Aceptación:**
  - AC1: sin elegir nada se ve la temporada: jugadores distintos, nuevos y %, bajas, clases
    dadas, % de asistencia, mes a mes y cada categoría.
  - AC2: quien está en dos categorías cuenta una vez, también como nuevo.
  - AC3: el interanual compara con la temporada anterior; si no existe, lo dice.
  - AC4: una clase sin ningún presente no baja el porcentaje de nadie (D-45).
- **Reglas de Negocio:** RN-08, RN-09; D-10, D-45.
- **Entidades:** `club_season_stats`, `held_sessions`, `club_monthly_stats`.
- **Testing Mínimo:** integración de la vista (jugador en dos categorías, baja en prueba, clase
  sin cargar) y aislamiento entre entrenadores.

---

### Hito 5 — Lanzamiento (v1.0)

- **Objetivo del hito:** dejar la app lista para uso real del autor y de otros entrenadores.
- **Épicas:** 3 · **Historias:** 5 · **Esfuerzo total estimado:** ~13 días·persona

#### Épica H5-E1: Calidad y release

#### US-501 — Pulido mobile y accesibilidad

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-205, US-303, US-402,
  US-403, US-404, US-405
- **Objetivo Funcional:** que todas las pantallas cumplan los NFR de usabilidad y accesibilidad.
- **Narrativa:** Como entrenador, quiero que la app sea cómoda en mi celular, para usarla
  durante el entrenamiento.
- **Detalle técnico:** revisión de todas las pantallas en 360 px; estados de carga y error
  (`loading.tsx`, `error.tsx` por segmento); `EmptyState` en todos los listados; corrección de
  hallazgos de Lighthouse.
- **Criterios de Aceptación:**
  - AC1: Lighthouse Accesibilidad ≥ 90 en clubes, categoría, clase y estadísticas.
  - AC2: ninguna pantalla tiene scroll horizontal salvo la grilla mensual.
  - AC3: todo listado vacío muestra un `EmptyState` con la acción siguiente.
- **Entidades:** ninguna.
- **Testing Mínimo:** reporte de Lighthouse adjunto al PR.
- **Archivos a crear:**

  ```txt
  src/app/(app)/loading.tsx, src/app/(app)/error.tsx
  ```

#### US-502 — Test end-to-end del flujo principal y release 1.0

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-501, US-503, US-504,
  US-505
- **Objetivo Funcional:** asegurar el flujo completo antes de publicar v1.0.
- **Narrativa:** Como desarrollador, quiero un test automático del recorrido principal, para
  publicar v1.0 sin romper lo esencial.
- **Detalle técnico:**
  - Playwright contra Supabase local: registro → club → categoría → jugadores → clase →
    asistencia → grilla → estadísticas → ranking → inicio de temporada → trayectoria.
  - Job de CI que corre el E2E.
  - Release `v1.0.0` siguiendo la sección 13.
- **Criterios de Aceptación:**
  - AC1: el E2E pasa en CI.
  - AC2: el tag `v1.0.0` existe y el CHANGELOG lo documenta.
  - AC3: producción tiene todas las migraciones aplicadas.
- **Entidades:** todas.
- **Testing Mínimo:** el propio E2E.
- **Archivos a crear:**

  ```txt
  playwright.config.ts
  tests/e2e/flujo-principal.spec.ts
  CHANGELOG.md
  ```

#### Épica H5-E2: Reportes

#### US-503 — PDF de la categoría

- **Esfuerzo:** M (3 días) · **Prioridad:** Media · **Dependencias:** US-303, US-402, US-403
- **Objetivo Funcional:** llevarse la información de una categoría fuera de la app (para el
  club, los padres o un archivo propio), como antes se imprimía la hoja de Excel.
- **Narrativa:** Como entrenador, quiero descargar un PDF de la categoría con los jugadores
  activos, sus asistencias y las estadísticas, para presentarlo o archivarlo.
- **Detalle técnico:**
  - Botón "Descargar PDF" en la categoría, con el período elegido (mes o temporada).
  - Contenido: jugadores activos; grilla de asistencia (jugadores × clases) con % por jugador;
    tabla de estadísticas de US-402 y ranking de US-403.
  - Los datos salen de las mismas funciones de `src/data/` y vistas del Hito 4: el PDF no
    calcula nada propio.
  - Método de generación a definir en **ADR-04**. Alternativas: hoja de estilos de impresión
    (`@media print`) + "Guardar como PDF" del navegador (sin dependencias); librería que arma
    el PDF en el servidor (ej. `@react-pdf/renderer`); navegador headless en el servidor
    (fiel a la pantalla, pero pesado para el plan gratis de Vercel).
- **Criterios de Aceptación:**
  - AC1: el PDF lista sólo los jugadores activos en el período elegido.
  - AC2: los porcentajes y totales coinciden con la grilla y las estadísticas en pantalla.
  - AC3: con 25 jugadores y 12 clases en el mes, la grilla entra en una hoja A4 apaisada.
  - AC4: un entrenador no puede generar el PDF de una categoría ajena (RLS).
- **Entidades:** `category_players`, `sessions`, `attendances`, vistas de estadísticas.
- **Testing Mínimo:** integración: el contenido del reporte coincide con las vistas; test de
  aislamiento entre entrenadores.

#### Épica H5-E3: Rendimiento y observabilidad

#### US-504 — Pruebas de carga con k6 y Grafana

- **Esfuerzo:** S (2 días) · **Prioridad:** Media · **Dependencias:** US-402, US-302
- **Objetivo Funcional:** saber cuánta carga aguanta la app y detectar consultas lentas antes
  de que las sufran los entrenadores.
- **Narrativa:** Como desarrollador, quiero simular muchos entrenadores usando la app a la vez,
  para verificar los NFR de rendimiento con números y no a ojo.
- **Detalle técnico:**
  - Scripts de k6 (JavaScript) en `tests/load/`: login, abrir estadísticas de una categoría,
    guardar una asistencia. Umbrales (`thresholds`) del NFR: p95 < 2 s y errores < 1 %.
  - Se corren contra Supabase local + `next start` o contra un preview de Vercel, nunca
    contra producción. Los planes gratis tienen límites de uso: carga moderada y corta.
  - Resultados en Grafana: Grafana Cloud k6 (plan gratis) o Grafana local con Docker.
  - Job de CI manual (`workflow_dispatch`), no en cada PR.
- **Criterios de Aceptación:**
  - AC1: los escenarios corren con un comando documentado en `docs/`.
  - AC2: el reporte muestra p95 y tasa de errores por escenario, visible en Grafana.
  - AC3: si un umbral no se cumple, k6 termina con error (y el job de CI falla).
- **Entidades:** todas (datos de prueba generados por un seed).
- **Testing Mínimo:** los propios escenarios de k6.
- **Archivos a crear:**

  ```txt
  tests/load/estadisticas.js
  tests/load/asistencia.js
  .github/workflows/load.yml
  docs/pruebas/carga.md
  ```

#### US-505 — Observabilidad de la web y la base

- **Esfuerzo:** S (2 días) · **Prioridad:** Media · **Dependencias:** US-501
- **Objetivo Funcional:** enterarse de los errores y la lentitud en producción sin esperar a
  que un entrenador avise.
- **Narrativa:** Como desarrollador, quiero ver los errores, los tiempos de carga reales y las
  consultas lentas, para corregirlos antes de que molesten.
- **Detalle técnico:**
  - **Sentry** (plan gratis): errores del servidor y del navegador con stack trace y ruta,
    vía `instrumentation.ts` de Next.js. Sin datos personales de jugadores en los eventos.
  - **Vercel Speed Insights**: tiempos de carga reales (Core Web Vitals) por página.
  - **`pg_stat_statements`** (extensión de PostgreSQL incluida en Supabase): consultas más
    lentas y más frecuentes, desde el panel "Query Performance" de Supabase.
  - Opcional: métricas de Postgres de Supabase (endpoint compatible con Prometheus) en el mismo
    Grafana de US-504.
- **Criterios de Aceptación:**
  - AC1: un error forzado en un preview aparece en Sentry con su ruta.
  - AC2: Speed Insights muestra datos de producción.
  - AC3: `docs/` explica dónde mirar cada cosa y qué hacer con un hallazgo.
  - AC4: todo funciona dentro de los planes gratis (NFR de costo).
- **Entidades:** ninguna.
- **Testing Mínimo:** verificación manual de AC1 y AC2, documentada en el PR.
- **Archivos a crear:**

  ```txt
  src/instrumentation.ts
  docs/observabilidad.md
  ```

---

### Hito 6 — Clubes compartidos (v1.1)

- **Objetivo del hito:** que varios entrenadores de un mismo club gestionen juntos sus
  categorías, jugadores, clases y asistencia.
- **Épicas:** 1 · **Historias:** 3 · **Esfuerzo total estimado:** ~9 días·persona
- **Por qué después de v1.0:** es la historia con más riesgo de seguridad (cambia quién ve
  qué en toda la app). El costo de agregarla después no crece mucho, porque todas las
  políticas RLS pasan por `owns_club` / `owns_category`: cambiando esas dos definiciones, el
  resto de las tablas queda cubierto (D-04).

#### Épica H6-E1: Miembros del club

#### US-601 — Membresía del club y RLS compartida

- **Esfuerzo:** M (4 días) · **Prioridad:** Urgente · **Dependencias:** US-502
- **Objetivo Funcional:** que el acceso a un club dependa de ser miembro, no de haberlo
  creado.
- **Narrativa:** Como entrenador, quiero que otros entrenadores de mi club vean y carguen lo
  mismo que yo, para trabajar sobre los mismos datos.
- **Detalle técnico:**
  - Migración: tabla `club_members (club_id, user_id, role)` con PK `(club_id, user_id)`,
    `role in ('owner', 'coach')`, cascada desde `clubs` y `auth.users`. Migración de datos:
    cada `clubs.coach_id` actual pasa a ser `owner`.
  - La política de `clubs` y `owns_club()` pasan a mirar `club_members`. Las políticas de
    categorías, jugadores, clases y asistencia no se tocan.
  - Crear un club agrega a su creador como `owner` en la misma transacción (función SQL
    `create_club`).
  - `clubs.coach_id` deja de dar acceso: se renombra a `created_by` (`on delete set null`), en
    dos pasos para no romper el código anterior (sección 13). Se elimina
    `unique(coach_id, name)`: con varios miembros deja de tener sentido.
  - Sólo un `owner` puede borrar el club (RN-07) o cambiar miembros (RN-12).
  - Trigger: si se va el último miembro de un club (por ejemplo, borró su cuenta), se borra el
    club.
  - Asistencia simultánea (D-34): `set_session_attendance` recibe cuándo se cargó la página y
    rechaza el guardado si otro entrenador guardó esa clase después; la página avisa "Otro
    entrenador guardó esta clase: recargá para ver sus cambios".
- **Criterios de Aceptación:**
  - AC1: los clubes existentes siguen funcionando igual para su creador (ahora `owner`).
  - AC2: un miembro `coach` ve y carga categorías, jugadores, clases y asistencia del club.
  - AC3: un no-miembro sigue sin ver nada (todas las tablas).
  - AC4: un `coach` no puede borrar el club ni cambiar miembros.
  - AC5: si dos entrenadores guardan la misma clase, el segundo recibe el aviso y no pisa al
    primero.
- **Reglas de Negocio:** RN-01, RN-07, RN-12; D-04, D-34.
- **Entidades:** `clubs`, `club_members`, `attendances`.
- **Testing Mínimo:** pgTAP: cada tabla con `owner`, `coach` y no-miembro; migración de datos;
  último miembro. Integración: AC5.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0015_club_members.sql
  src/data/clubs-actions.ts (actualizar)
  src/data/attendances-actions.ts (actualizar)
  tests/db/club-members.test.sql
  tests/integration/club-members.test.ts
  ```

#### US-602 — Invitar entrenadores con un link

- **Esfuerzo:** M (3 días) · **Prioridad:** Urgente · **Dependencias:** US-601
- **Objetivo Funcional:** sumar a otro entrenador a un club sin saber su email.
- **Narrativa:** Como dueño de un club, quiero generar un link de invitación y mandarlo por
  WhatsApp, para que otro entrenador se sume al club.
- **Detalle técnico:**
  - Migración: tabla `club_invites (id, club_id, token, role, expires_at, created_by)`. El
    token es aleatorio (`gen_random_bytes`), de un solo uso y vence a los 7 días.
  - Función `accept_invite(token)` con `security definer` (el invitado todavía no es miembro,
    así que RLS no lo dejaría escribir en `club_members`): valida token, vencimiento y uso, y
    agrega al usuario con el rol de la invitación. Es la primera función `security definer`
    del proyecto: `search_path` vacío, sin SQL dinámico y con tests de abuso.
  - Página `/invitacion/[token]`: si no hay sesión, pasa por login o registro y vuelve; muestra
    el nombre del club y el botón "Unirme".
- **Criterios de Aceptación:**
  - AC1: un `owner` genera un link y otro usuario, al aceptarlo, queda como miembro.
  - AC2: un link vencido, usado o inventado muestra "La invitación no es válida".
  - AC3: aceptar dos veces no duplica al miembro.
  - AC4: un `coach` no puede generar invitaciones.
- **Reglas de Negocio:** RN-12; D-33.
- **Entidades:** `club_invites`, `club_members`.
- **Testing Mínimo:** pgTAP de `accept_invite` (válido, vencido, usado, inexistente, ya
  miembro); integración del flujo completo.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0015_club_invites.sql
  src/data/invites.ts
  src/data/invites-actions.ts
  src/app/invitacion/[token]/page.tsx
  tests/db/club-invites.test.sql
  tests/integration/club-invites.test.ts
  ```

#### US-603 — Entrenadores del club

- **Esfuerzo:** S (2 días) · **Prioridad:** Alta · **Dependencias:** US-602
- **Objetivo Funcional:** ver y administrar quién tiene acceso al club.
- **Narrativa:** Como dueño de un club, quiero ver qué entrenadores lo comparten, cambiar su
  rol o quitarlos, para controlar quién maneja los datos de mis jugadores.
- **Detalle técnico:**
  - Sección "Entrenadores" en la página del club: lista de miembros (email y rol), botón
    "Invitar" (US-602), cambiar rol y quitar, con `ConfirmDialog`.
  - El email de cada miembro sale de una función `club_member_emails(club_id)` con
    `security definer` que sólo responde a miembros del club.
  - Cualquier miembro puede salir del club; el último `owner` no puede salir ni ser quitado
    sin antes nombrar a otro.
  - Sumar a `/guia` el paso "Compartí el club" (US-206).
- **Criterios de Aceptación:**
  - AC1: un miembro ve la lista de entrenadores del club; un no-miembro no.
  - AC2: un `owner` cambia roles y quita miembros; un `coach` no.
  - AC3: el último `owner` no puede salir ni ser quitado.
  - AC4: quien sale del club deja de verlo al instante.
- **Reglas de Negocio:** RN-12; D-04.
- **Entidades:** `club_members`.
- **Testing Mínimo:** pgTAP de la regla del último `owner` y de `club_member_emails`.
- **Archivos a crear:**

  ```txt
  supabase/migrations/0016_club_member_admin.sql
  src/data/members.ts
  src/data/members-actions.ts
  src/app/(app)/clubes/[clubId]/page.tsx (actualizar)
  tests/db/club-member-admin.test.sql
  ```

> ✅ **Confirmada** (D-33) — **Pregunta:** ¿cómo se invita a otro entrenador? **Decisión:** con
> un link de un solo uso que se comparte por fuera de la app. **Por qué:** buscar por email
> revelaría qué emails están registrados y obligaría a configurar envío de mails.

> ⚠️ **Esto tiene que controlarse** (D-34) — **Pregunta:** ¿qué pasa si dos entrenadores toman
> asistencia de la misma clase a la vez? **Decisión:** el segundo en guardar recibe un aviso y
> recarga (concurrencia optimista); no se pisan datos en silencio. **Por qué:** guardar cada
> toque por separado evitaría el conflicto, pero contradice el modelo de US-302 (un solo
> Guardar) y multiplica las escrituras con mala señal en la cancha.

---

### Hito 7 — Herramientas del entrenador (v1.2)

- **Objetivo del hito:** sacarle más provecho a los datos que ya se cargan y tener la
  información del jugador completa, sin hacer más lenta la toma de asistencia.
- **Épicas:** 3 · **Historias:** 7 · **Esfuerzo total estimado:** ~17 días·persona
- **Orden respecto de los Hitos 5 y 6:** a confirmar por el autor. Ninguna historia de este
  hito depende del Hito 6.

#### Épica H7-E1: Jugador

#### US-701 — Carga rápida y ficha ampliada del jugador

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-207, US-302
- **Objetivo Funcional:** que agregar a un chico en la cancha lleve segundos, y que el resto
  de sus datos se complete después con calma.
- **Narrativa:** Como entrenador, quiero agregar a un jugador desde la clase sólo con su nombre,
  su apellido y el teléfono del tutor, y completar el resto en su ficha, para no frenar la
  clase.
- **Detalle técnico:**
  - Formulario de **carga rápida** (al agregar desde la clase, US-302): nombre, apellido y
    teléfono del tutor (opcional, misma validación que US-207). Fecha de alta = fecha de la
    clase y "Viene a probar" marcado, sin mostrarse (D-30).
  - **Ficha** del jugador (página que ya existe en `jugadores/[membershipId]`): todos los
    datos, incluidos el apto médico (US-702) y los campos nuevos que defina el autor (D-38).
  - El alta desde el plantel (US-203) sigue usando el formulario completo.
- **Criterios de Aceptación:**
  - AC1: desde la clase, el formulario pide sólo nombre, apellido y teléfono del tutor.
  - AC2: el jugador agregado queda presente, con alta en la fecha de la clase y en prueba si
    el club usa prueba.
  - AC3: en la ficha se ven y se editan todos sus datos.
- **Reglas de Negocio:** RN-09, RN-11; D-30, D-32, D-38.
- **Entidades:** `players`, `category_players`.
- **Testing Mínimo:** unitario de la validación del formulario rápido; integración del alta
  desde la clase.

> ⏳ **Pendiente** (D-38) — **Pregunta:** ¿qué datos más tiene la ficha? **Decisión:** la
> define el autor. Lo que se agregue es un dato de un menor (Ley 25.326): guardar sólo lo
> necesario, protegido por RLS y fuera del PDF (US-503) y del CSV (US-706) salvo que se
> decida lo contrario.

#### US-702 — Apto médico con vencimiento

- **Esfuerzo:** S (2 días) · **Prioridad:** Alta · **Dependencias:** US-701
- **Objetivo Funcional:** saber quién tiene el apto médico al día, sin guardar el documento.
- **Narrativa:** Como entrenador, quiero marcar que un jugador tiene apto y hasta cuándo, para
  enterarme cuando se le vence.
- **Detalle técnico:**
  - Migración: `players.medical_cleared_until date` (nullable; `null` = sin apto). No se
    guarda el certificado: sólo la fecha.
  - `src/domain/`: `hasMedicalClearance(clearedUntil, today)` → `clearedUntil >= today`.
  - Ficha (US-701): check "Tiene apto" + fecha "Vence el". Tildar el check exige la fecha.
    Vencido: el check aparece destildado y deshabilitado con el texto "Venció el dd/mm";
    cargar una fecha nueva lo vuelve a habilitar (RN-13).
  - Plantel (US-203): marca "Sin apto" en quien no lo tiene o lo tiene vencido.
- **Criterios de Aceptación:**
  - AC1: se puede cargar y cambiar la fecha de vencimiento.
  - AC2: el día después del vencimiento, el check se ve destildado y bloqueado sin que nadie
    toque nada.
  - AC3: el plantel marca a los jugadores sin apto.
- **Reglas de Negocio:** RN-13; D-39.
- **Entidades:** `players`.
- **Testing Mínimo:** unitario de `hasMedicalClearance` (sin fecha, vence hoy, vencido ayer).

> ⚠️ **Esto tiene que controlarse** (D-39) — **Pregunta:** ¿se guarda el check o sólo la
> fecha? **Decisión:** sólo la fecha; "tiene apto" se calcula. **Por qué:** si se guardaran
> el check y la fecha, al vencer el check seguiría en `true` en la base hasta que un proceso
> diario o el entrenador lo apagara. Calculado, nunca queda desactualizado.

#### US-703 — Campanita de avisos

- **Esfuerzo:** M (3 días) · **Prioridad:** Media · **Dependencias:** US-702, US-705
- **Objetivo Funcional:** enterarse de lo que requiere atención sin entrar a cada categoría.
- **Narrativa:** Como entrenador, quiero una campanita arriba a la derecha que me avise de los
  aptos vencidos y de los chicos que dejaron de venir, para actuar a tiempo.
- **Detalle técnico:**
  - Ícono de campana en el header privado (`AppLayout`), con la cantidad de avisos.
  - Los avisos se **calculan al leer** (D-40), no se guardan: jugadores activos con apto
    vencido o sin apto cargado, y alertas de inasistencias (US-705), de todos los clubes del
    entrenador.
  - Al abrirla, una lista con cada aviso y un link a la ficha del jugador.
- **Criterios de Aceptación:**
  - AC1: la campana muestra la cantidad de avisos y, sin avisos, no muestra número.
  - AC2: cargar un apto vigente hace desaparecer su aviso.
  - AC3: sólo aparecen jugadores activos de clubes del entrenador (RLS).
- **Reglas de Negocio:** RN-01, RN-13, RN-14; D-40.
- **Entidades:** `players`, `category_players`, vista de inasistencias de US-705.
- **Testing Mínimo:** integración de la consulta de avisos; aislamiento entre entrenadores.

> ⚠️ **Esto tiene que controlarse** (D-40) — **Pregunta:** ¿los avisos se guardan en una
> tabla? **Decisión:** no; se calculan cada vez. **Por qué:** no hace falta un proceso que los
> cree ni los borre. Si más adelante se quieren marcar como leídos, ahí sí hace falta una
> tabla. **A definir:** si también se avisa de los aptos que vencen pronto (por ejemplo, en 15
> días) o sólo de los vencidos.

#### Épica H7-E2: Clases y asistencia

#### US-704 — Clases recurrentes

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-301
- **Objetivo Funcional:** no cargar a mano cada clase del mes.
- **Narrativa:** Como entrenador, quiero indicar qué días entrena cada categoría y generar las
  clases del mes con un botón, para tener el calendario armado en segundos.
- **Detalle técnico:**
  - Migración: `categories.training_days smallint[]` (0 = domingo … 6 = sábado), con `check`
    de valores entre 0 y 6.
  - Configuración de la categoría: casillas Lun … Dom.
  - Función SQL `generate_month_sessions(category_id, month)`: recorre el mes con
    `generate_series`, se queda con los días de entrenamiento e inserta con
    `on conflict do nothing` (no duplica clases que ya existen). Respeta la temporada.
  - Lista de clases (US-301): botón "Generar clases del mes". Los feriados y suspensiones se
    borran a mano (D-08).
- **Criterios de Aceptación:**
  - AC1: con martes y jueves, genera todas las clases de martes y jueves del mes.
  - AC2: generar dos veces no duplica clases.
  - AC3: una categoría sin días de entrenamiento no muestra el botón.
- **Reglas de Negocio:** RN-06; D-08.
- **Entidades:** `categories`, `sessions`.
- **Testing Mínimo:** pgTAP de `generate_month_sessions` (mes de 28, 30 y 31 días, clases ya
  existentes, mes fuera de la temporada).

> ⚠️ **Esto tiene que controlarse** (D-08) — **Pregunta:** ¿las clases se generan solas?
> **Decisión:** se generan con un botón, mes por mes, a partir de los días de entrenamiento de
> la categoría. **Por qué:** generar automáticamente todo el año obligaría a manejar feriados y
> suspensiones; con un botón por mes, el entrenador revisa y borra lo que no corresponde.

#### US-705 — Alerta de inasistencias consecutivas

- **Esfuerzo:** M (3 días) · **Prioridad:** Alta · **Dependencias:** US-302, US-305
- **Objetivo Funcional:** detectar a tiempo a un chico que está por dejar.
- **Narrativa:** Como entrenador, quiero que la app me avise cuando un jugador faltó varias
  clases seguidas, para hablar con él o su familia antes de que abandone.
- **Detalle técnico:**
  - Migración: `clubs.absence_alert_sessions smallint not null default 0` (0 = sin alerta;
    `check` entre 0 y 20). Se configura junto a "Clases de prueba".
  - Vista `player_absence_streaks` (`security_invoker = true`): por pertenencia activa, la
    cantidad de ausencias seguidas hasta la última clase pasada. Usa **window functions**
    (por ejemplo `count(*) filter (...) over (...)` o el patrón _gaps and islands_).
  - Plantel (US-203): marca "Faltó N seguidas". Avisos en la campanita (US-703).
  - Sin acción automática: la baja la sigue marcando el entrenador (RN-10).
- **Criterios de Aceptación:**
  - AC1: con `N` = 4, un jugador que faltó a las últimas 4 clases genera aviso; con 3, no.
  - AC2: una presencia corta la racha.
  - AC3: sólo cuentan las clases en las que el jugador estaba activo.
  - AC4: con `N` = 0 no hay avisos.
- **Reglas de Negocio:** RN-10, RN-14; D-36.
- **Entidades:** `clubs`, `sessions`, `attendances`, `category_players`.
- **Testing Mínimo:** pgTAP de la vista (sin clases, racha cortada, baja y vuelta, clases
  futuras que no cuentan).

> ⚠️ **Esto tiene que controlarse** (D-36) — **Pregunta:** ¿cuántas faltas seguidas disparan el
> aviso? **Decisión:** `N` configurable por club, apagado por defecto. **Por qué:** depende de
> cuántas veces por semana entrena cada club.

#### Épica H7-E3: Compartir

#### US-706 — Exportar el mes a Excel

- **Esfuerzo:** S (2 días) · **Prioridad:** Media · **Dependencias:** US-303
- **Objetivo Funcional:** llevarse la grilla del mes a una planilla (para el club o un archivo
  propio).
- **Narrativa:** Como entrenador, quiero descargar la grilla del mes en un archivo que abra
  Excel, para entregarla a quien la pida.
- **Detalle técnico:**
  - Route Handler `GET .../categorias/[categoryId]/exportar?mes=YYYY-MM` que devuelve un CSV
    (jugadores × clases, presentes y %), con BOM UTF-8 y separador `;` para que el Excel en
    español lo abra bien.
  - Usa los mismos datos que la grilla (`getMonthGrid`): no calcula nada propio.
  - Botón "Descargar Excel" en la grilla.
- **Criterios de Aceptación:**
  - AC1: el archivo abre en Excel con acentos y columnas correctas.
  - AC2: los valores coinciden con la grilla del mes.
  - AC3: un entrenador no puede exportar una categoría ajena.
- **Reglas de Negocio:** RN-01; D-14.
- **Entidades:** las de US-303.
- **Testing Mínimo:** unitario de la función que arma el CSV (acentos, comillas, `;` en
  nombres).

> ⚠️ **Esto tiene que controlarse** (D-14) — **Pregunta:** ¿CSV o `.xlsx`? **Decisión:** CSV.
> **Por qué:** Excel lo abre sin dependencias nuevas; `.xlsx` permitiría formato (colores,
> anchos) a cambio de sumar una librería.

#### US-707 — Resumen del mes para WhatsApp

- **Esfuerzo:** S (1 día) · **Prioridad:** Baja · **Dependencias:** US-303
- **Objetivo Funcional:** avisar a las familias o al club cómo fue el mes sin escribirlo a
  mano.
- **Narrativa:** Como entrenador, quiero un botón que arme el resumen del mes y lo abra en
  WhatsApp, para mandarlo al grupo de la categoría.
- **Detalle técnico:**
  - Botón "Compartir por WhatsApp" en la grilla: arma el texto (categoría, mes, cantidad de
    clases y presentes por jugador) y abre `https://wa.me/?text=...` (texto con
    `encodeURIComponent`). Sin número: el entrenador elige el chat.
  - Sólo frontend; no guarda nada.
- **Criterios de Aceptación:**
  - AC1: el botón abre WhatsApp con el texto listo para enviar.
  - AC2: el texto coincide con la grilla del mes.
  - AC3: el texto no incluye teléfonos ni datos de la ficha.
- **Reglas de Negocio:** D-37.
- **Entidades:** ninguna nueva.
- **Testing Mínimo:** unitario de la función que arma el texto.

> ⚠️ **Esto tiene que controlarse** (D-37) — **Pregunta:** ¿qué datos lleva el resumen?
> **Decisión:** sólo nombres y conteos de asistencia. **Por qué:** el mensaje sale de la app a
> un grupo; datos de menores más allá de eso no deberían circular.

---

### Hito 8 — Planificación (v1.3)

- **Objetivo del hito:** planificar clases con una biblioteca de ejercicios y ver, a lo largo
  de la temporada, qué se trabajó en cada categoría.
- **Épicas:** 1 · **Historias:** 3 · **Esfuerzo total estimado:** ~12 días·persona
- **Bloqueado por:** ADR-05 y el formato del JSON del repo de ejercicios.

#### Épica H8-E1: Biblioteca y periodización

#### US-801 — Biblioteca de ejercicios

- **Esfuerzo:** M (4 días) · **Prioridad:** Alta · **Dependencias:** ADR-05
- **Objetivo Funcional:** tener a mano los ejercicios del autor, filtrables por fundamento,
  edad y duración.
- **Narrativa:** Como entrenador, quiero buscar ejercicios por fundamento y duración, para
  armar la clase sin escribirlos de cero.
- **Detalle técnico:**
  - Fuente: un repo privado de GitHub con un JSON (D-41). La app lo lee con un token
    _fine-grained_ de sólo lectura, guardado en una variable de entorno de Vercel **sin**
    `NEXT_PUBLIC_` (NFR de seguridad). El token nunca se commitea ni llega al navegador.
  - Según ADR-05: lectura en cada pedido desde el servidor (con caché), o sincronización a la
    tabla `exercises` (por ejemplo con un workflow de GitHub Actions).
  - Página "Ejercicios": listado con filtros y detalle.
- **Criterios de Aceptación:**
  - AC1: se ven los ejercicios del repo con sus datos.
  - AC2: se filtran por fundamento y duración.
  - AC3: el token no aparece en el código del navegador ni en el repo.
  - AC4: si el repo no responde, la página muestra un error claro (o los datos sincronizados).
- **Reglas de Negocio:** D-41.
- **Entidades:** `exercises` (si se sincroniza).
- **Testing Mínimo:** unitario de la validación del JSON (ejercicio sin nombre, duración
  inválida).

> ⏳ **Pendiente** (ADR-05) — **Pregunta:** ¿la app lee GitHub directo o se sincroniza a
> Supabase? **Recomendación:** sincronizar. **Por qué:** se puede filtrar con SQL, relacionar
> los ejercicios con las clases (US-802) y la app sigue andando si GitHub falla o limita
> pedidos. El repo sigue siendo el lugar donde el autor edita los ejercicios.

#### US-802 — Armar la clase con ejercicios

- **Esfuerzo:** M (4 días) · **Prioridad:** Alta · **Dependencias:** US-801, US-306
- **Objetivo Funcional:** que el plan de la clase sea una lista de ejercicios con tiempos.
- **Narrativa:** Como entrenador, quiero elegir los ejercicios de la clase y su duración, para
  tener el plan ordenado y saber cuánto dura.
- **Detalle técnico:**
  - Migración: `session_exercises (session_id, exercise_id, position, minutes)`, cascada
    desde `sessions`, RLS con `owns_category` vía la clase.
  - Página de la clase: agregar, quitar y ordenar ejercicios; total de minutos. El plan en
    texto (US-306) se mantiene para notas.
- **Criterios de Aceptación:**
  - AC1: se agregan, ordenan y quitan ejercicios de una clase.
  - AC2: se ve el total de minutos de la clase.
  - AC3: otro entrenador no ve ni modifica la clase (RLS).
- **Reglas de Negocio:** RN-01; D-31.
- **Entidades:** `session_exercises`, `exercises`, `sessions`.
- **Testing Mínimo:** pgTAP de RLS de `session_exercises`.

#### US-803 — Periodización: objetivos del mes y minutos por fundamento

- **Esfuerzo:** M (4 días) · **Prioridad:** Media · **Dependencias:** US-802
- **Objetivo Funcional:** comparar lo planificado para la temporada con lo que se trabajó.
- **Narrativa:** Como entrenador, quiero fijar un objetivo por mes para cada categoría y ver
  cuántos minutos se dedicaron a cada fundamento, para saber si cumplí la planificación.
- **Detalle técnico:**
  - Migración: `category_month_goals (category_id, month, goal)`.
  - Vista `category_fundamental_minutes` (`security_invoker = true`): minutos por categoría,
    mes y fundamento, sumando `session_exercises` (`group by`, `unnest` del arreglo de
    fundamentos).
  - Pestaña "Planificación" de la categoría: objetivo de cada mes y tabla de minutos por
    fundamento.
- **Criterios de Aceptación:**
  - AC1: se carga y edita el objetivo de cada mes.
  - AC2: los minutos por fundamento coinciden con los ejercicios cargados en las clases.
  - AC3: un mes sin clases con ejercicios muestra `EmptyState`.
- **Reglas de Negocio:** D-42.
- **Entidades:** `category_month_goals`, `session_exercises`, `exercises`.
- **Testing Mínimo:** pgTAP de la vista (ejercicio con dos fundamentos, mes sin clases).

---

## 11. Definición de "Hecho" (DoD)

- [ ] Criterios de aceptación de la historia verificados.
- [ ] Lint, typecheck y tests pasando en CI.
- [ ] Toda regla de negocio nueva tiene al menos un test.
- [ ] Toda tabla nueva tiene RLS y un test de aislamiento entre entrenadores.
- [ ] Migraciones aplicadas en producción y deploy en Vercel funcionando.
- [ ] Pantallas nuevas revisadas en 360 px.
- [ ] PR mergeado a `main` con descripción de qué se hizo.

---

## 12. Catálogo técnico de criticidad

| Nivel   | Definición                                                       | Tiempo de respuesta                |
| ------- | ---------------------------------------------------------------- | ---------------------------------- |
| Crítico | Pérdida de datos de asistencia o un entrenador ve datos de otro. | Inmediato; se frena todo lo demás. |
| Alto    | No se puede tomar asistencia o iniciar sesión.                   | Dentro de 24 h.                    |
| Medio   | Una estadística muestra un valor incorrecto.                     | Dentro de la semana.               |
| Bajo    | Problema visual o de texto sin impacto en los datos.             | Próximo release.                   |

Los tiempos asumen un único desarrollador sin guardia.

---

## 13. Proceso de liberación de versiones

- **Semver:** `MAJOR.MINOR.PATCH`. Antes de 1.0, cada hito sube `MINOR` (v0.1 … v0.4); `PATCH`
  para correcciones. Después de 1.0: `MAJOR` si cambia el modelo de datos de forma
  incompatible, `MINOR` por funcionalidad nueva, `PATCH` por correcciones.
- **Ramas:** `main` siempre desplegable; una rama por historia (`us-302-tomar-asistencia`);
  PR a `main`. Vercel genera preview por PR.
- **Migraciones en producción:** las aplica el job `deploy-db` de `ci.yml` en cada push a
  `main`, después de que pasen los checks (`supabase db push --remote`). Secretos en GitHub:
  `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD` (y, desde US-307,
  `SUPABASE_PUBLISHABLE_KEY` y `BACKUP_PASSPHRASE`). Vercel despliega el
  código en paralelo, así que las migraciones tienen que ser compatibles con el código anterior
  (agregar sí; renombrar o borrar columnas, en dos pasos).
- **Pasos de un release:** 1) todas las historias del hito mergeadas (y `deploy-db` verde); 2) actualizar `CHANGELOG.md`; 3) tag `vX.Y.Z`; 4) verificar producción.
- **CHANGELOG:** formato _Keep a Changelog_ (Agregado / Cambiado / Corregido) en español.
- **Hotfix:** rama `hotfix/descripcion` desde `main`, PR, release `PATCH`.

---

## 15. Convenciones rápidas

- Código, tablas y columnas en inglés; UI y documentación en español (D-12).
- Fechas de negocio como `date` (sin hora); timestamps técnicos en UTC.
- Rutas de la UI en español (`/clubes`, `/categorias`, `/clases`).
- Un archivo de `src/data/` por entidad; un archivo de migración por historia que cambia la
  base.
- Ninguna estadística se calcula en el frontend: se lee de las vistas (excepto totales de
  presentación, como la fila anual).
- Nada de `service_role` en el código de la app.

---

## 16. Roadmap futuro (fuera de alcance v1.0)

**No es compromiso de entrega.** Ideas ordenadas por valor estimado:

1. **Suscripciones con Mercado Pago** (D-43). Idea a definir: asistencia, categorías y
   jugadores gratis; el resto, pago. Requiere tabla de suscripciones, control de acceso en el
   servidor y en RLS, webhooks firmados de Mercado Pago, y pasar Vercel y Supabase a planes
   pagos (ver `docs/negocio.md`).
2. Evaluaciones periódicas de jugadores con gráfico de evolución (D-44).
3. Importar planillas de Excel existentes (D-14).
4. Ausente justificado (D-09).
5. Vista consolidada de todos los clubes del entrenador (D-20).
6. Botón de WhatsApp al contacto del tutor (requiere normalizar el teléfono, D-32).
7. Sugerir la categoría nueva por año de nacimiento al iniciar la temporada (D-25).
8. Modo offline (D-15).
9. Login con Google (D-17).
10. Varios contactos por jugador.

---

## Anexo — Iteraciones de revisión

El documento se revisó cuatro veces después del primer borrador. Correcciones aplicadas:

**Iteración 1 — dependencias y módulos inexistentes:**

- US-302 concentraba la toma de asistencia y además las reglas de borrado/edición: se separó
  en US-304 (US-302 bajó de 5 a 4 días).
- Faltaba proteger RN-03 cuando se editan fechas de jugadores o clases después de cargar
  asistencia: cubierto en US-304 (D-22).
- US-303 y US-402 actualizaban la página de categoría sin que nadie creara las pestañas: US-202
  ahora crea el layout con pestañas vacías.
- Los tests de integración (desde US-201) necesitaban Supabase en CI: agregado en US-101.

**Iteración 2 — superposiciones y coherencia de reglas:**

- US-203 decía que RN-05 se agregaba en US-302; ahora apunta a US-304, que la implementa.
- Decisiones marcadas como "D-06 aplicada" / "D-10 aplicada" eran decisiones nuevas: pasaron a
  D-21 y D-20 y se agregaron al índice 9.1 y al roadmap.
- US-404 no definía las clases del club: se agregó AC3 (suma de categorías).
- La vista de estadísticas cortaba en el mes actual y perdía clases cargadas a futuro: rango
  extendido hasta la última clase.

**Iteración 3 — carga y numeración:**

- Carga por hito: H1 ~7, H2 ~10, H3 ~13, H4 ~12, H5 ~6 días·persona; ninguna historia supera
  M (5 días).
- Migraciones renumeradas (0006 integridad, 0007 vistas) y árbol de la sección 14 actualizado.
- Diagrama de dependencias actualizado con US-304.
- Verificado que cada historia usa sólo tablas, componentes o funciones creadas en una
  historia de la que depende (ej.: `PlayerForm` de US-203 en US-302, `MonthPicker` de US-301
  en US-303/US-404, `ConfirmDialog` de US-103 en US-201/US-202).

**Iteración 4 — temporadas y pase de categoría (2026-11-21):**

- El modelo no resolvía el cambio de año: las categorías no tenían temporada y un pase de
  categoría sólo podía cargarse como abandono + nuevo. Se agregó `season_year` a
  `categories` (D-23) y se separó la persona (`players`) de su paso por cada categoría
  (`category_players`, D-24).
- Definiciones confirmadas por el autor: nuevo = primera vez en el club (D-05); abandono =
  baja marcada por el entrenador (D-06); quien vuelve se carga de nuevo y no es nuevo (D-21).
  "Reactivar" se reemplazó por "Volver a cargar". ADR-02 resuelto.
- Año de nacimiento opcional en `players`, sin asignación automática (D-25).
- Historias nuevas: US-205 (inicio de temporada) y US-405 (trayectoria del jugador). Carga
  por hito: H2 ~14 y H4 ~14 días·persona.
- D-10 cambió: un jugador puede estar en dos categorías a la vez y el total del club cuenta
  personas distintas (US-404 AC1).

**Iteración 5 — bienvenida, reportes y observabilidad (2026-11-23):**

- US-206 (Hito 2): landing pública en `/` y guía de uso en `/guia` (D-26). US-301 y US-302
  suman su paso a la guía.
- US-503 (Hito 5): PDF de la categoría. D-14 cambió: el PDF entra en v1, Excel sigue afuera.
  El método de generación queda pendiente en ADR-04.
- US-504 y US-505 (Hito 5): k6 + Grafana para carga; Sentry, Speed Insights y
  `pg_stat_statements` para observabilidad, en planes gratis (D-27). Nuevos NFR de rendimiento
  y observabilidad.
- US-502 (release) ahora depende de US-503, US-504 y US-505. Carga por hito: H2 ~15 y
  H5 ~13 días·persona.

**Iteración 6 — jugadores en prueba (2026-11-26):**

- US-305 (Hito 3): período de prueba de `N` clases presentes, configurable por club y válido
  en todas sus categorías; las clases de prueba se ven como "P" en la grilla (D-28, RN-11).
- Definiciones nuevas en la sección 2.1: "en prueba" y "prueba no continuada"; "nuevo" y
  "abandono" excluyen a quien deja durante la prueba (D-29, a controlar).
- Quién entra a prueba se marca en el alta (D-30, a controlar).
- La migración de vistas pasa a `0009`; US-401 depende de US-305 y su seed suma los casos de
  prueba. Carga del Hito 3: ~16 días·persona.

**Iteración 7 — plan de clase, contacto del tutor y clubes compartidos (2026-11-27):**

- US-207 (Hito 2): contacto opcional del tutor en `players` (nombre + teléfono, D-32).
- US-306 (Hito 3): plan de la clase en texto plano (D-31).
- Hito 6 (v1.1), US-601 a US-603: clubes compartidos con roles `owner`/`coach`, invitación
  por link (D-33) y aviso si dos entrenadores guardan la misma clase (D-34). D-04 pasa de "No"
  a "Sí, en v1.1"; sale de las no metas y del roadmap. RN-01 se amplía y se agrega RN-12.
- Migraciones nuevas `0010` a `0014`. Los números siguen el orden del documento; si una
  historia se implementa antes que otra con número menor, se renumera al implementarla.
- Carga por hito: H2 ~17, H3 ~17 y H6 ~9 días·persona.

**Iteración 8 — cierre del Hito 3 y operación (2026-12-09):**

- ADR-03 resuelto: D-09, D-11 y D-22 confirmadas.
- Migraciones renumeradas por orden de implementación: `0007` fue el contacto del tutor
  (US-207), `0008` plan de clase (US-306), `0009` integridad de asistencia (US-304), `0010`
  prueba (US-305) y `0011` vistas (US-401). Hito 6 conserva `0012` a `0014`.
- Los tests unitarios viven en `tests/domain/` (no existe `tests/unit/`).
- US-307 (Hito 3, épica nueva H3-E3): keepalive diario y backup semanal cifrado (D-35).

**Iteración 9 — herramientas del entrenador, planificación y monetización (2026-12-12):**

- Hito 7 (v1.2), US-701 a US-707: carga rápida y ficha ampliada (D-38, pendiente), apto
  médico con vencimiento calculado (D-39, RN-13), campanita de avisos calculada (D-40), clases
  recurrentes (D-08 pasa de "No" a "Sí"), alerta de inasistencias consecutivas (D-36, RN-14),
  exportar el mes a CSV (D-14 cambia) y resumen del mes para WhatsApp (D-37).
- Hito 8 (v1.3), US-801 a US-803: biblioteca de ejercicios desde el repo privado del autor
  (D-41), clases armadas con ejercicios y periodización (D-42). Bloqueado por ADR-05.
- Monetización (D-43, RN-15): todo gratis por ahora; el cobro futuro será con Mercado Pago
  Suscripciones. Evaluaciones periódicas al roadmap (D-44). Se descarta el número de camiseta.
- Varios entrenadores por categoría ya estaba cubierto por el Hito 6 (D-04): sin cambios.
- Salen del roadmap: sugerencia de baja (ahora US-705), clases recurrentes (US-704) y exportar
  a Excel (US-706).
- Nuevas entidades `exercises`, `session_exercises` y `category_month_goals`; nuevas columnas
  en `players`, `categories` y `clubs` (sección 4.1). Migraciones a numerar al implementar.

**Iteración 10 — rediseño D y estadísticas (2026-12-27):**

- Diseño nuevo de todas las pantallas, documentado en `docs/diseño.md`.
- Implementadas: US-401 (sin `player_seasons` ni `seed.sql`: los casos borde están en
  `tests/integration/stats.test.ts`), US-402, US-403 (sin el rango libre de fechas), US-404,
  US-503, la carga rápida de US-701 y US-702.
- US-702: en vez de un check bloqueado, la ficha y el plantel muestran "Apto al día hasta…",
  "Apto vencido" o "Sin apto", calculado con la fecha.
- Se suma el interanual (D-46), que no estaba en ninguna historia, y el listado del plantel para
  imprimir.
- Decisiones nuevas a controlar: D-45, D-46, D-47 y ADR-04.
- Migraciones: `0011` fue el keepalive, `0012` las vistas y `0013` el apto médico. El Hito 6 pasa
  a `0014` en adelante.

**Iteración 11 — trayectoria del jugador (2026-12-27):**

- Implementada: US-405. Cierra el Hito 4, salvo el rango libre de fechas del ranking (US-403).
- `player_seasons` tiene una fila por **pertenencia** y no por categoría, para que se vean las bajas
  y vueltas. El total por categoría coincide con el ranking anual (AC2, D-48).
- Los huecos se leen en las fechas de las filas; no hay una fila "Sin jugar".
- El buscador ignora acentos: suma la extensión `unaccent` y la función `search_club_players`.
- Migración `0014`. El Hito 6 pasa a `0015` en adelante.

**Iteración 12 — después de cargar datos reales (2026-12-29):**

- US-406: el club se abre en la temporada, con Mes e Interanual.
- D-45 cambia: antes contaba toda clase pasada; ahora, sólo la que tiene al menos un presente.
  Los porcentajes suben en los meses con clases sin cargar. Es la base para generar clases
  repetidas (US-704).
- Migración `0015`. El Hito 6 pasa a `0016` en adelante.
