import re
from conftest import SKILLS

ESPERADAS = {"editor-video", "preparar-editor", "mi-estilo", "editar-clip", "efectos", "animaciones"}


def frontmatter(ruta):
    texto = ruta.read_text(encoding="utf-8")
    m = re.match(r"^---\n(.*?)\n---\n", texto, re.S)
    assert m, f"{ruta} sin frontmatter"
    campos = {}
    for linea in m.group(1).splitlines():
        if ":" in linea and not linea.startswith(" "):
            k, v = linea.split(":", 1)
            campos[k.strip()] = v.strip().strip('"')
    return campos


def test_cada_skill_tiene_frontmatter():
    carpetas = {p.name for p in SKILLS.iterdir() if p.is_dir()}
    assert carpetas == ESPERADAS
    for nombre in carpetas:
        fm = frontmatter(SKILLS / nombre / "SKILL.md")
        assert fm.get("name") == nombre
        assert fm.get("description")


RAIZ_SET = SKILLS.parent


def skill_mds():
    return sorted(SKILLS.glob("*/SKILL.md"))


def test_rutas_citadas_existen():
    """Las rutas a ficheros del set se citan como `.claude/skills/<skill>/...` (relativas a la carpeta de
    trabajo) o `scripts/...`, `plantilla/...`, `plantillas/...`, `referencias/...` dentro de la propia skill."""
    patron = re.compile(r"`(?:[^`\s]*?)((?:\.claude/skills/)?[\w./-]+\.(?:py|ps1|md|json|html|js))`")
    faltan = []
    for md in skill_mds() + [SKILLS / "editor-video" / "plantilla" / "CLAUDE.md"]:
        for ruta in patron.findall(md.read_text(encoding="utf-8")):
            if ruta.startswith(".claude/skills/"):
                destino = SKILLS / ruta[len(".claude/skills/"):]
            elif ruta.split("/")[0] in ("scripts", "plantilla", "plantillas") or (
                    ruta.startswith("referencias/") and (md.parent / ruta).exists() is False
                    and md.parent.name in ("editar-clip", "preparar-editor") and "mi-estilo" not in ruta):
                destino = md.parent / ruta
            else:
                continue
            if not destino.exists():
                faltan.append(f"{md.parent.name}: {ruta}")
    assert not faltan, faltan


def test_ninguna_skill_menciona_remotion_ni_winget():
    for md in skill_mds():
        texto = md.read_text(encoding="utf-8").lower()
        assert "remotion" not in texto and "winget" not in texto, md


def test_instalar_en(tmp_path):
    import shutil
    import subprocess
    ps = shutil.which("powershell")
    if not ps:
        import pytest
        pytest.skip("sin PowerShell")
    carpeta = tmp_path / "Editor IA"
    cmd = [ps, "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(RAIZ_SET / "instalar-en.ps1"),
           "-Carpeta", str(carpeta)]
    import os
    env = dict(os.environ, EDITOR_VIDEO_HOME=str(tmp_path / "home"))
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    assert r.returncode == 0, r.stdout + r.stderr
    for c in ("brutos", "referencias", "exportados", "trabajo"):
        assert (carpeta / c).is_dir()
    assert (carpeta / "CLAUDE.md").exists()
    instaladas = {p.name for p in (carpeta / ".claude" / "skills").iterdir()}
    assert ESPERADAS <= instaladas
    (carpeta / "CLAUDE.md").write_text("mío", encoding="utf-8")
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", env=env)
    assert r.returncode == 0
    assert (carpeta / "CLAUDE.md").read_text(encoding="utf-8") == "mío"


def test_efectos_tiene_51():
    import importlib
    import plan
    importlib.reload(plan)
    texto = (SKILLS / "efectos" / "SKILL.md").read_text(encoding="utf-8")
    filas = re.findall(r"^\|\s*\d+\s*\|\s*`([a-z0-9-]+)`", texto, re.M)
    assert len(filas) == 51
    assert set(filas) <= plan.NOMBRES_FX


def test_efectos_sin_codigo_privado_ni_pip():
    fx = (SKILLS / "efectos" / "scripts" / "fx.py").read_text(encoding="utf-8")
    words = (SKILLS / "efectos" / "scripts" / "words.py").read_text(encoding="utf-8")
    assert "exec(" not in fx and "pip" not in words


def test_fx_render_corto(tmp_path):
    import json
    import shutil
    import subprocess
    from pathlib import Path
    import pytest
    rutas = Path.home() / ".editor-video" / "rutas.json"
    if not rutas.exists() or not shutil.which("ffmpeg"):
        pytest.skip("sin el venv del editor")
    py = json.loads(rutas.read_text(encoding="utf-8-sig"))["python"]
    clip, salida = tmp_path / "in.mp4", tmp_path / "out.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=1080x1920:d=3:r=30", "-f", "lavfi",
                    "-i", "sine=d=3", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", str(clip)],
                   check=True)
    r = subprocess.run([py, str(SKILLS / "efectos" / "scripts" / "fx.py"), "moody", str(clip), str(salida),
                        "--start", "0", "--end", "3"], capture_output=True, text=True, encoding="utf-8", errors="replace")
    assert r.returncode == 0, r.stdout + r.stderr
    dur = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(salida)],
                         capture_output=True, text=True).stdout
    assert abs(float(dur) - 3) < 0.3


ESTILOS = {"tipografia-cinetica", "terminal", "interfaz", "rejilla-puntos", "mapa-ruta", "papel-recortado",
           "plano-tecnico", "isometrico", "neon", "pixel-art"}


def test_diez_plantillas():
    import importlib
    import plan
    importlib.reload(plan)
    carpetas = {p.name for p in (SKILLS / "animaciones" / "plantillas").iterdir() if p.is_dir()}
    assert carpetas == ESTILOS == plan.ESTILOS


def test_plantilla_formato_hyperframes():
    for e in ESTILOS:
        d = SKILLS / "animaciones" / "plantillas" / e
        html = (d / "index.html").read_text(encoding="utf-8")
        js = (d / "anim.js").read_text(encoding="utf-8")
        assert "data-composition-id" in html and 'id="texto"' in html and "window.__timelines" in html, e
        assert f'window.ANIM["{e}"]' in js, e
        assert "http" not in html + js, e
