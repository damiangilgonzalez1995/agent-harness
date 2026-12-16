"""Motor prototipo: monta un reel como UNA composición HyperFrames (vídeo + cámara + recursos + subtítulos).

Uso:
  python -X utf8 componer.py PLAN.json [--desde S --hasta S] [--still t1,t2,...] [--sin-render]

Los tiempos del plan, de --desde/--hasta y de --still están en tiempo de cortado.mp4 (antes de quitar
los `cortes`); el motor los remapea al vídeo final. Ver ../LEEME.md.
"""
import argparse
import html
import json
import shutil
import subprocess
import sys
import time
from pathlib import Path

AQUI = Path(__file__).resolve().parent
PROTO = AQUI.parent
RUTAS = json.loads(Path(r"C:\Users\Usuario\.editor-video\rutas.json").read_text(encoding="utf-8-sig"))
FFMPEG, FFPROBE = RUTAS["ffmpeg"], RUTAS["ffprobe"]
NODE, HF = RUTAS["node"], Path(RUTAS["hyperframes"])
MODELO_CARA = PROTO.parent / "skills" / "efectos" / "models" / "yunet.onnx"
FUENTES = Path(r"D:\Usuario\Documents\GitHub\post-carmen\brand\fonts")
FPS = 30
ZOOM_MAX = 1.35


def fase(t):
    print("· " + t, flush=True)


def correr(cmd, **kw):
    r = subprocess.run([str(c) for c in cmd], capture_output=True, text=True, encoding="utf-8", errors="replace", **kw)
    if r.returncode:
        sys.exit(f"ERROR al ejecutar {Path(str(cmd[0])).name}:\n{(r.stdout + r.stderr)[-1500:]}")
    return r


