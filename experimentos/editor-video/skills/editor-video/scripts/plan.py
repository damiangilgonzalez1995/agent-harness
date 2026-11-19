"""Plan de edición de un clip (trabajo/<clip>/plan.json): lectura, validación y remapeo de tiempos.

Los tiempos del plan son segundos sobre cortado.mp4 (el clip ya sin silencios). Los «cortes_extra»
quitan trozos más (muletillas, tomas repetidas); después de cortarlos, los tramos con efecto o
animación se mueven hacia atrás: eso es «remapear».
"""
import json
import re
from pathlib import Path

AQUI = Path(__file__).resolve().parent
SKILLS = AQUI.parent.parent          # .../skills (en el repo) o .claude/skills (en la carpeta de trabajo)


def _nombres_fx():
    md = SKILLS / "efectos" / "SKILL.md"
    if not md.exists():
        return set()
    texto = md.read_text(encoding="utf-8")
    nombres = set(re.findall(r"^\|\s*\d+\s*\|\s*`([a-z0-9-]+)`", texto, re.M))
    alias = re.search(r"^Alias[^:]*:(.*)$", texto, re.M)
    if alias:
        nombres |= set(re.findall(r"`([a-z0-9-]+)`", alias.group(1)))
    nombres |= set(re.findall(r"^- `([a-z0-9-]+)` = ", texto, re.M))     # aspectos con nombre propio
    return nombres


def _estilos():
    d = SKILLS / "animaciones" / "plantillas"
    return {p.name for p in d.iterdir() if (p / "index.html").exists()} if d.exists() else set()


NOMBRES_FX = _nombres_fx()
ESTILOS = _estilos()


def fusionar(cortes):
    """Ordena los cortes y une los que se tocan o se solapan. Devuelve [(ini, fin)]."""
    pares = sorted((float(c["ini"]), float(c["fin"])) for c in cortes if float(c["fin"]) > float(c["ini"]))
    juntos = []
    for a, b in pares:
        if juntos and a <= juntos[-1][1]:
            juntos[-1] = (juntos[-1][0], max(juntos[-1][1], b))
        else:
            juntos.append((a, b))
    return juntos


def tramos_que_quedan(cortes, total):
    quedan, t = [], 0.0
    for a, b in fusionar(cortes):
        if a > t:
            quedan.append((t, a))
        t = max(t, b)
    if total > t:
        quedan.append((t, total))
    return [(_n(a), _n(b)) for a, b in quedan]


def _n(x):
    x = round(x, 3)
    return int(x) if x == int(x) else x


def remapear(t, cortes):
    """Tiempo t de cortado.mp4 → tiempo en el clip ya sin los cortes extra; None si t cae dentro de un corte."""
    quitado = 0.0
    for a, b in fusionar(cortes):
        if t < a:
            break
        if t < b:
            return None
        quitado += b - a
    return _n(t - quitado)


def remapear_tramo(ini, fin, cortes):
    """Recorta [ini, fin] a lo que queda tras los cortes y lo remapea (abarca desde el primer trozo
    que queda hasta el último); None si no queda nada (el tramo cae entero dentro de un corte)."""
    trozos = [(max(ini, a), min(fin, b)) for a, b in tramos_que_quedan(cortes, fin + 1)]
    trozos = [(x, y) for x, y in trozos if y - x > 0.05]
    if not trozos:
        return None
    x, y = trozos[0][0], trozos[-1][1]
    quitado_hasta_y = sum(b - a for a, b in fusionar(cortes) if b <= y)
    return (remapear(x, cortes), _n(y - quitado_hasta_y))


def leer_plan(ruta):
    ruta = Path(ruta)
    try:
        datos = json.loads(ruta.read_text(encoding="utf-8-sig"))
    except Exception as e:
        raise ValueError(f"no puedo leer el plan {ruta.name}: {e}")
    if not isinstance(datos.get("tramos"), list) or not datos["tramos"]:
        raise ValueError("el plan no tiene tramos.")
    datos.setdefault("cortes_extra", [])
    datos.setdefault("aprobado", False)
    for i, c in enumerate(datos["cortes_extra"], 1):
        if float(c["ini"]) >= float(c["fin"]):
            raise ValueError(f"el corte {i} empieza después de acabar ({c['ini']} ≥ {c['fin']}).")
    fx_validos = NOMBRES_FX or None
    for i, t in enumerate(datos["tramos"], 1):
        if float(t["ini"]) >= float(t["fin"]):
            raise ValueError(f"el tramo {i} empieza después de acabar ({t['ini']} ≥ {t['fin']}).")
        fx = (t.get("efecto") or {}).get("fx")
        if fx and (fx_validos is None or fx not in fx_validos):
            raise ValueError(f"el tramo {i} pide el efecto «{fx}», que no existe (mira la tabla de efectos/SKILL.md).")
        estilo = (t.get("animacion") or {}).get("estilo")
        if estilo and estilo not in ESTILOS:
            raise ValueError(f"el tramo {i} pide el estilo de animación «{estilo}», que no existe "
                             f"(hay: {', '.join(sorted(ESTILOS)) or 'ninguno'}).")
    return datos
