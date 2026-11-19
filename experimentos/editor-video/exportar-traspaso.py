#!/usr/bin/env python3
"""Arma, FUERA del repo, el «paquete de traspaso» de una creadora para la skill shortform-editing.

El script no lleva escritos los datos de la marca: paleta, fuentes, handle, textos de marca, logos y
miniaturas se leen en tiempo de ejecución de las carpetas que se le pasan. Solo las lecciones de oficio
(receta.md) son genéricas.

Uso (Python 3 estándar, sin dependencias):
    python exportar-traspaso.py [--marca CARPETA] [--referencias CARPETA] [--proto CARPETA]
                                [--licencia FICHERO] [--salida CARPETA] [--remate #RRGGBB] [--frase TEXTO]

Entradas solo de lectura. Nunca se copia ningún fichero `.env*`. La carpeta de salida se regenera
entera (solo ella; no toca nada fuera).
"""
import argparse
import json
import re
import shutil
import sys
from pathlib import Path

HOME = Path.home()
POR_DEFECTO = {
    "marca": r"D:\Usuario\Documents\GitHub\post-carmen\brand",
    "referencias": r"D:\Usuario\Documents\Editor IA\referencias",
    "proto": r"D:\Usuario\Documents\Editor IA\trabajo\reel-2026-11-17\proto",
    "salida": r"D:\Usuario\Documents\Editor IA\traspaso",
}
LICENCIA_SKILL = Path(__file__).resolve().parents[2] / "skills" / "shortform-editing" / "scripts" / "motor" / "fonts" / "OFL.txt"
# Familias OFL que se copian (nombre de fichero -> familia que se declara en estilo.json)
FUENTES = {"Outfit": "Outfit", "SourceSerif4": "Source Serif 4", "Caveat": "Caveat"}
HEX = re.compile(r"#[0-9a-fA-F]{6}\b")


def salir(msg):
    sys.exit(f"ERROR: {msg}")


def leer(p):
    return Path(p).read_text(encoding="utf-8-sig")


def copiar(origen, destino):
    """Copia un fichero (nunca .env*) creando carpetas."""
    origen = Path(origen)
    if origen.name.lower().startswith(".env"):
        salir(f"se negó a copiar {origen.name}")
    destino.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(origen, destino)


def escribir(p, texto):
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(texto, encoding="utf-8", newline="\n")


# ---------- lectura de la marca ----------

def paleta(theme):
    css = leer(theme)
    raiz = re.search(r":root\s*\{(.*?)\}", css, re.S)
    if not raiz:
        salir(f"no encuentro :root en {theme}")
    return {n: v.upper() for n, v in re.findall(r"--([a-z-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;", raiz.group(1))}


def remate_de(theme, textos):
    """Color de remate: la regla `em` del estilo tarjeta en theme.css; si no, cualquier hex junto a «remate» en los .md."""
    css = leer(theme)
    m = re.search(r"\.estilo-tarjeta\s+em\s*\{[^}]*?color:\s*(#[0-9a-fA-F]{6})", css)
    if m:
        return m.group(1).upper()
    for t in textos:
        m = re.search(r"remate[^\n#]{0,60}(#[0-9a-fA-F]{6})", t, re.I)
        if m:
            return m.group(1).upper()
    return None


def seccion(md, titulo_re):
    """Texto de una sección `## ...` del markdown (sin el encabezado) hasta la siguiente `## `."""
    m = re.search(r"^##\s+(" + titulo_re + r")[^\n]*\n(.*?)(?=^##\s|\Z)", md, re.S | re.M)
    return (m.group(1).strip(), m.group(2).strip()) if m else None


def handle_de(md):
    m = re.search(r"(?<![\w.])@[A-Za-z0-9_.]{3,}", md)
    return m.group(0).rstrip(".") if m else ""


