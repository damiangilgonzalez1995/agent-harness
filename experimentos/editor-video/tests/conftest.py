import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
SKILLS = RAIZ / "skills"
sys.path.insert(0, str(SKILLS / "editor-video" / "scripts"))
