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