def frase_de(md):
    """Última cursiva de la línea «Propuesta de valor» de MARCA.md (la idea de marca en una frase)."""
    for linea in md.splitlines():
        if re.search(r"propuesta de valor", linea, re.I):
            it = re.findall(r"\*([^*\n]+)\*", linea.replace("**", ""))
            if it:
                return it[-1].strip()
    return ""


def elegir_logo(marca):
    cand = sorted(p for p in marca.glob("abrazo-*") if p.suffix.lower() in (".png", ".svg"))
    if not cand:
        cand = sorted(p for p in marca.glob("*") if re.search(r"logo|abrazo", p.name, re.I) and p.suffix.lower() in (".png", ".svg"))
    # El cierre se dibuja sobre manchas claras: se prefiere la variante de tinta oscura.
    for p in cand:
        if re.search(r"berenjena|oscur|dark|negro", p.name, re.I):
            return p, cand
    return (cand[0] if cand else None), cand


NOTA_REFS = ("> Nota: los fotogramas citados como analisis/... (hojas de contacto y capturas) no se incluyen en este "
             "paquete: salen personas de otros creadores. Las rutas se dejan como texto para localizarlos en el análisis original.\n\n")


def referencias_md(texto):
    """Antepone la nota y deja las rutas de fotogramas como texto plano (sin código, enlaces ni imágenes)."""
    texto = re.sub(r"`((?:analisis/)?[\w\-/.]*(?:\.png|\.txt|/))`", r"\1", texto)
    texto = re.sub(r"`(hoja-refN-XX\.png|refN-transcripcion\.txt)`", r"\1", texto)
    texto = re.sub(r"!\[[^\]]*\]\(([^)]*)\)", r"\1", texto)
    texto = re.sub(r"\[([^\]]*)\]\(analisis/[^)]*\)", r"\1", texto)
    return NOTA_REFS + texto


def plan_relativo(valor):
    """Rutas absolutas del ordenador de origen -> rutas relativas al layout de la skill."""
    if isinstance(valor, dict):
        return {k: plan_relativo(v) for k, v in valor.items()}
    if isinstance(valor, list):
        return [plan_relativo(v) for v in valor]
    if isinstance(valor, str) and re.match(r"^[A-Za-z]:[/\\]", valor):
        partes = re.split(r"[/\\]", valor)
        if "miniaturas" in partes:
            return "reels/marca/miniaturas"
        if valor.lower().endswith((".mp4", ".mov")) and "proto" in partes:
            return "reels/exportados/ejemplo_v1.mp4"
        return "reels/trabajo/ejemplo/" + partes[-1]
    return valor


def plan_ejemplo(origen):
    d = plan_relativo(json.loads(leer(origen)))
    d = {"_nota": "Ejemplo de estructura de plan, no un plan para montar: las rutas son de muestra y no hay vídeo detrás. "
                  "Lleva \"aprobado\": false; un plan real solo se monta cuando la persona lo aprueba.", **d, "aprobado": False}
    if re.search(r"[A-Za-z]:[/\\]", json.dumps(d)):
        salir("quedan rutas absolutas en el plan de ejemplo")
    return json.dumps(d, ensure_ascii=False, indent=1) + "\n"


# ---------- documentos ----------

def doc_marca(md_marca, md_voz, col, fuentes, logo, handle, frase, remate):
    partes = ["# Marca", "",
              "Paquete de traspaso: la persona ya está presentada; la skill no hace la entrevista de marca. "
              "Lo de abajo sale de los ficheros de marca de la creadora.", ""]
    for titulo in (r"Quién habla", r"A quién le habla", r"Voz", r"Ética[^\n]*"):
        s = seccion(md_marca, titulo)
        if s:
            partes += [f"## {s[0]}", "", s[1], ""]
    partes += ["## Colores y fuentes en los reels", "",
               f"- Fondo {col['fondo']}, texto {col['texto']}, acento {col['acento']}, trazo {col['trazo']}, "
               f"suave {col['suave']}, extra {col['extra']} (ver `reels/marca/estilo.json`).",
               f"- Color de remate (palabras de cierre en las frases, cursiva o negrita): {remate}.",
               f"- Fuentes: títulos {fuentes['titulos']}, texto {fuentes['texto']}, manuscrita {fuentes['manuscrita']}, "
               f"subtítulos {fuentes['subtitulos']}.",
               f"- Logo: reels/marca/{logo} · Handle: {handle} · Frase de cierre: «{frase}»." if logo else
               f"- Handle: {handle} · Frase de cierre: «{frase}».", ""]
    if md_voz:
        partes += ["## Voz (cuaderno)", "",
                   "El cuaderno completo de voz está en `docs/wiki/reels/voz.md`. Lo literal de la creadora pesa más "
                   "que lo inferido.", ""]
    return "\n".join(partes).rstrip() + "\n"


