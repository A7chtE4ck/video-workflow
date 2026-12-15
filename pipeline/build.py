"""Baut einen Clip komplett und prüft ihn.

    .venv\\Scripts\\python -m pipeline.build clip-001

Schritte: Stimme -> Untertitel -> Animation -> Standbilder -> Prüfungen.
Am Ende steht der Clip auf "wartet auf Freigabe" oder "Prüfung fehlgeschlagen".
Hochgeladen wird nichts.
"""
from __future__ import annotations

import argparse
import hashlib
import shutil
import sys
import time
from datetime import datetime
from pathlib import Path

from . import checks
from .common import ROOT, load_script, out_dir, read_json, write_json
from .render import build_props, render, stills
from .subtitles import make_subtitles
from .tts import synthesize

VOICE_ATTEMPTS = 3


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def write_description(script: dict, out: Path) -> None:
    lines = [script["description"].strip(), "", "Quellen:"]
    for s in script.get("sources", []):
        lines.append(f"• {s['title']}: {s['url']}")
    if script.get("hashtags"):
        lines += ["", " ".join(script["hashtags"])]
    (out / "beschreibung.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")


def write_report(script: dict, findings: list[dict], status: str, timings: dict, out: Path) -> None:
    icon = {"ok": "✅", "hinweis": "⚠️", "fehler": "❌"}
    lines = [
        f"# Prüfbericht {script['id']}: {script['title']}",
        "",
        f"**Status: {status}**  ",
        f"Erstellt: {datetime.now().strftime('%d.%m.%Y %H:%M')}",
        "",
        "| | Prüfung | Ergebnis |",
        "|---|---|---|",
    ]
    group = None
    for f in findings:
        if f["group"] != group:
            group = f["group"]
            lines.append(f"| | **{group}** | |")
        lines.append(f"| {icon[f['level']]} | {f['name']} | {f['detail']} |")
    lines += ["", "Dauer der Schritte: " + ", ".join(f"{k} {v:.0f} s" for k, v in timings.items()), ""]
    lines += [
        "## Vor der Freigabe selbst prüfen",
        "",
        "- [ ] Clip einmal mit und einmal ohne Ton angesehen",
        "- [ ] Ton sachlich, nichts wirkt hämisch",
        "- [ ] Aussprache passt (besonders Zahlen und Fachwörter)",
        "- [ ] Beschreibung mit Quellen und KI-Hinweis (beschreibung.txt)",
        "",
        f"Freigeben mit: `.venv\\Scripts\\python -m pipeline.approve {script['id']}`",
    ]
    (out / "pruefbericht.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("clip", help="Ordnername unter clips/, z. B. clip-001")
    ap.add_argument("--whisper-model", default="medium")
    ap.add_argument("--skip-sources", action="store_true", help="Quellenlinks nicht abrufen (offline)")
    args = ap.parse_args(argv)

    clip_dir = ROOT / "clips" / args.clip
    script = load_script(clip_dir)
    out = out_dir(script)
    timings = {}

    def step(name, fn):
        print(f"→ {name} …", flush=True)
        t = time.time()
        res = fn()
        timings[name] = time.time() - t
        print(f"  fertig in {timings[name]:.0f} s", flush=True)
        return res

    # Die Stimme hat etwas Zufall in der Aussprache. Hört Whisper in einer Szene
    # etwas anderes als im Skript steht, wird die Stimme neu erzeugt (höchstens
    # VOICE_ATTEMPTS Mal) und der beste Versuch behalten.
    best, best_score = None, -1.0
    keep = ["voice.wav", "timeline.json", "captions.json", "subtitles.srt"]
    for attempt in range(1, VOICE_ATTEMPTS + 1):
        timeline = step("Stimme", lambda: synthesize(script, out))
        caps = step("Untertitel", lambda: make_subtitles(script, timeline, out, args.whisper_model))
        score = min(s["ratio"] for s in caps["alignment"].values())
        print(f"  Abgleich Stimme/Skript, schwächste Szene: {score:.0%} (Versuch {attempt})", flush=True)
        if score > best_score:
            best_score = score
            best = out / "bester-versuch"
            best.mkdir(exist_ok=True)
            for name in keep:
                shutil.copyfile(out / name, best / name)
        if score >= checks.GOOD_MATCH:
            break
    for name in keep:
        shutil.copyfile(best / name, out / name)
    timeline, caps = read_json(out / "timeline.json"), read_json(out / "captions.json")
    props = build_props(script, timeline, caps, out)
    video = step("Animation", lambda: render(script, props, out))
    step("Standbilder", lambda: stills(timeline, out))
    write_description(script, out)

    findings = []
    findings += step("Prüfung Technik", lambda: checks.check_technical(script, timeline, video))
    findings += checks.check_subtitles(script, timeline, caps)
    findings += checks.check_content(script)
    if not args.skip_sources:
        findings += step("Prüfung Quellen", lambda: checks.check_sources(script))

    errors = [f for f in findings if f["level"] == "fehler"]
    status = "Prüfung fehlgeschlagen" if errors else "wartet auf Freigabe"
    write_report(script, findings, status, timings, out)
    write_json(out / "status.json", {
        "clip": script["id"],
        "status": status,
        "video": "video.mp4",
        "sha256": sha256(video),
        "built": datetime.now().isoformat(timespec="seconds"),
        "errors": [f"{f['name']}: {f['detail']}" for f in errors],
    })
    print(f"\nStatus: {status}")
    for f in findings:
        if f["level"] != "ok":
            print(f"  [{f['level']}] {f['group']} · {f['name']}: {f['detail']}")
    print(f"Bericht: {out / 'pruefbericht.md'}")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
