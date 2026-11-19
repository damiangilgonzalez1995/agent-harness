import json
import shutil
import subprocess
import sys

import pytest

from conftest import SKILLS

SCRIPTS = SKILLS / "editor-video" / "scripts"
pytestmark = pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")


def clip_sintetico(ruta, dur=6, voz=True):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"testsrc2=s=540x960:d={dur}:r=30",
           "-f", "lavfi", "-i", f"sine=f=440:d={dur}", "-c:v", "libx264", "-pix_fmt", "yuv420p",
           "-c:a", "aac", "-shortest", str(ruta)]
    subprocess.run(cmd, check=True)
    return ruta


def plan_de(carpeta, tramos, cortes=(), aprobado=False):
    p = carpeta / "plan.json"
    p.write_text(json.dumps({"clip": "cortado.mp4", "gancho": "Mira esto", "cortes_extra": list(cortes),
                             "tramos": tramos, "aprobado": aprobado}, ensure_ascii=False), encoding="utf-8")
    return p


def correr(script, *args, env=None):
    return subprocess.run([sys.executable, str(SCRIPTS / script), *map(str, args)], capture_output=True,
                          text=True, encoding="utf-8", env=env)


def test_storyboard_una_fila_por_tramo(tmp_path):
    clip_sintetico(tmp_path / "cortado.mp4")
    p = plan_de(tmp_path, [{"ini": 0, "fin": 2, "texto": "uno"}, {"ini": 2, "fin": 4, "texto": "dos"},
                           {"ini": 4, "fin": 6, "texto": "tres"}])
    r = correr("storyboard.py", p)
    assert r.returncode == 0, r.stdout + r.stderr
    html = (tmp_path / "storyboard.html").read_text(encoding="utf-8")
    assert html.count('<tr class="tramo">') == 3
    assert len(list((tmp_path / "miniaturas").glob("*.png"))) == 3


def test_storyboard_tacha_cortes(tmp_path):
    clip_sintetico(tmp_path / "cortado.mp4")
    p = plan_de(tmp_path, [{"ini": 0, "fin": 6, "texto": "todo"}],
                [{"ini": 1, "fin": 1.5, "motivo": "muletilla «o sea»"}])
    assert correr("storyboard.py", p).returncode == 0
    html = (tmp_path / "storyboard.html").read_text(encoding="utf-8")
    assert "<del" in html and "muletilla «o sea»" in html