RECETA = """# Receta de reels

Base: la mezcla de los prototipos **B** (tono cercano con humor, subtítulos grandes con trazo) y **C** (muy
visual, con recursos animados). El estilo A (editorial sobrio con pastillas de texto) gustó menos y no se usa.

## Qué gustó

- B y C, con la mezcla B + C: el tono de B y los recursos visuales de C.
- Las animaciones de C, las favoritas: miniaturas de reels que se apilan detrás de la cabeza (`noise`),
  abanico de móviles (`phone-fan`), muro de reels con contador, contador de vistas, campana de Gauss, personas
  («no eres la única») y el móvil que se apaga al final.
- Más visual y menos texto: como mucho **dos frases grandes** en todo el reel.

## Estructura

| Tramo | Qué lleva |
|---|---|
| Gancho (0-3 s) | un efecto fuerte desde el primer fotograma (`noise` o `phone-fan`), un golpe de cámara en la palabra clave |
| Planteamiento (3-10 s) | un recurso visual que explique la situación sin texto (`reels-muro`, `vistas`, `movil-feed`) |
| Desarrollo | un recurso cada 5-8 s, alternando lados y tipos (`campana`, `personas`, `doodle`, `subrayado-circulo`, una tarjeta si hay lista o contraste); empujes de cámara suaves entre recursos |
| Remate | la primera de las dos frases grandes (`frase-remate` o `palabra-caja`), o un efecto de palabra detrás de la cabeza |
| Salida | `movil-feed` con `apagar` si encaja con el mensaje |
| Cierre (2,5-3 s) | `cierre-firma` con logo, handle y frase de `estilo.json`; `congelar_final` si la última palabra queda pegada al corte |

Ejemplo real de esta mezcla: `docs/raw/reels/ejemplo-plan-C.json` (plan del prototipo C).

## Lecciones

- **Subtítulos abajo**, en el tercio inferior, nunca bajo la barbilla: se leen peor y tapan la cara. Es la
  corrección que más se ha repetido.
- **La cara se mueve** durante el vídeo: los recursos y los subtítulos no se colocan con una sola medida de la
  cara; se mide en el vídeo cortado y se deja margen.
- **Pedir el vídeo en la mejor calidad** posible (el original de la cámara, no el reenviado por mensajería):
  los zooms de cámara y los recortes a 9:16 pierden definición con vídeo comprimido.
- **Ética:** no ridiculizar diagnósticos ni a quien los tiene; humor sobre la situación, nunca sobre la persona.
  No etiquetar al espectador. Temas de riesgo, en tono serio.
- **Sin emojis** en pantalla: para eso están `doodle` y los dibujos.
- Muchos rótulos grandes hacen que el reel parezca una presentación: dos como mucho.

## Defectos conocidos

- Las tarjetas bajo la barbilla ocultan los subtítulos; solo cuando lo dicho y lo escrito coinciden, y no más
  de 2-3 por reel.
- Un efecto nuevo cada pocos segundos agota: 1-3 efectos `fx` por reel, de 1,5-4 s.
- Ningún tramo de más de 6 s sin recurso, efecto o movimiento de cámara.
- Las miniaturas de ejemplo de `reels/marca/miniaturas/` son inventadas: sustitúyelas por las de la persona
  cuando las tenga (sin caras de terceros).
"""