def duracion(ruta):
    r = correr([FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", ruta])
    return float(r.stdout.strip())


# ------------------------------------------------------------ tiempos (como plan.py de editor-video)
def fusionar(cortes):
    out = []
    for a, b in sorted((float(c["ini"]), float(c["fin"])) for c in cortes):
        if out and a <= out[-1][1]:
            out[-1][1] = max(out[-1][1], b)
        else:
            out.append([a, b])
    return out


def quedan(cortes, total):
    res, t = [], 0.0
    for a, b in fusionar(cortes):
        if a > t:
            res.append((t, a))
        t = max(t, b)
    if total > t:
        res.append((t, total))
    return res


def remapear(t, cortes, dentro=None):
    """t de cortado.mp4 → t del vídeo final. Si cae dentro de un corte: None, o el borde (dentro='ini'|'fin')."""
    quitado = 0.0
    for a, b in fusionar(cortes):
        if t < a:
            break
        if t < b:
            return None if dentro is None else a - quitado   # el corte entero se colapsa en ese punto
        quitado += b - a
    return t - quitado


def tramo(ini, fin, cortes):
    a, b = remapear(ini, cortes, "ini"), remapear(fin, cortes, "fin")
    return (a, b) if b - a > 0.05 else None


# ------------------------------------------------------------ cara
def detectar_cara(clip, destino):
    import cv2
    import numpy as np
    cap = cv2.VideoCapture(str(clip))
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fd = cv2.FaceDetectorYN.create(str(MODELO_CARA), "", (w, h), 0.6, 0.3, 20)
    filas = []
    for i in range(0, n, max(1, int(round(fps)))):
        cap.set(cv2.CAP_PROP_POS_FRAMES, i)
        ok, img = cap.read()
        if not ok:
            continue
        _, f = fd.detect(img)
        if f is None or not len(f):
            continue
        r = max(f, key=lambda r: r[2] * r[3] * r[-1])
        x, y, bw, bh = r[:4]
        ojos_y = (r[5] + r[7]) / 2
        boca_y = (r[11] + r[13]) / 2
        barbilla = max(y + bh, boca_y + 0.95 * (boca_y - ojos_y))
        filas.append([x, y, x + bw, y + bh, barbilla])
    cap.release()
    if not filas:
        sys.exit("ERROR: no he encontrado ninguna cara en el clip.")
    m = np.median(np.array(filas), axis=0)
    izq, arriba, der, abajo, barb = m
    alto = abajo - arriba
    cara = {"cx": (izq + der) / 2 / w, "cy": (arriba + abajo) / 2 / h, "arriba": arriba / h, "abajo": abajo / h,
            "izq": izq / w, "der": der / w, "barbilla": barb / h,
            "cabeza": max(0.0, arriba - 0.5 * alto) / h,    # coronilla aprox. (pelo incluido)
            "muestras": len(filas)}
    cara = {k: (round(float(v), 4) if k != "muestras" else v) for k, v in cara.items()}
    destino.write_text(json.dumps(cara, indent=1), encoding="utf-8")
    return cara


def cara_cacheada(clip, carpeta):
    destino = carpeta / "cara.json"
    if destino.exists() and destino.stat().st_mtime > Path(clip).stat().st_mtime:
        return json.loads(destino.read_text(encoding="utf-8"))
    fase("cara: detectando (1 fotograma/s)")
    return detectar_cara(clip, destino)


# ------------------------------------------------------------ vídeo base
def preparar_base(clip, cortes, desde, hasta, con_audio, solo_video, congelar=0.0):
    total = duracion(clip)
    trozos = [(max(a, desde), min(b, hasta)) for a, b in quedan(cortes, total)]
    trozos = [(a, b) for a, b in trozos if b - a > 0.02]
    f, etq = [], []
    for j, (a, b) in enumerate(trozos):
        d, fade = b - a, min(0.012, (b - a) / 4)
        f.append(f"[0:v]trim=start={a:.3f}:end={b:.3f},setpts=PTS-STARTPTS[v{j}]")
        f.append(f"[0:a]atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS,"
                 f"afade=t=in:d={fade:.3f},afade=t=out:st={d - fade:.3f}:d={fade:.3f}[a{j}]")
        etq.append(f"[v{j}][a{j}]")
    cola_v = f",tpad=stop_mode=clone:stop_duration={congelar:.3f}" if congelar > 0 else ""   # último fotograma congelado
    f.append("".join(etq) + f"concat=n={len(trozos)}:v=1:a=1[vc]" + ("[a0]" if congelar > 0 else "[a]"))
    if congelar > 0:
        f.append(f"[a0]apad=pad_dur={congelar:.3f}[a]")
    f.append(f"[vc]scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920,"
             f"fps={FPS},setsar=1,format=yuv420p{cola_v}[v]")
    correr([FFMPEG, "-hide_banner", "-y", "-i", clip, "-filter_complex", ";".join(f), "-map", "[v]", "-map", "[a]",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-g", "15", "-c:a", "aac", "-b:a", "192k",
            con_audio])
    correr([FFMPEG, "-hide_banner", "-y", "-i", con_audio, "-map", "0:v", "-c", "copy", solo_video])
    return duracion(con_audio)


# ------------------------------------------------------------ efectos fx.py (detrás de la cabeza, etc.)
def aplicar_fx(lista, ventana, base, trabajo):
    """Aplica skills/efectos/scripts/fx.py --plan sobre base.mp4 (ya cortado) antes de HyperFrames."""
    efectos = []
    for e in lista:
        v = ventana(float(e["ini"]), float(e["fin"]))
        if v:
            efectos.append({"fx": e["fx"], "start": v[0], "end": v[1], **(e.get("opts") or {})})
    if not efectos:
        return
    trabajo.mkdir(parents=True, exist_ok=True)
    plan_fx, salida = trabajo / "efectos.json", trabajo / "base_fx.mp4"
    plan_fx.write_text(json.dumps({"effects": efectos}, ensure_ascii=False, indent=1), encoding="utf-8")
    fase(f"fx.py: {', '.join(e['fx'] for e in efectos)}")
    fx = PROTO.parent / "skills" / "efectos" / "scripts" / "fx.py"
    env = dict(__import__("os").environ, PYTHONUTF8="1")
    env["PATH"] = str(Path(FFMPEG).parent) + ";" + env.get("PATH", "")
    r = subprocess.run([RUTAS["python"], "-X", "utf8", str(fx), "--plan", str(plan_fx), str(base), str(salida)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    if r.returncode or not salida.exists():
        sys.exit("ERROR fx.py:\n" + (r.stdout + r.stderr)[-1500:])
    # se vuelve a normalizar a 1080x1920/30 fps por si fx.py cambia algo
    correr([FFMPEG, "-hide_banner", "-y", "-i", salida, "-an", "-vf", f"scale=1080:1920,fps={FPS},setsar=1,format=yuv420p",
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-g", "15", base])


# ------------------------------------------------------------ composición
FAMILIAS = [("Outfit", "Outfit-Variable.ttf", "100 900", "normal"),
            ("Source Serif 4", "SourceSerif4-Variable.ttf", "200 900", "normal"),
            ("Source Serif 4", "SourceSerif4-Italic-Variable.ttf", "200 900", "italic"),
            ("Caveat", "Caveat-Variable.ttf", "400 700", "normal"),
            ("Anton", "Anton-Regular.ttf", "400", "normal"),
            ("Fraunces", "Fraunces-Variable.ttf", "100 900", "normal"),
            ("Fraunces", "Fraunces-Italic-Variable.ttf", "100 900", "italic")]


def escribir_composicion(comp, total, cara, palabras, camara, recursos, estilo):
    (comp / "fonts").mkdir(parents=True, exist_ok=True)
    for _, fich, _, _ in FAMILIAS:
        shutil.copyfile(FUENTES / fich, comp / "fonts" / fich)
    shutil.copyfile(HF / "node_modules" / "gsap" / "dist" / "gsap.min.js", comp / "gsap.min.js")
    shutil.copyfile(PROTO / "subtitulos" / "subs.js", comp / "subs.js")
    tipos = sorted({r["tipo"] for r in recursos})
    for t in tipos:
        origen = PROTO / "recursos" / f"{t}.js"
        if not origen.exists():
            sys.exit(f"ERROR: no existe el recurso {origen}")
        shutil.copyfile(origen, comp / f"rec-{t}.js")
    if (PROTO / "recursos" / "img").is_dir():          # imágenes de los recursos (logo de cierre-firma…)
        shutil.copytree(PROTO / "recursos" / "img", comp / "recursos" / "img", dirs_exist_ok=True)
    fuentes_css = "\n".join(f'@font-face {{ font-family: "{fam}"; src: url("fonts/{fich}") format("truetype"); '
                            f'font-weight: {peso}; font-style: {est}; font-display: block; }}'
                            for fam, fich, peso, est in FAMILIAS)
    capas = "\n".join(f'<div id="rec{i}" class="capa"></div>' for i in range(len(recursos)))
    datos = {"total": round(total, 3), "estilo": estilo, "camara": camara, "recursos": recursos}
    precarga = "".join(f'<span style="font-family:\'{fam}\';font-style:{est};font-weight:{w}">Aá</span>'
                       for fam, _, _, est in FAMILIAS for w in (400, 600, 700, 800))
    pagina = f"""<!doctype html>
<html lang="es" data-resolution="portrait"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, height=1920">
<script src="gsap.min.js"></script>
<script>window.REC = window.REC || {{}};</script>
{''.join(f'<script src="rec-{html.escape(t)}.js"></script>' for t in tipos)}
<script src="subs.js"></script>
<style>
{fuentes_css}
* {{ margin:0; padding:0; box-sizing:border-box; }}
html, body {{ width:1080px; height:1920px; overflow:hidden; background:#3A2E39; }}
#cam {{ position:absolute; left:0; top:0; width:1080px; height:1920px; overflow:hidden; }}
#mueve {{ position:absolute; left:0; top:0; width:1080px; height:1920px; will-change:transform; }}
#clip {{ position:absolute; left:0; top:0; width:1080px; height:1920px; object-fit:cover; }}
.capa {{ position:absolute; left:0; top:0; width:1080px; height:1920px; pointer-events:none; overflow:hidden; }}
#precarga {{ position:absolute; left:-9999px; top:0; opacity:0; }}
</style></head>
<body><div id="root" data-composition-id="main" data-start="0" data-duration="{total:.3f}" data-width="1080" data-height="1920" data-fps="{FPS}">
<div id="cam"><div id="mueve"><video id="clip" class="clip" src="base.mp4" muted playsinline data-start="0" data-duration="{total:.3f}" data-track-index="0"></video></div></div>
{capas}
<div id="subs" class="capa"></div>
<div id="precarga">{precarga}</div>
</div>
<script>
window.CARA = {json.dumps(cara)};
window.PALABRAS = {json.dumps(palabras, ensure_ascii=False)};
window.DATOS = {json.dumps(datos, ensure_ascii=False)};
(function () {{
  var D = window.DATOS, C = window.CARA, tl = gsap.timeline({{ paused: true }});
  var ctx = {{ cara: C, estilo: D.estilo }}, apartar = [];
  D.recursos.forEach(function (r, i) {{
    var f = window.REC[r.tipo];
    var res = f(tl, document.getElementById("rec" + i), r.ini, r.fin - r.ini, r.opts || {{}}, ctx) || {{}};
    apartar.push({{ ini: r.ini, fin: r.fin, zona: res.zona || "pantalla" }});
  }});
  // cámara: escala con origen en la cara; los subtítulos bajan con la barbilla
  var mueve = document.getElementById("mueve"), subs = document.getElementById("subs");
  var ox = C.cx * 1080, oy = C.cy * 1920, dBarb = (C.barbilla - C.cy) * 1920;
  gsap.set(mueve, {{ transformOrigin: ox + "px " + oy + "px", scale: 1 }});
  D.camara.forEach(function (c) {{
    var z = Math.min(c.zoom || (c.tipo === "golpe" ? 1.2 : 1.12), {ZOOM_MAX});
    if (c.tipo === "golpe") {{
      tl.to(mueve, {{ scale: z, duration: 0.06, ease: "power2.out" }}, c.ini);
      tl.to(subs, {{ y: dBarb * (z - 1), duration: 0.06, ease: "power2.out" }}, c.ini);
      tl.to(mueve, {{ scale: 1, duration: 0.06, ease: "power2.in" }}, c.fin - 0.06);
      tl.to(subs, {{ y: 0, duration: 0.06, ease: "power2.in" }}, c.fin - 0.06);
    }} else {{
      var d = Math.max(0.3, c.fin - c.ini);
      tl.fromTo(mueve, {{ scale: 1 }}, {{ scale: z, duration: d, ease: "sine.inOut", immediateRender: false }}, c.ini);
      tl.fromTo(subs, {{ y: 0 }}, {{ y: dBarb * (z - 1), duration: d, ease: "sine.inOut", immediateRender: false }}, c.ini);
      tl.set(mueve, {{ scale: 1 }}, c.fin);
      tl.set(subs, {{ y: 0 }}, c.fin);
    }}
  }});
  window.SUBS(tl, subs, window.PALABRAS, {{ estilo: D.estilo, apartar: apartar, cara: C }});
  tl.set({{}}, {{}}, D.total);
  window.__timelines = window.__timelines || {{}};
  window.__timelines["main"] = tl;
  tl.seek(0);
}})();
</script></body></html>
"""
    (comp / "index.html").write_text(pagina, encoding="utf-8")


def render(comp, salida):
    env = dict(__import__("os").environ, HYPERFRAMES_NO_TELEMETRY="1")
    env["PATH"] = str(Path(NODE).parent) + ";" + str(Path(FFMPEG).parent) + ";" + env.get("PATH", "")
    if RUTAS.get("chrome"):
        env["HYPERFRAMES_BROWSER_PATH"] = RUTAS["chrome"]
    cli = HF / "node_modules" / "hyperframes" / "bin" / "hyperframes.mjs"
    r = subprocess.run([NODE, str(cli), "render", "-o", str(salida), "--quiet"], cwd=comp, env=env,
                       capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=3600)
    if r.returncode or not Path(salida).exists():
        sys.exit("ERROR HyperFrames:\n" + (r.stdout + r.stderr)[-2000:])


# ------------------------------------------------------------ principal
def main():
    for s in (sys.stdout, sys.stderr):
        try:
            s.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("--desde", type=float)
    ap.add_argument("--hasta", type=float)
    ap.add_argument("--still", default="", help="instantes (tiempo de cortado.mp4) separados por comas")
    ap.add_argument("--sin-render", action="store_true", help="solo escribe la composición")
    a = ap.parse_args()

    plan = json.loads(Path(a.plan).read_text(encoding="utf-8-sig"))
    clip = Path(plan["clip"])
    cortes = plan.get("cortes", [])
    estilo = plan.get("estilo", "A")
    salida = Path(plan["salida"])
    carpeta = salida.parent
    carpeta.mkdir(parents=True, exist_ok=True)
    comp = carpeta / (salida.stem + "_comp")
    if comp.exists():
        shutil.rmtree(comp)
    comp.mkdir(parents=True)

    total_clip = duracion(clip)
    desde = a.desde if a.desde is not None else 0.0
    hasta = min(a.hasta if a.hasta is not None else total_clip, total_clip)
    t0 = remapear(desde, cortes, "fin")            # inicio de la ventana, en tiempo final

    cara = cara_cacheada(clip, carpeta)
    fase(f"cara: {cara}")

    inicio = time.time()
    congelar = float(plan.get("congelar_final", 0) or 0) if hasta >= total_clip - 0.01 else 0.0
    total = preparar_base(clip, cortes, desde, hasta, carpeta / (salida.stem + "_audio.mp4"), comp / "base.mp4", congelar)
    fase(f"base: {hasta - desde:.2f} s del clip → {total:.2f} s tras cortes")

    def ventana(ini, fin):
        tr = tramo(max(ini, desde), min(fin, hasta), cortes)
        if not tr:
            return None
        x, y = round(tr[0] - t0, 3), round(min(tr[1] - t0, total), 3)
        if congelar and fin > total_clip - 0.01:      # lo que llega al final del clip se alarga sobre la congelación
            y = round(total, 3)
        return (x, y) if y - x > 0.05 else None

    palabras = []
    for w in json.loads(Path(plan["palabras"]).read_text(encoding="utf-8-sig")):
        v = ventana(float(w["ini"]), float(w["fin"]))
        if v:
            palabras.append({"p": w["p"], "ini": v[0], "fin": v[1]})
    camara, recursos = [], []
    for c in plan.get("camara", []):
        v = ventana(float(c["ini"]), float(c["fin"]))
        if v:
            camara.append({"tipo": c.get("tipo", "golpe"), "zoom": min(float(c.get("zoom", 0) or 0), ZOOM_MAX) or None,
                           "ini": v[0], "fin": v[1]})
    for r in plan.get("recursos", []):
        v = ventana(float(r["ini"]), float(r["fin"]))
        if v:
            recursos.append({"tipo": r["tipo"], "ini": v[0], "fin": v[1], "opts": r.get("opts", {})})
    fase(f"{len(palabras)} palabras, {len(camara)} cámaras, {len(recursos)} recursos, estilo {estilo}")
    aplicar_fx(plan.get("fx", []), ventana, comp / "base.mp4", carpeta / (salida.stem + "_fx"))
    escribir_composicion(comp, total, cara, palabras, camara, recursos, estilo)
    if a.sin_render:
        print(f"LISTO composición en {comp}")
        return

    sin_audio = carpeta / (salida.stem + "_sinaudio.mp4")
    fase("render HyperFrames…")
    t_r = time.time()
    render(comp, sin_audio)
    dt = time.time() - t_r
    fase(f"render: {dt:.1f} s para {total:.1f} s de vídeo ({dt / total:.2f} s por segundo)")
    correr([FFMPEG, "-hide_banner", "-y", "-i", sin_audio, "-i", carpeta / (salida.stem + "_audio.mp4"),
            "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "48000",
            "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", salida])
    for t in [float(x) for x in a.still.split(",") if x.strip()]:
        rt = remapear(t, cortes, "fin") - t0
        png = carpeta / f"{salida.stem}_t{t:g}.png"
        correr([FFMPEG, "-hide_banner", "-y", "-ss", f"{max(0, rt):.3f}", "-i", salida, "-frames:v", "1", png])
        fase(f"still {t:g} s → {png}")
    fase(f"total: {time.time() - inicio:.1f} s")
    print(f"LISTO {salida}")


if __name__ == "__main__":
    main()
