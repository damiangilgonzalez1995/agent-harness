"""Motor tests (local, not in CI). Run with the editor venv:
    python -X utf8 -m pytest skills/shortform-editing/tests/test_motor.py
"""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

MOTOR = Path(__file__).resolve().parent.parent / "scripts" / "motor"
RECURSOS = MOTOR / "recursos"
ESPERADOS = ["reels-muro", "vistas", "campana", "personas", "movil-feed", "hueco",
             "frase-remate", "palabra-caja", "chat-comentarios", "doodle", "subrayado-circulo",
             "cierre-firma", "tarjeta-lista", "pregunta-publico", "mito-realidad", "acotacion"]
PROHIBIDO = ["#B09BBA", "#8E73A0", "#3A2E39", "tuamigalapsicologa"]


def cargar_componer():
    spec = importlib.util.spec_from_file_location("componer", MOTOR / "componer.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def test_no_brand_constants_in_resources():
    faltan = [n for n in ESPERADOS if not (RECURSOS / f"{n}.js").is_file()]
    assert not faltan, f"faltan recursos: {faltan}"
    for js in RECURSOS.glob("*.js"):
        texto = js.read_text(encoding="utf-8").lower()
        for p in PROHIBIDO:
            assert p.lower() not in texto, f"{js.name} contiene {p}"


def test_componer_rechaza_plan_sin_estilo(tmp_path):
    raiz = tmp_path / "proyecto ñ"
    (raiz / "reels" / "brutos").mkdir(parents=True)
    plan = raiz / "plan.json"
    plan.write_text(json.dumps({"clip": "reels/brutos/a.mp4", "palabras": "reels/trabajo/a.palabras.json"}),
                    encoding="utf-8")
    r = subprocess.run([sys.executable, "-X", "utf8", str(MOTOR / "componer.py"), str(plan), "--proyecto", str(raiz)],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    assert r.returncode != 0
    assert "falta reels/marca/estilo.json" in (r.stdout + r.stderr)


def test_version_no_pisa(tmp_path):
    componer = cargar_componer()
    exportados = tmp_path / "reels" / "exportados"
    exportados.mkdir(parents=True)
    assert componer.siguiente_salida(exportados, "clip").name == "clip_v1.mp4"
    (exportados / "clip_v1.mp4").write_bytes(b"x")
    assert componer.siguiente_salida(exportados, "clip").name == "clip_v2.mp4"
    (exportados / "clip_v3.mp4").write_bytes(b"x")
    assert componer.siguiente_salida(exportados, "clip").name == "clip_v4.mp4"