def leeme(salida_nombre, tiene_voz, fuentes_ok):
    voz = "\n| `docs/wiki/reels/voz.md` | El cuaderno de voz de la creadora (cómo habla, ganchos que funcionaron). |" if tiene_voz else ""
    return f"""# Paquete de traspaso para reels

Esto es lo que ya se sabe de la creadora, para que la skill de reels **no repita la entrevista de marca**.
No es un proyecto: son carpetas para copiar dentro del proyecto nuevo. Los datos de marca y los vídeos no van
nunca a un repositorio público.

## Qué hay y para qué sirve

| Carpeta o fichero | Qué es |
|---|---|
| `docs/wiki/reels/marca.md` | Quién es, a quién habla, voz y ética, colores y fuentes. |
| `docs/wiki/reels/receta.md` | La receta de edición (mezcla B + C), lo que gustó, defectos y lecciones. |
| `docs/wiki/reels/referencias.md` | El análisis de las tres referencias de edición (solo texto, sin los vídeos ni los fotogramas). |{voz}
| `docs/raw/reels/ejemplo-plan-C.json` | Un plan del prototipo C como ejemplo de estructura (rutas de muestra, `aprobado: false`): no es un plan para montar. |
| `reels/marca/estilo.json` | Colores, fuentes, logo, handle y frase de cierre; lo lee el motor. |
| `reels/marca/` (logos) | Los logos de la marca. |
| `reels/marca/fuentes/` | Las fuentes de la marca ({', '.join(fuentes_ok)}) con su licencia. |
| `reels/marca/miniaturas/` | Miniaturas de ejemplo (inventadas) para las tarjetas de reels. |

## Qué copiar y dónde

1. Copia la carpeta `docs/` y la carpeta `reels/` de este paquete a la **raíz del proyecto nuevo** (si ya
   existen, se mezclan; no se pisa nada que no sea de reels).
2. No copies este `LEEME.md` si no quieres; es solo la explicación.
3. Deja tus vídeos en bruto en `reels/brutos/` y pide a Claude que edite un reel: la skill detecta que ya
   hay marca, estilo, receta y referencias, y se salta la entrevista.
4. Si cambias algo de la marca, edita `reels/marca/estilo.json` y `docs/wiki/reels/marca.md`.

Generado por `experimentos/editor-video/exportar-traspaso.py`; se puede volver a ejecutar (regenera solo
la carpeta `{salida_nombre}`).
"""


