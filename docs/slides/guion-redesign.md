# Guion: `redesign`, el rediseño completo de interfaz en cascada

**Para quién:** quien quiere mejorar la interfaz de su proyecto sin saber qué skill de diseño toca.
**Qué tiene que quedar claro de un vistazo:** para qué sirve, cómo se usa (un comando) y los pasos exactos.
**Estilo de las figuras:** el design system «harness». Fondo blanco, tarjetas gris casi blanco, flechas en tinta, rombos de decisión en ocre y riesgos en rojo teja. Sin emojis. Los nombres de skill van en mono.

> Los diagramas están en Mermaid para que se vea la estructura. El diseñador los redibuja con el estilo; lo que tiene que respetar son las cajas, el orden y las flechas.

---

## Slide 1 · Portada

**Título:** `/redesign`
**Subtítulo:** Rediseña tu interfaz entera con un solo comando.

**Figura:** una pantalla «antes» (gris, apagada) y una «después» (limpia, con jerarquía), unidas por una flecha con el texto `/redesign`.

---

## Slide 2 · El problema

**Título:** Hay más de 30 skills de diseño, y no sabes cuál lanzar

**Puntos:**
- Tipografía, color, movimiento, crítica, inspiración… cada una es una skill distinta.
- Se solapan entre sí, así que lanzar la equivocada empeora el resultado.
- Lanzarlas de una en una lleva horas, y nadie junta los resultados.

**Figura:** una persona delante de un menú enorme de skills desordenadas, con flechas en todas direcciones.

**Nota del presentador:** «Antes tenías que saber qué pedir. Ahora no».

---

## Slide 3 · Para qué sirve

**Título:** Una skill que orquesta todo el rediseño

**Puntos:**
- **Analiza** tu interfaz desde 5 ángulos a la vez.
- **Te deja elegir** la dirección de estilo y qué arreglar primero.
- **Te enseña un prototipo** antes de tocar tu código.
- **Lo programa** solo cuando dices que sí.

**Remate:** Tú decides. Ella hace el trabajo.

---

## Slide 4 · Cómo se usa

**Título:** Escribes un comando. Nada más.

**Figura:** una terminal oscura:

```
$ /redesign
→ PRODUCT.md no existe: lo creo a partir del código
→ DESIGN.md no existe: documento el sistema visual actual
→ Capturas «antes»: 6 pantallas
→ Lanzando 5 análisis en paralelo…
```

**Puntos:**
- Sin argumentos.
- No te pregunta qué análisis lanzar: lanza los 5.
- Requisito: tener `impeccable` instalada (`npx impeccable install`).

---

## Slide 5 · El workflow entero

**Título:** Siete pasos, y solo dos te piden algo

**Figura (diagrama principal del deck):**

```mermaid
flowchart TD
    A([/redesign]) --> B[1 · Contexto<br/>crea PRODUCT.md y DESIGN.md si faltan]
    B --> C[2 · Capturas «antes»]
    C --> D[3 · Cinco análisis en paralelo]
    D --> E{4 · Eliges<br/>dirección y prioridades}
    E --> F[5 · Prototipo HTML navegable]
    F --> G{6 · Antes vs después<br/>¿te convence?}
    G -- No --> E
    G -- Sí --> H[7 · Programar]
    H --> I([Interfaz rediseñada])
```

**Leyenda:** las cajas son automáticas y los rombos son tus decisiones. El código no se toca hasta el paso 7.

---

## Slide 6 · Paso 1: el contexto se crea solo

**Título:** Antes de diseñar, el agente aprende para quién es

```mermaid
flowchart LR
    A{¿Existe PRODUCT.md?} -- No --> B[Lo crea<br/>leyendo el código]
    A -- Sí --> C[Lo usa]
    D{¿Existe DESIGN.md?} -- No --> E[Documenta el<br/>sistema visual actual]
    D -- Sí --> F[Lo usa]
```

**Puntos:**
- `PRODUCT.md`: para quién es y qué hace.
- `DESIGN.md`: cómo se ve hoy (colores, tipografía, componentes).
- No te pregunta nada: lo deduce del código.

**Nota del presentador:** «Sin estos dos ficheros, cualquier crítica de diseño es a ciegas».

---

## Slide 7 · Paso 2: la foto del antes

**Título:** Se guarda cómo está hoy, para comparar al final

**Figura:** una fila de capturas de las pantallas principales, con la etiqueta «antes» en cada una.

---

## Slide 8 · Paso 3: cinco especialistas a la vez

**Título:** Cinco análisis en paralelo, cada uno en su propio espacio

```mermaid
flowchart TD
    R([redesign]) --> C1[Crítica]
    R --> C2[Tipografía]
    R --> C3[Color]
    R --> C4[Movimiento]
    R --> C5[Galería]
    C1 --> O1[Problemas UX<br/>por prioridad]
    C2 --> O2[Escala<br/>tipográfica]
    C3 --> O3[Paleta<br/>y tokens]
    C4 --> O4[Dónde animar,<br/>dónde quitar, qué curvas]
    C5 --> O5[3 direcciones<br/>de estilo]
```

