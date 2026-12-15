"""Schritt 5: Animation mit Remotion rendern (lokal, kostenlos)."""
from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

from .common import FPS, PUBLIC_BUILD, ROOT, run_ffmpeg, write_json


def build_props(script: dict, timeline: dict, captions: dict, out: Path) -> Path:
    media = PUBLIC_BUILD / script["id"]
    media.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(out / "voice.wav", media / "voice.wav")
    times = {s["id"]: s for s in timeline["scenes"]}
    scenes = []
    for sc in script["scenes"]:
        t = times[sc["id"]]
        scenes.append({
            k: sc[k] for k in ("id", "kind", "text", "overlay", "overlaySub", "badge", "countTo", "claim",
                               "icons", "bars", "percent", "color", "items") if k in sc
        } | {"visualStart": round(t["visualStart"], 3), "visualEnd": round(t["visualEnd"], 3)})
    endcard = dict(script.get("endcard") or {"name": "", "logo": None})
    if endcard.get("logo"):
        logo_src = (ROOT / "clips" / script["id"] / endcard["logo"]).resolve()
        shutil.copyfile(logo_src, media / logo_src.name)
        endcard["logo"] = f"build/{script['id']}/{logo_src.name}"
    props = {
        "id": script["id"],
        "title": script["title"],
        "audioSrc": f"build/{script['id']}/voice.wav",
        "duration": round(timeline["duration"], 3),
        "scenes": scenes,
        "captions": [{"text": c["text"], "start": c["start"], "end": c["end"]} for c in captions["captions"]],
        "endcard": endcard,
    }
    path = out / "props.json"
    write_json(path, props)
    return path


def render(script: dict, props_path: Path, out: Path) -> Path:
    video = out / "video.mp4"
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    if not npx:
        raise RuntimeError("npx nicht gefunden. Ist Node.js installiert?")
    cmd = [
        npx, "remotion", "render", "src/index.ts", "Clip", str(video),
        f"--props={props_path}", "--codec=h264", "--crf=18", "--audio-codec=aac",
        "--audio-bitrate=192k", "--log=error",
    ]
    res = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    if res.returncode != 0:
        raise RuntimeError(f"Remotion-Render fehlgeschlagen:\n{res.stdout[-3000:]}\n{res.stderr[-3000:]}")
    return video


def stills(timeline: dict, out: Path) -> list[Path]:
    """Ein Standbild pro Szene (Mitte) plus Kontaktbogen für die schnelle Sichtprüfung."""
    frames = out / "frames"
    if frames.exists():
        shutil.rmtree(frames)
    frames.mkdir()
    paths = []
    for s in timeline["scenes"]:
        t = s["visualStart"] + (s["visualEnd"] - s["visualStart"]) * 0.6
        p = frames / f"szene-{s['id']:02d}.png"
        run_ffmpeg(["-y", "-ss", f"{t:.3f}", "-i", str(out / "video.mp4"), "-frames:v", "1", str(p)])
        paths.append(p)
    end = frames / "endkarte.png"
    run_ffmpeg(["-y", "-sseof", "-0.4", "-i", str(out / "video.mp4"), "-frames:v", "1", str(end)])
    paths.append(end)
    n = len(paths)
    inputs = []
    for p in paths:
        inputs += ["-i", str(p)]
    scale = "".join(f"[{i}:v]scale=270:480[v{i}];" for i in range(n))
    stack = "".join(f"[v{i}]" for i in range(n)) + f"hstack=inputs={n}"
    run_ffmpeg(["-y", *inputs, "-filter_complex", scale + stack, str(out / "kontaktbogen.png")])
    return paths


__all__ = ["build_props", "render", "stills", "FPS"]