# ---------- principal ----------

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--marca", default=POR_DEFECTO["marca"], help="carpeta brand/ con MARCA.md, VOZ.md, theme.css, logos y fonts/")
    ap.add_argument("--referencias", default=POR_DEFECTO["referencias"], help="carpeta con analisis.md")
    ap.add_argument("--proto", default=POR_DEFECTO["proto"], help="carpeta proto/ con plan_C.json y C/miniaturas/")
    ap.add_argument("--licencia", default=str(LICENCIA_SKILL), help="OFL.txt a usar si las fuentes no traen la suya")
    ap.add_argument("--salida", default=POR_DEFECTO["salida"], help="carpeta de salida (se regenera)")
    ap.add_argument("--remate", help="color de remate #RRGGBB si no se encuentra en los ficheros de marca")
    ap.add_argument("--frase", help="frase de cierre si no se deduce de MARCA.md")
    a = ap.parse_args()

    marca, refs, proto, salida = Path(a.marca), Path(a.referencias), Path(a.proto), Path(a.salida)
    for p, n in ((marca / "MARCA.md", "MARCA.md"), (marca / "theme.css", "theme.css"), (refs / "analisis.md", "analisis.md"),
                 (proto / "plan_C.json", "plan_C.json")):
        if not p.is_file():
            salir(f"falta {n} ({p})")

    md_marca = leer(marca / "MARCA.md")
    md_voz = leer(marca / "VOZ.md") if (marca / "VOZ.md").is_file() else ""
    pal = paleta(marca / "theme.css")
    falta = [k for k in ("lavanda", "blanco-roto", "beige", "salvia", "berenjena") if k not in pal]
    if falta:
        salir(f"theme.css no define {', '.join(falta)} en :root")
    remate = (a.remate or remate_de(marca / "theme.css", [md_marca, md_voz]) or "").upper()
    if not HEX.fullmatch(remate):
        salir("no encuentro el color de remate en theme.css, MARCA.md ni VOZ.md; pásalo con --remate #RRGGBB")

    # Asignación de colores: fondo claro, texto sobre vídeo claro (con trazo oscuro), acento del color principal.
    col = {"fondo": pal["blanco-roto"], "texto": pal["blanco-roto"], "acento": pal["lavanda"],
           "trazo": pal["berenjena"], "suave": pal["beige"], "extra": pal["salvia"]}

    # Fuentes OFL
    fdir = marca / "fonts"
    ttf = [p for p in sorted(fdir.glob("*.ttf")) if p.name.lower().startswith(tuple(k.lower() for k in FUENTES))] if fdir.is_dir() else []
    if not ttf:
        salir(f"no hay fuentes Outfit / Source Serif 4 / Caveat en {fdir}")
    fuentes = {"titulos": "Outfit", "texto": "Source Serif 4", "manuscrita": "Caveat", "subtitulos": "Outfit"}

    logo, logos = elegir_logo(marca)
    handle = handle_de(md_marca) or handle_de(md_voz)
    frase = a.frase or frase_de(md_marca)
    if not handle:
        salir("no encuentro el @handle en MARCA.md")

    # Regenerar solo la carpeta de salida
    if salida.name.lower() != "traspaso" and not (salida / ".traspaso").exists() and salida.exists() and any(salida.iterdir()):
        salir(f"{salida} no parece una carpeta de traspaso (ni se llama «traspaso» ni tiene .traspaso); no la borro.")
    if salida.exists():
        shutil.rmtree(salida)
    salida.mkdir(parents=True)
    rm = salida / "reels" / "marca"
    wiki = salida / "docs" / "wiki" / "reels"

    # reels/marca: logos, fuentes (+ OFL), miniaturas, estilo.json
    for p in logos:
        copiar(p, rm / p.name)
    for p in ttf:
        copiar(p, rm / "fuentes" / p.name)
    ofl = [p for p in sorted(fdir.glob("*")) if re.search(r"OFL|LICEN", p.name, re.I) and p.is_file()]
    if ofl:
        for p in ofl:
            copiar(p, rm / "fuentes" / p.name)
    else:
        copiar(a.licencia, rm / "fuentes" / "OFL.txt")
    minis = sorted((proto / "C" / "miniaturas").glob("*.png"))
    for p in minis:
        copiar(p, rm / "miniaturas" / p.name)
    estilo = {"colores": col, "fuentes": fuentes, "logo": logo.name if logo else "", "handle": handle, "cierre": {"frase": frase}}
    escribir(rm / "estilo.json", json.dumps(estilo, ensure_ascii=False, indent=2) + "\n")

    # docs
    escribir(wiki / "marca.md", doc_marca(md_marca, md_voz, col, fuentes, logo.name if logo else "", handle, frase, remate))
    escribir(wiki / "receta.md", RECETA)
    escribir(wiki / "referencias.md", referencias_md(leer(refs / "analisis.md")))
    if md_voz:
        escribir(wiki / "voz.md", md_voz)
    escribir(salida / "docs" / "raw" / "reels" / "ejemplo-plan-C.json", plan_ejemplo(proto / "plan_C.json"))
    escribir(salida / "LEEME.md", leeme(salida.name, bool(md_voz), [v for v in FUENTES.values()]))

    print(f"Paquete generado en {salida}")
    print(f"  colores: {col}")
    print(f"  remate: {remate} · handle: {handle} · logo: {logo.name if logo else '-'} · miniaturas: {len(minis)}")


if __name__ == "__main__":
    main()
