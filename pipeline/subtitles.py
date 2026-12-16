"""Schritt 6: Untertitel mit Whisper (lokal) und Abgleich mit dem Skript.

Whisper liefert Zeitstempel pro Wort. Der angezeigte Text kommt aber immer
aus dem Skript, so stimmen Schreibweise, Zahlen und Fachbegriffe. Wie gut
Whisper und Skript übereinstimmen, ist zugleich die Prüfung der Aussprache.
"""
from __future__ import annotations

import difflib
import re
from pathlib import Path

from .common import MODELS, norm_tokens, write_json

MAX_WORDS = 3
MAX_CHARS = 22
MIN_SHOW = 0.35  # Sekunden


def transcribe(audio: Path, prompt: str | None, model_size: str = "medium") -> tuple[list[dict], str]:
    from faster_whisper import WhisperModel

    samples = _load_16k(audio)
    # Standard ist der Prozessor: auf dem Laptop zuverlässig und schnell genug.
    # Die Grafikkarte braucht zusätzliche CUDA-Bibliotheken (WHISPER_DEVICE=cuda).
    import os

    if os.environ.get("WHISPER_DEVICE", "cpu") == "cuda":
        attempts = [("cuda", "float16"), ("cpu", "int8")]
    else:
        attempts = [("cpu", "int8")]
    last_err = None
    for device, compute in attempts:
        try:
            model = WhisperModel(model_size, device=device, compute_type=compute,
                                 download_root=str(MODELS / "whisper"))
            segments, _ = model.transcribe(
                samples, language="de", word_timestamps=True, beam_size=5,
                initial_prompt=prompt, vad_filter=False,
            )
            words = []
            for seg in segments:
                for w in seg.words or []:
                    words.append({"word": w.word.strip(), "start": w.start, "end": w.end})
            return words, f"{model_size} auf {device} ({compute})"
        except Exception as e:  # GPU-Bibliotheken fehlen o. Ä. -> nächster Versuch
            last_err = e
    raise RuntimeError(f"Whisper konnte nicht laufen: {last_err}")


