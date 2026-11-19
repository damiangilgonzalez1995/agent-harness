"""Storyboard: plan.json + cortado.mp4 → storyboard.html (una fila por tramo) junto al plan.

Uso:  python storyboard.py RUTA/plan.json
Es la «previsualización» del reel: se revisa y se corrige antes de renderizar nada.
"""
import html
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import editor  # noqa: E402
import plan as planes  # noqa: E402


def miniatura(video, t, destino):
    destino.parent.mkdir(parents=True, exist_ok=True)
    r = editor.correr([editor.ffmpeg(), "-hide_banner", "-y", "-ss", f"{t:.2f}", "-i", video, "-frames:v", "1",
                       "-vf", "scale=216:-2", str(destino)])
    return r.returncode == 0 and destino.exists()


def mmss(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"


def efecto_txt(e):
    if not e:
        return "—"
    opts = ", ".join(f"{k}={v}" for k, v in (e.get("opts") or {}).items())
    return f"<code>{html.escape(e['fx'])}</code>" + (f"<br><small>{html.escape(opts)}</small>" if opts else "")


def animacion_txt(a):
    if not a:
        return "—"
    return f"<code>{html.escape(a['estilo'])}</code><br>«{html.escape(a.get('texto', ''))}»"


CSS = """
:root { color-scheme: light dark; --fondo:#fafaf7; --texto:#1d2433; --suave:#6b7280; --linea:#e5e2da; --acento:#d9480f; }
@media (prefers-color-scheme: dark) { :root { --fondo:#16181d; --texto:#eceae4; --suave:#9aa0aa; --linea:#2b2f37; --acento:#ff8a4c; } }
body { margin:0; padding:24px 16px; background:var(--fondo); color:var(--texto); font:16px/1.45 system-ui, sans-serif; }
main { max-width: 960px; margin: 0 auto; }
h1 { font-size: 22px; margin: 0 0 4px; } .meta { color: var(--suave); margin: 0 0 20px; }
.gancho { border-left: 4px solid var(--acento); padding: 8px 12px; margin: 0 0 16px; font-weight: 600; }
.cortes { margin: 0 0 20px; padding-left: 20px; } .cortes del { color: var(--acento); }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; vertical-align: top; padding: 10px 8px; border-bottom: 1px solid var(--linea); }
th { font-size: 13px; color: var(--suave); font-weight: 600; }
td img { width: 108px; border-radius: 8px; display: block; }
td.t { white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--suave); }
.estado { margin-top: 20px; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--linea); }
@media (max-width: 640px) { td img { width: 72px; } th:nth-child(5), td:nth-child(5) { display: none; } }
"""


def generar(ruta_plan):
    ruta_plan = Path(ruta_plan).resolve()
    datos = planes.leer_plan(ruta_plan)
    carpeta = ruta_plan.parent
    video = carpeta / datos["clip"]
    if not video.exists():
        editor.fallar(f"no existe el clip del plan: {video}")
    total = editor.duracion(str(video))
    cortes = datos["cortes_extra"]
    filas = []
    for i, t in enumerate(datos["tramos"], 1):
        mitad = (float(t["ini"]) + float(t["fin"])) / 2
        png = carpeta / "miniaturas" / f"tramo_{i:02d}.png"
        miniatura(str(video), min(mitad, max(total - 0.05, 0)), png)
        nuevo = planes.remapear_tramo(float(t["ini"]), float(t["fin"]), cortes)
        donde = f"{mmss(t['ini'])}–{mmss(t['fin'])}"
        if cortes:
            donde += "<br><small>" + ("se corta entero" if nuevo is None else
                                      f"en el final: {mmss(nuevo[0])}–{mmss(nuevo[1])}") + "</small>"
        filas.append(
            f'<tr class="tramo"><td><img src="miniaturas/{png.name}" alt="Tramo {i}"></td>'
            f'<td class="t">{i}<br>{donde}</td><td>{html.escape(t.get("texto", ""))}</td>'
            f'<td>{efecto_txt(t.get("efecto"))}</td><td>{animacion_txt(t.get("animacion"))}</td></tr>')
    lista_cortes = "".join(
        f'<li><del>{mmss(float(c["ini"]))}–{mmss(float(c["fin"]))} · {html.escape(c.get("motivo", ""))}</del></li>'
        for c in cortes)
    quedan = sum(b - a for a, b in planes.tramos_que_quedan(cortes, total))
    gancho = f'<p class="gancho">Gancho: {html.escape(datos["gancho"])}</p>' if datos.get("gancho") else ""
    estado = ("Aprobado: listo para montar." if datos.get("aprobado") else
              "Sin aprobar: no se renderiza nada hasta que digas «aprobado».")
    pagina = f"""<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Storyboard · {html.escape(carpeta.name)}</title>
<style>{CSS}</style></head><body><main>
<h1>Storyboard · {html.escape(carpeta.name)}</h1>
<p class="meta">{len(datos['tramos'])} tramos · {total:.1f} s sin silencios → {quedan:.1f} s tras los cortes</p>
{gancho}
{'<h2 style="font-size:16px">Cortes extra</h2><ul class="cortes">' + lista_cortes + '</ul>' if cortes else ''}
<table><thead><tr><th>Imagen</th><th>Tramo</th><th>Lo que dices</th><th>Efecto</th><th>Animación</th></tr></thead>
<tbody>{''.join(filas)}</tbody></table>
<p class="estado">{estado}</p>
</main></body></html>"""
    salida = carpeta / "storyboard.html"
    salida.write_text(pagina, encoding="utf-8")
    print(f"OK storyboard {salida}")
    return salida


if __name__ == "__main__":
    for flujo in (sys.stdout, sys.stderr):
        try:
            flujo.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    if len(sys.argv) != 2:
        print("Uso: storyboard.py RUTA/plan.json")
        sys.exit(2)
    try:
        generar(sys.argv[1])
    except ValueError as e:
        editor.fallar(str(e), "corrige plan.json y vuelve a generar el storyboard.")
