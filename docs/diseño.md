# Diseño de la aplicación

Cómo se ve y se comporta la app, y por qué. Es el "diseño D": salió de mezclar tres modelos
(uno profesional y dos creativos). Los valores exactos viven en `src/app/globals.css`; este
documento explica cuándo usar cada uno.

## Para quién

Un entrenador, parado en la cancha, con el celular en una mano y poca atención disponible.
Después, sentado, mira cómo viene el mes o imprime una hoja para el club.

De ahí salen las reglas:

- **Lo primero es tomar asistencia.** "Hoy" abre la app y lleva a la lista en un toque.
- **Se usa con una mano.** Todo lo que se toca mide al menos 44 px. "Guardar" queda siempre a la
  vista.
- **Sólo modo claro.** Al sol, el fondo blanco se lee mejor.
- **360 px es el ancho mínimo.** Ninguna pantalla se desplaza hacia el costado; las tablas anchas
  se desplazan dentro de su caja, con el nombre fijo.

## Color

| Token         | Valor     | Uso                                               |
| ------------- | --------- | ------------------------------------------------- |
| `foreground`  | `#12181b` | Texto y botón principal                           |
| `accent`      | `#0f5c6e` | Petróleo: presente, links y el número principal   |
| `muted`       | `#5b6469` | Texto secundario                                  |
| `tint`        | `#e3f0f3` | Fondo de "Nuevo" y "En prueba"                    |
| `track`       | `#e9edef` | Fondo de barras y selectores                      |
| `line`        | `#e4e8ea` | División entre filas                              |
| `line-strong` | `#869196` | Borde de campos y botones secundarios             |
| `ball`        | `#f07a3c` | Naranja: **sólo** la pelota                       |
| `previous`    | `#a3b0b5` | Temporada anterior en el interanual               |
| `warning`     | `#8a2a12` | "Sin apto" y "Apto vencido", sobre `warning-tint` |
| `danger`      | `#a8231a` | Errores y acciones que borran o dan de baja       |

El color nunca va solo: presente y ausente también cambian de forma, y cada barra tiene su número
al lado.

**La lámina brillante es un premio.** Aparece únicamente en quien vino a todas las clases dadas en
el mes, con 4 clases o más (`isPerfect` en `src/domain/stats.ts`). Si se usa de adorno, pierde el
sentido.

## Tipografía

Schibsted Grotesk para todo, en 400, 600 y 700. Los números que se comparan en columnas usan
`tabular-nums`, para que las cifras queden alineadas.

| Uso                  | Tamaño  |
| -------------------- | ------- |
| Número principal     | 72 px   |
| Título de página     | 28 a 36 |
| Título de sección    | 20 a 24 |
| Texto                | 16      |
| Campos de formulario | 17      |
| Detalle, encabezados | 13 a 15 |

Los campos no bajan de 16 px: con menos, el iPhone hace zoom al tocarlos.

## Formas

- Listas separadas por líneas, sin tarjetas. La línea oscura de 1,5 px marca dónde empieza una
  lista o una tabla.
- Bordes redondeados: 10 px en botones, 9 en campos, 16 a 18 en paneles.
- Un solo botón oscuro por pantalla: la acción principal. El resto lleva borde.
- Lo que borra va al final de la página, separado y en rojo.

## Cómo se marca la asistencia

| Marca          | Significado                                                      |
| -------------- | ---------------------------------------------------------------- |
| Cuadrado lleno | Vino                                                             |
| Raya           | Faltó                                                            |
| Cuadrado vacío | Vino, en una clase de prueba                                     |
| Nada           | No estaba en la categoría ese día, o la clase todavía no se tomó |

En la toma de asistencia, los cuadraditos junto al nombre son las clases anteriores del mes.
Ahí el vacío es una falta: no hay lugar para la raya.

## Pantallas

| Pantalla         | Qué responde                                                      |
| ---------------- | ----------------------------------------------------------------- |
| Clubes           | ¿Qué clase tengo hoy? ¿Cómo viene cada categoría?                 |
| Club             | ¿Cuántos jugadores tengo en total? ¿Cuántos son nuevos o dejaron? |
| Mes              | ¿Cómo vino el grupo este mes? ¿Quién a todas y quién poco?        |
| Tomar asistencia | ¿Quién vino? Con ‹ y › se pasa a la clase de al lado              |
| Jugadores        | ¿Quiénes son? ¿A quién le falta el apto? Un toque para llamar     |
| Ficha            | Todos los datos de un jugador                                     |
| Jugadores (club) | ¿En qué categoría está cada persona? Buscador por apellido        |
| Trayectoria      | ¿Por qué categorías pasó un jugador y cuánto vino en cada una?    |
| Estadísticas     | Mes, Año e Interanual (contra la temporada anterior)              |
| Informes         | Hojas A4 para guardar como PDF: mes, año y listado del plantel    |

La toma de asistencia y la ficha no llevan las pestañas de la categoría: en el celular le sacaban
lugar a la lista.

## Movimiento

- La pelota rueda por la línea cuando se marca un presente, y cae sobre su barra en los gráficos.
- Los paneles suben desde abajo.
- Nada se mueve al imprimir ni si el sistema pide menos movimiento (`prefers-reduced-motion`).

## Informes en PDF

Se arman con la hoja de estilos de impresión y "Guardar como PDF" del navegador (ADR-04). Cada
hoja (`ReportSheet`) tiene título, fecha y número. El listado del plantel no lleva teléfonos ni
aptos médicos: es una hoja que circula y son datos de menores (D-32).

## Textos

Rioplatense, con voseo, y con las palabras del entrenador: "vino", "faltó", "dejó". Un botón dice
lo que hace ("Guardar", "Dar de baja"). Una pantalla vacía explica el próximo paso.
