# C · Dirección (estación 1)

**Lectura en una línea** (tastemaker, paso 1.25): shell de app + vista de datos · audiencia 4–6 personas de operaciones · visita diaria y larga · carril «herramienta técnica sobria» · varianza baja, movimiento mínimo, densidad alta, dirección de arte contenida.

## Referencias

Mobbin (`search_screens`) devolvió **«requiere plan de pago»**: no hubo referencias de apps reales por esa vía.
Sustituto: una búsqueda en `inspo` (sitios SaaS reales; son landings, pero varias enseñan la UI del producto) + apps conocidas de memoria (marcadas como *no vistas en esta sesión*).

| Referencia | Qué tomo |
|---|---|
| Featurebase (inspo, captura de su inbox de soporte) | Lista + conversación + detalles en paneles; la conversación es el centro del detalle |
| Design Maestro (inspo) | Filas compactas con atajos de teclado alineados a la derecha, monoespaciados |
| Linear (memoria) | Prioridad como icono de barras + texto, ids en mono, filas de ~36–40 px, hairlines en vez de sombras |
| Front / Zendesk (memoria) | SLA como columna propia con cuenta atrás y «vencido» destacado; estado como chip con texto |
| Dust (inspo) | Acento azul frío sobre blanco, sin degradados |

## Contrato

- **Tipografía**: IBM Plex Sans (400/500/600) para todo; IBM Plex Mono para ids, horas y atajos. Base 14 px, tabla 13.5 px, cifras con `tabular-nums`. Sin serif.
- **Color** (modo claro bloqueado; oscuro fuera de alcance del prototipo):
  - fondo `#F4F5F7`, superficie `#FFFFFF`, líneas `#E1E4E8` / `#C9CED6`
  - tinta `#14161A`, secundaria `#4A505B`, terciaria `#5F6672` (≥4.5:1 sobre fondo y superficie)
  - barra lateral grafito `#17191E`
  - acento cobalto `#2B46C9` (botón primario, foco, serie «abiertos»); serie «cerrados» `#00917F` (validada con `dataviz/validate_palette.js`: CVD ΔE 22.6)
  - estado = chip tintado con texto oscuro del mismo tono (nuevo azul, en curso violeta, esperando ámbar, resuelto verde); urgencia/SLA vencido `#B42318` siempre con icono + palabra
- **Densidad**: filas 40 px escritorio; tarjetas en móvil con objetivos ≥44 px. Escala de espacio 4/8/12/16/24. Radios 6 px (chips 4 px).
- **Componentes**: tabla nativa con `aria-sort`; filtros en una fila con chips de filtros activos quitables; detalle en cajón lateral (diálogo); formulario en diálogo; toasts en región `aria-live`.
- **Tono**: español de España, de producto, verbos concretos («Enviar respuesta», «Quitar filtros»). Sin exclamaciones ni emojis.
- **Movimiento**: solo cajón (180 ms, ease-out) y esqueleto; todo se anula con `prefers-reduced-motion`.
- **Antirreferencias**: crema + verde botella + serif cursiva; degradados índigo-morado; tarjetas con sombra suave.