def _load_16k(audio: Path):
    """Audio selbst dekodieren (16 kHz mono), unabhängig von PyAV-Versionen."""
    import numpy as np

    from .common import ffmpeg_exe
    import subprocess

    raw = subprocess.run(
        [ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-i", str(audio),
         "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def _manual_words() -> set[str]:
    """Wörter, die Whisper nicht zuverlässig schreiben kann (englische Namen u. Ä.)."""
    import json

    from .tts import LEXICON

    lex = json.loads(LEXICON.read_text(encoding="utf-8"))
    return {norm_tokens(w)[0] for w in lex.get("_nur_von_hand_pruefbar", []) if norm_tokens(w)}


def _display_words(script: dict) -> list[dict]:
    """Alle Wörter des Skripts mit Szene und normalisierten Teilwörtern."""
    manual = _manual_words()
    words = []
    for scene in script["scenes"]:
        for raw in scene["text"].split():
            norm = norm_tokens(raw)
            words.append({"text": raw, "scene": scene["id"], "norm": norm,
                          "manual": bool(norm) and all(t in manual for t in norm)})
    return words


def align(script: dict, timeline: dict, heard: list[dict]) -> tuple[list[dict], dict]:
    words = _display_words(script)
    # Flache Liste der Teil-Tokens, jeweils mit Index des Skriptworts
    s_tokens, s_owner = [], []
    for i, w in enumerate(words):
        for t in w["norm"]:
            s_tokens.append(t)
            s_owner.append(i)
    # Whisper schreibt Zahlen manchmal getrennt („58 .851“): wieder zusammenfügen
    merged: list[dict] = []
    for w in heard:
        if merged and re.match(r"^[.,]\d", w["word"]) and re.search(r"\d$", merged[-1]["word"]):
            merged[-1] = {"word": merged[-1]["word"] + w["word"], "start": merged[-1]["start"], "end": w["end"]}
        else:
            merged.append(dict(w))
    heard = merged
    h_tokens, h_times = [], []
    for w in heard:
        for t in norm_tokens(w["word"]):
            h_tokens.append(t)
            h_times.append((w["start"], w["end"]))

    sm = difflib.SequenceMatcher(a=s_tokens, b=h_tokens, autojunk=False)
    matched_tok = [None] * len(s_tokens)
    for block in sm.get_matching_blocks():
        for k in range(block.size):
            matched_tok[block.a + k] = h_times[block.b + k]

    # Zeiten je Skriptwort aus seinen Teil-Tokens
    for w in words:
        w["start"] = w["end"] = None
    for ti, owner in enumerate(s_owner):
        t = matched_tok[ti]
        if t is None:
            continue
        w = words[owner]
        w["start"] = t[0] if w["start"] is None else min(w["start"], t[0])
        w["end"] = t[1] if w["end"] is None else max(w["end"], t[1])

    # Fehlende Zeiten innerhalb der Szene linear auffüllen
    scene_bounds = {s["id"]: (s["start"], s["speechEnd"]) for s in timeline["scenes"]}
    stats = {}
    for sid, (s0, s1) in scene_bounds.items():
        idx = [i for i, w in enumerate(words) if w["scene"] == sid]
        auto = [i for i in idx if not words[i]["manual"]]
        matched = sum(1 for i in auto if words[i]["start"] is not None
                      and s0 - 0.6 <= words[i]["start"] <= s1 + 0.3)
        for i in idx:  # Treffer außerhalb der eigenen Szene verwerfen
            if words[i]["start"] is not None and not (s0 - 0.6 <= words[i]["start"] <= s1 + 0.3):
                words[i]["start"] = words[i]["end"] = None
        stats[sid] = {"words": len(auto), "matched": matched,
                      "ratio": round(matched / max(1, len(auto)), 3),
                      "unmatched": [words[i]["text"] for i in auto if words[i]["start"] is None],
                      "manual": [words[i]["text"] for i in idx if words[i]["manual"]]}
        _interpolate([words[i] for i in idx], s0, s1)
    return words, stats


def _interpolate(ws: list[dict], s0: float, s1: float) -> None:
    n = len(ws)
    anchors = [(-1, s0)] + [(i, w["start"]) for i, w in enumerate(ws) if w["start"] is not None] + [(n, s1)]
    for (ia, ta), (ib, tb) in zip(anchors, anchors[1:]):
        gap = ib - ia
        for k in range(ia + 1, ib):
            t = ta + (tb - ta) * (k - ia) / gap
            ws[k]["start"] = t
            ws[k]["end"] = t + (tb - ta) / gap
    for i, w in enumerate(ws):
        w["start"] = max(s0, min(w["start"], s1))
        w["end"] = max(w["start"] + 0.05, min(w["end"], s1))


def chunk(words: list[dict], timeline: dict) -> list[dict]:
    """2 bis 3 Wörter pro Einblendung, Umbruch an Satzzeichen und Szenengrenzen."""
    scene_end = {s["id"]: s["visualEnd"] for s in timeline["scenes"]}
    caps, cur = [], []

    def flush():
        if cur:
            caps.append({"text": " ".join(w["text"] for w in cur), "start": cur[0]["start"],
                         "wordEnd": cur[-1]["end"], "scene": cur[0]["scene"]})
            cur.clear()

    for i, w in enumerate(words):
        if cur and (w["scene"] != cur[0]["scene"] or len(cur) >= MAX_WORDS
                    or len(" ".join(x["text"] for x in cur + [w])) > MAX_CHARS):
            flush()
        cur.append(w)
        if w["text"][-1] in ".?!:;,“":
            flush()
    flush()

    # Zu kurze Einblendungen (unter MIN_SHOW) mit der nächsten zusammenlegen
    i = 0
    while i < len(caps) - 1:
        c, nxt = caps[i], caps[i + 1]
        if nxt["scene"] == c["scene"] and nxt["start"] - c["start"] < MIN_SHOW:
            c["text"] += " " + nxt["text"]
            c["wordEnd"] = nxt["wordEnd"]
            del caps[i + 1]
        else:
            i += 1

    for i, c in enumerate(caps):
        nxt = caps[i + 1] if i + 1 < len(caps) else None
        hard_end = scene_end[c["scene"]]
        end = c["wordEnd"] + 0.35
        if nxt is not None:
            end = min(end, nxt["start"]) if nxt["scene"] == c["scene"] else min(end, hard_end)
        c["end"] = round(max(end, min(c["start"] + MIN_SHOW, nxt["start"] if nxt else hard_end)), 3)
        c["start"] = round(c["start"], 3)
        del c["wordEnd"]
    return caps


def _ts(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def write_srt(caps: list[dict], path: Path) -> None:
    lines = []
    for i, c in enumerate(caps, 1):
        lines += [str(i), f"{_ts(c['start'])} --> {_ts(c['end'])}", c["text"], ""]
    path.write_text("\n".join(lines), encoding="utf-8")


def make_subtitles(script: dict, timeline: dict, out: Path, model_size: str = "medium") -> dict:
    # Bewusst ohne Skript als Hinweis: Whisper soll hören, was wirklich gesprochen
    # wird, sonst fällt eine falsche Aussprache bei der Prüfung nicht auf.
    heard, engine = transcribe(out / "voice.wav", None, model_size)
    words, stats = align(script, timeline, heard)
    caps = chunk(words, timeline)
    write_srt(caps, out / "subtitles.srt")
    result = {"engine": engine, "heard": " ".join(w["word"] for w in heard),
              "alignment": stats, "captions": caps}
    write_json(out / "captions.json", result)
    return result
