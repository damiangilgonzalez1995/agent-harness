import re
import subprocess
import sys

from conftest import SCRIPTS

FX = SCRIPTS / "fx"


def test_modelo_de_cara_donde_lo_busca_componer():
    texto = (SCRIPTS / "motor" / "componer.py").read_text(encoding="utf-8")
    assert 'SCRIPTS / "fx" / "models" / "yunet.onnx"' in texto
    assert (FX / "models" / "yunet.onnx").stat().st_size > 100_000
    assert (FX / "models" / "selfie_segmenter.tflite").is_file()


def test_licencias_y_atribucion():
    assert "Vibha Ramprakash" in (FX / "LICENSE").read_text(encoding="utf-8")
    assert "Vibha Ramprakash" in (FX / "NOTICE").read_text(encoding="utf-8")
    assert "Vibha Ramprakash" in (FX / "models" / "NOTICE.md").read_text(encoding="utf-8")
    fuentes = list((FX / "fonts").glob("*.ttf"))
    assert fuentes
    licencias = [p.name for p in (FX / "fonts").glob("*.txt")]
    assert len(licencias) >= 8


def test_fuentes_que_usa_fx_existen():
    texto = (FX / "fx.py").read_text(encoding="utf-8")
    nombres = set(re.findall(r"'([A-Za-z0-9-]+\.ttf)'", texto))
    assert nombres
    faltan = [n for n in nombres if not (FX / "fonts" / n).is_file()]
    assert not faltan, faltan


def test_fx_lista_efectos_desde_su_carpeta():
    r = subprocess.run([sys.executable, "-X", "utf8", str(FX / "fx.py"), "--list"], capture_output=True, text=True,
                       encoding="utf-8", errors="replace")
    assert r.returncode == 0, r.stderr
    assert "phone-fan" in r.stdout and "noise" in r.stdout


def test_fx_busca_fuentes_y_modelos_junto_a_fx_py():
    import importlib.util
    spec = importlib.util.spec_from_file_location("fx_mod", FX / "fx.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    from pathlib import Path
    assert Path(mod.ROOT) == FX
    assert all(Path(p).is_file() for p in mod.FONT.values())


def test_phone_fan_del_spike():
    texto = (FX / "fx.py").read_text(encoding="utf-8")
    cuerpo = texto.split("def fx_phone_fan", 1)[1].split("@effect(", 1)[0]
    for clave in ("'body'", "'spread'", "'scale'", "e.o.get('x')", "e.o.get('y')"):
        assert clave in cuerpo
