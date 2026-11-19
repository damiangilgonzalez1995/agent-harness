"""Montaje final de un reel a partir de un plan APROBADO.

Uso:  python montar.py RUTA/plan.json --salida-dir RUTA/exportados [--carpeta "RUTA/Editor IA"]

Fases: cortes extra → subtítulos (Whisper sobre el clip ya cortado) → efectos (fx.py) →
animaciones (HyperFrames) → subtítulos dentro del vídeo (mi-estilo.json) → exportar 1080x1920 a -14 LUFS.
Cada render es <nombre>_vN.mp4 con N nuevo: nunca se pisa una versión anterior.
Sale con código 3 (y sin renderizar) si el plan no tiene "aprobado": true.
"""
import argparse
import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
import editor  # noqa: E402
import plan as planes  # noqa: E402

SKILLS = AQUI.parent.parent
FX = SKILLS / "efectos" / "scripts" / "fx.py"
PLANTILLAS = SKILLS / "animaciones" / "plantillas"
DURACION_ANIM = 2.5


def siguiente_version(carpeta, nombre):
    carpeta = Path(carpeta)
    n = 1
    patron = re.compile(re.escape(nombre) + r"_v(\d+)\.mp4$")
    if carpeta.exists():
        hechos = [int(m.group(1)) for f in carpeta.iterdir() if (m := patron.match(f.name))]
        n = max(hechos, default=0) + 1
    return carpeta / f"{nombre}_v{n}.mp4"


def fase(texto):
    print("· " + texto, flush=True)


def intentar(funcion, *args):
    """Ejecuta una orden de editor.py que puede llamar a fallar() (sys.exit); devuelve (ok, resultado)."""
    try:
        return True, funcion(*args)
    except SystemExit:
        return False, None


def leer_estilo(carpeta_editor):
    p = Path(carpeta_editor) / "referencias" / "mi-estilo.json" if carpeta_editor else None
    try:
        return json.loads(p.read_text(encoding="utf-8-sig")) if p and p.exists() else {}
    except Exception:
        return {}


# ---------------------------------------------------------------- fases
def fase_cortes(datos, carpeta, trabajo):
    video = carpeta / datos["clip"]
    final = trabajo / "final.mp4"
    total = editor.duracion(str(video))
    quedan = planes.tramos_que_quedan(datos["cortes_extra"], total)
    if datos["cortes_extra"]:
        editor.renderizar_tramos(str(video), quedan, str(final), editor.tiene_video(str(video)))
        fase(f"cortes: {len(datos['cortes_extra'])} cortes extra, {total:.1f} s → {editor.duracion(str(final)):.1f} s")
    else:
        shutil.copyfile(video, final)
        fase("cortes: sin cortes extra")
    return final


def escribir_srt(palabras, srt, max_palabras=4, mayusculas=False):
    lineas = []
    for i, g in enumerate(editor.agrupar(palabras, max_palabras), 1):
        ini, fin = g[0]["ini"], max(g[-1]["fin"], g[0]["ini"] + 0.3)
        texto = " ".join(x["p"] for x in g)
        texto = texto.upper() if mayusculas else texto
        lineas.append(f"{i}\n{editor.hms(ini)} --> {editor.hms(fin)}\n{texto}\n")
    Path(srt).write_text("\n".join(lineas), encoding="utf-8")
    editor.lado(srt, "", ".palabras.json").write_text(json.dumps(palabras, ensure_ascii=False, indent=0),
                                                     encoding="utf-8")
    return str(srt)


def fase_subtitulos(final, estilo, palabras_json, cortes):
    """Si existe <clip>.palabras.json (la transcripción revisada), se reutiliza moviendo los tiempos tras los
    cortes extra; así no se pierden las correcciones. Si no, se transcribe final.mp4 con Whisper."""
    sub = estilo.get("subtitulos", {}) if isinstance(estilo, dict) else {}
    max_p, mayus = int(sub.get("palabras", 4)), bool(sub.get("mayusculas", False))
    if palabras_json.exists():
        palabras = []
        for w in json.loads(palabras_json.read_text(encoding="utf-8-sig")):
            nuevo = planes.remapear_tramo(float(w["ini"]), float(w["fin"]), cortes)
            if nuevo:
                palabras.append({"p": w["p"], "ini": nuevo[0], "fin": nuevo[1]})
        if palabras:
            fase(f"subtítulos: {len(palabras)} palabras de {palabras_json.name} (transcripción revisada)")
            return escribir_srt(palabras, final.with_suffix(".srt"), max_p, mayus)
    if not editor.tiene_audio(str(final)):
        fase("subtítulos: el clip no tiene sonido; sigo sin subtítulos")
        return None
    args = argparse.Namespace(entrada=str(final), salida=None, idioma=sub.get("idioma", "es"),
                              palabras=max_p, mayusculas=mayus)
    ok, res = intentar(editor.cmd_subtitulos, args)
    if not ok:
        fase("subtítulos: no se han podido sacar (arriba está el motivo); sigo sin subtítulos")
        return None
    if not res[1]:
        fase("subtítulos: no se ha oído ninguna palabra; sigo sin subtítulos")
        return None
    fase(f"subtítulos: {len(res[1])} palabras")
    return res[0]