**Puntos:**
- Cada uno es un subagente en un worktree aislado: no se pisan.
- Todos reciben el `PRODUCT.md` y el `DESIGN.md`.
- **Solo entregan hallazgos.** Ninguno toca código.

---

## Slide 9 · De dónde sale lo que sabe cada especialista

**Título:** Impeccable y Emil Kowalski, cada uno en lo suyo

| Especialista | Lee de Impeccable | Usa de Emil Kowalski | Entrega |
|---|---|---|---|
| Crítica | `critique`, `audit` | — | Lista de problemas UX por prioridad |
| Tipografía | `typography`, `hierarchy` | — | Propuesta con escala |
| Color | `color`, `dark-mode` | — | Paleta nueva y tokens |
| **Movimiento** | `motion`, `performance` | **`choreograph`, `animation-performance`** (y `animar`) | Dónde animar, dónde quitar y con qué curvas |
| Galería | `style-guide`, `inspiration` | — (usa `tastemaker`) | 3 direcciones con referencias |

**Figura:** dos columnas de fuentes («Impeccable: los capítulos de diseño» y «Emil Kowalski: el movimiento») con flechas a los 5 especialistas. Las de Emil solo llegan a Movimiento.

**Remate:** Impeccable pone el criterio de diseño. Emil, el del movimiento.

---

## Slide 10 · Dónde entra Emil Kowalski

**Título:** El movimiento lo decide quien más sabe de movimiento

```mermaid
flowchart LR
    M[Especialista<br/>de movimiento] --> CH[choreograph<br/>orden y ritmo<br/>de las entradas]
    M --> AP[animation-performance<br/>que no dé tirones]
    M --> AN[animar<br/>construir la animación]
    CH --> P[Propuesta:<br/>dónde animar, dónde quitar,<br/>qué curvas]
    AP --> P
    AN --> P
    P --> S7[Paso 7:<br/>se programa con<br/>animar y choreograph]
```

**Puntos:**
- En el paso 3, **analiza**: qué animar, qué sobra y qué curva usar.
- En el paso 7, **construye**: `animar` y `choreograph` aplican lo elegido.
- Criterio de Emil: una animación tiene que tener un propósito. Si no lo tiene, se quita.

---

## Slide 11 · Paso 4: tú eliges

**Título:** Cinco informes en una tabla. Tú decides qué se queda

```mermaid
flowchart TD
    T[Tabla resumen<br/>de los 5 informes] --> D1{¿Qué dirección<br/>de estilo?}
    D1 --> A1[Dirección A]
    D1 --> A2[Dirección B]
    D1 --> A3[Dirección C]
    T --> D2{¿Qué hallazgos<br/>van primero?}
```

**Puntos:**
- De las 3 direcciones de la galería, eliges una.
- De los problemas encontrados, priorizas cuáles se arreglan.

---

## Slide 12 · Pasos 5 y 6: ver antes de tocar

**Título:** Un prototipo navegable, y el antes al lado

**Figura:** dos pantallas lado a lado: «antes» (la captura del paso 2) y «prototipo» (el HTML nuevo). Debajo, un rombo «¿Te convence?», con la salida «Sí» hacia el paso 7 y «No» de vuelta al paso 4.

**Puntos:**
- El prototipo es HTML aparte: tu código sigue intacto.
- Si no te convence, vuelves a elegir. No se ha perdido nada.

---

## Slide 13 · Paso 7: programar, y solo entonces

**Título:** Con tu sí, se aplica con las skills de pulido y movimiento

```mermaid
flowchart LR
    OK([Tu sí]) --> P1[Pulido<br/>revision-interfaz<br/>mejor-*]
    OK --> P2[Movimiento<br/>animar<br/>choreograph]
    P1 --> F([Interfaz<br/>rediseñada])
    P2 --> F
```

**Puntos:**
- `revision-interfaz` junta las `mejor-*`: accesibilidad, layout, redacción, tipografía, color y acabado.
- `animar` y `choreograph` aplican el movimiento que se decidió en el paso 3.

---

## Slide 14 · Lo que no hace

**Título:** Tres cosas que no hace, a propósito

- ✗ No te pregunta qué análisis lanzar: los lanza todos.
- ✗ No te pregunta por `PRODUCT.md` ni `DESIGN.md`: los crea si faltan.
- ✗ No toca tu código sin que hayas aprobado el prototipo.

**Figura:** tres tarjetas en rojo teja tenue, cada una con su ✗.

---

## Slide 15 · Resumen

**Título:** Un comando, cinco especialistas, dos decisiones tuyas

```mermaid
flowchart LR
    A([/redesign]) --> B[Analiza<br/>5 en paralelo] --> C{Eliges} --> D[Prototipo] --> E{Apruebas} --> F([Se programa])
```

**Remate:** Tú decides qué se queda. El agente hace el resto.
