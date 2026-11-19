import importlib
import json
import os
import shutil
import subprocess
import sys
import types
from pathlib import Path

import pytest

from conftest import SKILLS

EDITOR = SKILLS / "editor-video" / "scripts" / "editor.py"


def cargar(monkeypatch, tmp_path):
    monkeypatch.setenv("EDITOR_VIDEO_HOME", str(tmp_path / "home"))
    import editor
    return importlib.reload(editor)


def falso_ct2(monkeypatch, n):
    mod = types.ModuleType("ctranslate2")
    mod.get_cuda_device_count = lambda: n
    monkeypatch.setitem(sys.modules, "ctranslate2", mod)


def test_base_usa_variable_de_entorno(monkeypatch, tmp_path):
    editor = cargar(monkeypatch, tmp_path)
    assert editor.BASE == Path(tmp_path / "home")


def test_sin_via_npm(monkeypatch, tmp_path):
    editor = cargar(monkeypatch, tmp_path)
    assert not hasattr(editor, "NPM_PARTES") and not hasattr(editor, "modelo_npm")


def test_elegir_modelo_gpu(monkeypatch, tmp_path):
    editor = cargar(monkeypatch, tmp_path)
    falso_ct2(monkeypatch, 1)
    assert editor.elegir_modelo() == ("large-v3-turbo", "cuda", "float16")


def test_elegir_modelo_cpu(monkeypatch, tmp_path):
    editor = cargar(monkeypatch, tmp_path)
    falso_ct2(monkeypatch, 0)
    assert editor.elegir_modelo() == ("small", "cpu", "int8")


def test_cargar_whisper_cae_a_cpu(monkeypatch, tmp_path):
    editor = cargar(monkeypatch, tmp_path)
    falso_ct2(monkeypatch, 1)
    llamadas = []

    class Falso:
        def __init__(self, ruta, device, compute_type):
            llamadas.append((ruta, device, compute_type))
            if device == "cuda":
                raise RuntimeError("cublas64_12.dll not found")

    fw = types.ModuleType("faster_whisper")
    fw.WhisperModel = Falso
    monkeypatch.setitem(sys.modules, "faster_whisper", fw)
    monkeypatch.setattr(editor, "asegurar_modelo", lambda nombre: f"modelos/{nombre}")
    m = editor.cargar_whisper()
    assert isinstance(m, Falso)
    assert [c[1] for c in llamadas] == ["cuda", "cpu"]
    assert llamadas[1] == ("modelos/small", "cpu", "int8")


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="sin ffmpeg")
def test_rutas_con_espacios_y_tildes(tmp_path):
    brutos = tmp_path / "Editor IA" / "brutos"
    brutos.mkdir(parents=True)
    clip = brutos / "Mi vídeo 1.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=black:s=1080x1920:d=4",
                    "-f", "lavfi", "-i", "sine=d=1.5", "-filter_complex",
                    "[1:a]apad=whole_dur=4[a]", "-map", "0:v", "-map", "[a]", "-shortest",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", str(clip)], check=True)
    env = dict(os.environ, EDITOR_VIDEO_HOME=str(tmp_path / "home"))
    r = subprocess.run([sys.executable, str(EDITOR), "silencios", str(clip)], capture_output=True,
                       text=True, encoding="utf-8", env=env)
    assert r.returncode == 0, r.stdout + r.stderr
    salida = tmp_path / "Editor IA" / "trabajo" / "Mi vídeo 1_sin_silencios.mp4"
    assert salida.exists()
    assert json.loads((salida.parent / "Mi vídeo 1_sin_silencios.cortes.json").read_text(encoding="utf-8"))


def test_prueba_encuentra_voz_en_preparar_editor(tmp_path):
    import editor
    voz = editor.voz_prueba(tmp_path)
    assert voz.exists() and voz.parent.parent.name == "preparar-editor"


def test_plantilla_de_prueba_hyperframes_existe():
    import editor
    assert (editor.PLANTILLA / "hf-prueba" / "index.html").exists()
