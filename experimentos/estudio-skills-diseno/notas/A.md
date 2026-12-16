# Variante A — grupo de control (sin skill)

**Método:** ninguno. Sin skills de diseño, sin MCP de referencias (inspo/mobbin/stitch), sin buscar nada.
Primer impulso ante «hazme una landing bonita para Symplia».

## Qué aportó la skill/método
Nada: es la línea base. Sirve para medir qué cambia cada skill respecto al «IA por defecto».

## Qué hice por mi cuenta
- HTML + CSS a mano, un archivo, sin JS. Inter (Google Fonts), paleta índigo→violeta (#4f46e5 → #7c3aed), grises slate.
- Nav fija con blur, hero centrado con pastilla, H1 con palabra en degradado, 2 CTA y nota «sin compromiso».
- Servicios en 3 tarjetas con icono SVG en cuadradito y lista de checks; 4 pasos en tarjetas con círculo numerado;
  cifras dentro de un bloque con degradado; testimonio centrado con 5 estrellas y avatar de iniciales;
  FAQ con `<details>`; CTA final en caja oscura con resplandor violeta; pie de una línea.
- Responsive con dos breakpoints (900 y 560 px).
- Un arreglo tras mirar la captura: la nota bajo los CTA heredaba el tamaño del párrafo del hero (especificidad).
- Script de capturas reutilizable: `notas/capturar.cjs <letra>` (.cjs porque el package.json raíz es `type: module`).

## Tiempo aproximado
~10 min (escritura de un tirón + 1 corrección).

## Problemas encontrados
- Ninguno del método (no hay). Solo el conflicto ESM/CJS del script y el bug de especificidad de `.hero-note`.

## Autocrítica: qué parece «hecho con IA» (casi todo, a propósito)
- Degradado índigo→violeta en logo, botones, números de paso, avatar, bloque de cifras y texto del H1: el color firma de las landings generadas.
- Inter 800 con tracking negativo, hero centrado con pastilla «● categoría» encima: plantilla SaaS 2023.
- Estructura simétrica y predecible: eyebrow en mayúsculas + H2 + subtítulo centrado, repetido en cada sección.
- Rejillas de tarjetas idénticas (3 y 4) con borde gris, radio 16 y hover que sube; iconos genéricos tipo Lucide en cuadrito lavanda.
- Copys de relleno: «Números que hablan por sí solos», «en piloto automático», «se centre en lo que importa», «No te dejamos solo».
- Estrellas ★★★★★ y avatar de iniciales en degradado: testimonio de plantilla, poco creíble.
- Sin imagen, sin textura, sin nada que diga «España» ni «pyme»: podría ser cualquier SaaS de cualquier país.
- Hero con mucho blanco vacío bajo el pliegue a 1440 (el contenido acaba a 2/3 de la pantalla).
- Lo que sí está bien: limpio, legible, tildes correctas, responsive sin roturas, jerarquía clara.
