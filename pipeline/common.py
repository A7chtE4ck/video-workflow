"""Gemeinsame Pfade und Hilfsfunktionen der Pipeline."""
from __future__ import annotations

import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "models"
OUT = ROOT / "out"
PUBLIC_BUILD = ROOT / "public" / "build"
FPS = 30
WIDTH, HEIGHT = 1080, 1920


def ffmpeg_exe() -> str:
    import imageio_ffmpeg

    return imageio_ffmpeg.get_ffmpeg_exe()


def run_ffmpeg(args: list[str], check: bool = True) -> subprocess.CompletedProcess:
    return subprocess.run(
        [ffmpeg_exe(), "-hide_banner", *args],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=check,
    )


def load_script(clip_dir: Path) -> dict:
    return json.loads((clip_dir / "script.json").read_text(encoding="utf-8"))


def out_dir(script: dict) -> Path:
    d = OUT / script["id"]
    d.mkdir(parents=True, exist_ok=True)
    return d


def write_json(path: Path, data) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def read_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


_STRIP = re.compile(r"[^\wäöüß€§-]", re.IGNORECASE)


def norm_word(w: str) -> str:
    """Normalisiert ein Wort für den Abgleich Skript gegen Transkript."""
    w = w.lower().replace("ß", "ss")
    w = _STRIP.sub("", w)
    return w.strip("-")


def norm_tokens(text: str) -> list[str]:
    out: list[str] = []
    text = text.replace("%", " prozent").replace("€", " euro")
    for raw in text.split():
        for part in raw.split("-"):
            n = norm_word(part)
            if n:
                out.append(n)
    return out
