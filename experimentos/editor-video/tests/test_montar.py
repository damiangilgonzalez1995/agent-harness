import os
import subprocess

import pytest

import montar
from test_storyboard import clip_sintetico, correr, plan_de

ffprobe_ok = pytest.mark.skipif(subprocess.run(["ffprobe", "-version"], capture_output=True).returncode != 0,
                                reason="sin ffprobe")


def entorno(tmp_path):
    return dict(os.environ, EDITOR_VIDEO_HOME=str(tmp_path / "home"))


def tam(ruta):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                        "stream=width,height,r_frame_rate", "-of", "csv=p=0", str(ruta)],
                       capture_output=True, text=True)
    return r.stdout.strip()


def test_siguiente_version(tmp_path):
    assert montar.siguiente_version(tmp_path, "clip") == tmp_path / "clip_v1.mp4"
    (tmp_path / "clip_v1.mp4").write_bytes(b"x")
    assert montar.siguiente_version(tmp_path, "clip") == tmp_path / "clip_v2.mp4"


def test_montar_sin_aprobar_no_renderiza(tmp_path):
    trabajo = tmp_path / "trabajo" / "clip"
    clip_sintetico(trabajo / "cortado.mp4")
    p = plan_de(trabajo, [{"ini": 0, "fin": 6, "texto": "hola"}], aprobado=False)
    salida = tmp_path / "exportados"
    salida.mkdir()
    r = correr("montar.py", p, "--salida-dir", salida, env=entorno(tmp_path))
    assert r.returncode == 3, r.stdout + r.stderr
    assert list(salida.iterdir()) == []


@ffprobe_ok
def test_montar_sin_voz_sigue_sin_subtitulos(tmp_path):
    trabajo = tmp_path / "trabajo" / "clip"
    clip_sintetico(trabajo / "cortado.mp4")
    p = plan_de(trabajo, [{"ini": 0, "fin": 6, "texto": "tono"}], [{"ini": 2, "fin": 3, "motivo": "pausa"}],
                aprobado=True)
    salida = tmp_path / "exportados"
    r = correr("montar.py", p, "--salida-dir", salida, env=entorno(tmp_path))
    assert r.returncode == 0, r.stdout + r.stderr
    assert "sin subtítulos" in r.stdout
    final = salida / "clip_v1.mp4"
    assert final.exists()
    assert tam(final) == "1080,1920,30/1"
    r2 = correr("montar.py", p, "--salida-dir", salida, env=entorno(tmp_path))
    assert r2.returncode == 0 and (salida / "clip_v2.mp4").exists() and final.exists()


@ffprobe_ok
def test_montar_ruta_con_tildes(tmp_path):
    raiz = tmp_path / "Editor IA"
    trabajo = raiz / "trabajo" / "Mi vídeo 1"
    clip_sintetico(trabajo / "cortado.mp4")
    p = plan_de(trabajo, [{"ini": 0, "fin": 6, "texto": "hola"}], aprobado=True)
    r = correr("montar.py", p, "--salida-dir", raiz / "exportados", env=entorno(tmp_path))
    assert r.returncode == 0, r.stdout + r.stderr
    assert (raiz / "exportados" / "Mi vídeo 1_v1.mp4").exists()


@ffprobe_ok
def test_montar_usa_palabras_corregidas(tmp_path):
    import json
    trabajo = tmp_path / "trabajo" / "clip"
    clip_sintetico(trabajo / "cortado.mp4")
    palabras = [{"p": "Hola", "ini": 0.5, "fin": 0.9}, {"p": "eh", "ini": 2.2, "fin": 2.5},
                {"p": "Claude", "ini": 4.0, "fin": 4.6}]
    (trabajo / "cortado.palabras.json").write_text(json.dumps(palabras), encoding="utf-8")
    p = plan_de(trabajo, [{"ini": 0, "fin": 6, "texto": "Hola Claude"}], [{"ini": 2, "fin": 3, "motivo": "eh"}],
                aprobado=True)
    r = correr("montar.py", p, "--salida-dir", tmp_path / "exportados", env=entorno(tmp_path))
    assert r.returncode == 0, r.stdout + r.stderr
    srt = (trabajo / "montaje" / "final.srt").read_text(encoding="utf-8")
    assert "Claude" in srt and "eh" not in srt.replace("Claude", "")
    assert "--> 00:00:03,600" in srt      # Claude acaba en 4,6 s menos 1 s cortado


@ffprobe_ok
def test_montar_efecto_con_tildes_en_opciones(tmp_path):
    trabajo = tmp_path / "trabajo" / "clip"
    clip_sintetico(trabajo / "cortado.mp4")
    p = plan_de(trabajo, [{"ini": 0, "fin": 3, "texto": "hola",
                           "efecto": {"fx": "moody", "opts": {"grade": "warm", "text": "ESPECÍFICOS ¿sí?"}}}],
                aprobado=True)
    env = {k: v for k, v in entorno(tmp_path).items() if k != "PYTHONUTF8"}
    r = correr("montar.py", p, "--salida-dir", tmp_path / "exportados", env=env)
    assert "fx.py no pudo" not in r.stdout + r.stderr, r.stdout[-800:]