def fase_efectos(datos, entrada, trabajo):
    efectos = []
    for t in datos["tramos"]:
        e = t.get("efecto")
        if not e:
            continue
        nuevo = planes.remapear_tramo(float(t["ini"]), float(t["fin"]), datos["cortes_extra"])
        if nuevo is None:
            fase(f"efectos: AVISO «{e['fx']}» cae entero dentro de un corte; lo quito")
            continue
        efectos.append({"fx": e["fx"], "start": nuevo[0], "end": nuevo[1], **(e.get("opts") or {})})
    if not efectos:
        fase("efectos: ninguno")
        return entrada
    if not FX.exists():
        editor.fallar("no encuentro la skill de efectos (efectos/scripts/fx.py).")
    plan_fx = trabajo / "efectos.json"
    plan_fx.write_text(json.dumps({"effects": efectos}, ensure_ascii=False, indent=1), encoding="utf-8")
    salida = trabajo / "con_efectos.mp4"
    fase(f"efectos: {', '.join(e['fx'] for e in efectos)} (puede tardar varios minutos)")
    r = subprocess.run([sys.executable, str(FX), "--plan", str(plan_fx), str(entrada), str(salida)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", env=editor.entorno_motor())
    if r.returncode or not salida.exists():
        editor.fallar("fx.py no pudo aplicar los efectos: " + (r.stdout + r.stderr).strip()[-500:])
    return salida


def composicion_animaciones(capas, total, destino):
    """Escribe en destino/ una composición HyperFrames: el clip a pantalla completa y una capa por animación."""
    destino.mkdir(parents=True, exist_ok=True)
    scripts, divs, llamadas = [], [], []
    for i, (estilo, ini, dur, texto) in enumerate(capas):
        origen = PLANTILLAS / estilo / "anim.js"
        if not origen.exists():
            editor.fallar(f"no encuentro la plantilla de animación «{estilo}» ({origen}).")
        shutil.copyfile(origen, destino / f"anim-{estilo}.js")
        if f"anim-{estilo}.js" not in scripts:
            scripts.append(f"anim-{estilo}.js")
        divs.append(f'<div id="capa{i}" class="clip capa" data-start="{ini:.3f}" data-duration="{dur:.3f}" '
                    f'data-track-index="{i + 1}"></div>')
        llamadas.append(f'window.ANIM[{json.dumps(estilo)}](tl, document.getElementById("capa{i}"), {ini:.3f}, '
                        f'{json.dumps(texto, ensure_ascii=False)});')
    pagina = f"""<!doctype html>
<html lang="es" data-resolution="portrait"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, height=1920">
<script src="gsap.min.js"></script>
{''.join(f'<script src="{html.escape(s)}"></script>' for s in scripts)}
<style>* {{ margin:0; padding:0; box-sizing:border-box; }} html, body {{ width:1080px; height:1920px; overflow:hidden; background:#000; }}
#clip {{ position:absolute; left:0; top:0; width:1080px; height:1920px; object-fit:cover; }}
.capa {{ position:absolute; left:0; top:0; width:1080px; height:1920px; pointer-events:none; }}</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="{total:.3f}" data-width="1080" data-height="1920">
<video id="clip" class="clip" src="clip.mp4" muted data-start="0" data-duration="{total:.3f}" data-track-index="0"></video>
{''.join(divs)}
</div>
<script>
window.ANIM = window.ANIM || {{}};
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(llamadas)}
tl.set({{}}, {{}}, {total:.3f});
window.__timelines["main"] = tl;
tl.seek(0);
</script></body></html>
"""
    (destino / "index.html").write_text(pagina, encoding="utf-8")


def fase_animaciones(datos, entrada, trabajo):
    capas = []
    for t in datos["tramos"]:
        a = t.get("animacion")
        if not a:
            continue
        nuevo = planes.remapear_tramo(float(t["ini"]), float(t["fin"]), datos["cortes_extra"])
        if nuevo is None:
            fase(f"animaciones: AVISO «{a['estilo']}» cae entero dentro de un corte; la quito")
            continue
        dur = min(float(a.get("duracion", DURACION_ANIM)), max(nuevo[1] - nuevo[0], 0.8))
        capas.append((a["estilo"], nuevo[0], dur, a.get("texto", "")))
    if not capas:
        fase("animaciones: ninguna")
        return entrada
    total = editor.duracion(str(entrada))
    hf = trabajo / "hf-montaje"
    if hf.exists():
        shutil.rmtree(hf)
    composicion_animaciones(capas, total, hf)
    # HyperFrames trabaja a 1080x1920: se le pasa el clip ya encajado
    r = editor.correr([editor.ffmpeg(), "-hide_banner", "-y", "-i", str(entrada), "-vf",
                       "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,setsar=1",
                       "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-an", str(hf / "clip.mp4")])
    if r.returncode:
        editor.fallar("FFmpeg no pudo preparar el clip para HyperFrames: " + r.stderr.strip()[-300:])
    fase(f"animaciones: {', '.join(c[0] for c in capas)} con HyperFrames (puede tardar varios minutos)")
    sin_audio = trabajo / "animado_sin_audio.mp4"
    ok, error = editor.render_hyperframes(hf, sin_audio)
    if not ok:
        editor.fallar("HyperFrames no pudo renderizar las animaciones: " + error,
                      "mira preparar-editor/referencias/problemas.md (navegador de HyperFrames).")
    salida = trabajo / "con_animaciones.mp4"
    cmd = [editor.ffmpeg(), "-hide_banner", "-y", "-i", str(sin_audio), "-i", str(entrada), "-map", "0:v"]
    if editor.tiene_audio(str(entrada)):
        cmd += ["-map", "1:a", "-c:a", "copy"]
    r = editor.correr(cmd + ["-c:v", "copy", "-shortest", str(salida)])
    if r.returncode:
        editor.fallar("FFmpeg no pudo devolver el audio al vídeo animado: " + r.stderr.strip()[-300:])
    return salida


def fase_quemar(entrada, srt, trabajo, carpeta_editor):
    if not srt:
        return entrada
    salida = trabajo / "con_subtitulos.mp4"
    ok, _ = intentar(editor.cmd_quemar, argparse.Namespace(video=str(entrada), srt=str(srt), salida=str(salida),
                                                           carpeta=carpeta_editor, estilo=None))
    if not ok:
        fase("subtítulos: no se han podido poner dentro del vídeo; sigo sin subtítulos")
        return entrada
    return salida


def montar(ruta_plan, salida_dir, carpeta_editor=None):
    ruta_plan = Path(ruta_plan).resolve()
    datos = planes.leer_plan(ruta_plan)
    if datos.get("aprobado") is not True:
        print("NO SE MONTA: el storyboard no está aprobado (\"aprobado\": true en plan.json).")
        print("Qué hacer: revisa storyboard.html y, cuando Damián diga «aprobado», marca el plan y repite.")
        sys.exit(3)
    carpeta = ruta_plan.parent
    if carpeta_editor is None:
        cand = carpeta.parent.parent
        carpeta_editor = str(cand) if (cand / "referencias").exists() else editor.leer_rutas().get("editor")
    trabajo = carpeta / "montaje"
    trabajo.mkdir(exist_ok=True)
    estilo = leer_estilo(carpeta_editor)

    final = fase_cortes(datos, carpeta, trabajo)
    palabras_json = (carpeta / datos["clip"]).with_suffix(".palabras.json")
    srt = fase_subtitulos(final, estilo, palabras_json, datos["cortes_extra"])
    if not srt:
        print("AVISO: este montaje sale sin subtítulos.")
    video = fase_efectos(datos, final, trabajo)
    video = fase_animaciones(datos, video, trabajo)
    video = fase_quemar(video, srt, trabajo, carpeta_editor)
    destino = siguiente_version(salida_dir, carpeta.name)
    Path(salida_dir).mkdir(parents=True, exist_ok=True)
    fase(f"exportar: {destino.name} (1080x1920, 30 fps, -14 LUFS)")
    editor.cmd_exportar(argparse.Namespace(entrada=str(video), salida=str(destino), vertical=True, crf=20))
    print(f"LISTO {destino}")
    return destino


def main():
    for flujo in (sys.stdout, sys.stderr):
        try:
            flujo.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    ap = argparse.ArgumentParser(prog="montar.py", description="Montaje final de un plan aprobado")
    ap.add_argument("plan")
    ap.add_argument("--salida-dir", required=True)
    ap.add_argument("--carpeta", help="carpeta Editor IA (para referencias/mi-estilo.json)")
    a = ap.parse_args()
    try:
        montar(a.plan, a.salida_dir, a.carpeta)
    except ValueError as e:
        editor.fallar(str(e), "corrige plan.json, regenera el storyboard y vuelve a montar.")


if __name__ == "__main__":
    main()
