"""Automatische Prüfungen: Technik, Untertitel, Inhalt und Quellen.

Ergebnis ist eine Liste von Befunden. "fehler" stoppt die Freigabe,
"hinweis" wird im Bericht gezeigt, blockiert aber nicht.
"""
from __future__ import annotations

import re
from pathlib import Path

from .common import HEIGHT, WIDTH, FPS, run_ffmpeg

MIN_MATCH = 0.85   # darunter: Aussprache oder Text stimmt nicht
GOOD_MATCH = 0.95
MAX_CAPTION_CHARS = 24


def _f(group, name, ok, detail="", level="fehler"):
    return {"group": group, "name": name, "ok": bool(ok), "level": "ok" if ok else level, "detail": detail}


# ---------- Technik ----------

def probe(video: Path) -> dict:
    err = run_ffmpeg(["-i", str(video)], check=False).stderr
    info = {}
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    if m:
        info["duration"] = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
    m = re.search(r"Video: (\w+).*?, (\d{3,5})x(\d{3,5})", err)
    if m:
        info["vcodec"], info["width"], info["height"] = m[1], int(m[2]), int(m[3])
    m = re.search(r"([\d.]+) fps", err)
    if m:
        info["fps"] = float(m[1])
    m = re.search(r"Audio: (\w+).*?, (\d+) Hz", err)
    if m:
        info["acodec"], info["arate"] = m[1], int(m[2])
    loud = run_ffmpeg(["-i", str(video), "-af", "ebur128=peak=true", "-f", "null", "-"], check=False).stderr
    m = re.findall(r"I:\s+(-?[\d.]+) LUFS", loud)
    if m:
        info["lufs"] = float(m[-1])
    m = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", loud)
    if m:
        info["truePeak"] = float(m[-1])
    return info


def check_technical(script: dict, timeline: dict, video: Path) -> list[dict]:
    if not video.exists():
        return [_f("Technik", "Video vorhanden", False, str(video))]
    i = probe(video)
    lo, hi = script.get("targetDurationSec", [45, 90])
    size_mb = video.stat().st_size / 1e6
    return [
        _f("Technik", "Format 1080 × 1920", (i.get("width"), i.get("height")) == (WIDTH, HEIGHT),
           f"{i.get('width')} × {i.get('height')}"),
        _f("Technik", "30 Bilder pro Sekunde", abs(i.get("fps", 0) - FPS) < 0.01, f"{i.get('fps')} fps"),
        _f("Technik", "Codec H.264 + AAC", i.get("vcodec") == "h264" and i.get("acodec") == "aac",
           f"{i.get('vcodec')} / {i.get('acodec')}"),
        _f("Technik", f"Länge {lo} bis {hi} s", lo <= i.get("duration", 0) <= hi, f"{i.get('duration', 0):.1f} s"),
        _f("Technik", "Bild und Ton gleich lang", abs(i.get("duration", 0) - timeline["duration"]) < 0.25,
           f"Video {i.get('duration', 0):.2f} s, Stimme {timeline['duration']:.2f} s"),
        _f("Technik", "Lautheit −18 bis −13 LUFS", -18 <= i.get("lufs", -99) <= -13, f"{i.get('lufs')} LUFS"),
        _f("Technik", "Spitzenpegel unter −1 dBFS", i.get("truePeak", 0) <= -1.0, f"{i.get('truePeak')} dBFS",
           level="hinweis"),
        _f("Technik", "Dateigröße unter 250 MB", size_mb < 250, f"{size_mb:.1f} MB"),
    ]


# ---------- Untertitel ----------

def check_subtitles(script: dict, timeline: dict, captions: dict) -> list[dict]:
    out = []
    for sid, st in captions["alignment"].items():
        r = st["ratio"]
        miss = ", ".join(st["unmatched"]) or "keine"
        if r >= GOOD_MATCH:
            out.append(_f("Untertitel", f"Szene {sid}: Stimme = Skript", True, f"{r:.0%}, abweichend: {miss}"))
        else:
            out.append(_f("Untertitel", f"Szene {sid}: Stimme = Skript", r >= MIN_MATCH and False,
                          f"{r:.0%}, abweichend: {miss}", level="fehler" if r < MIN_MATCH else "hinweis"))
    manual = sorted({w for st in captions["alignment"].values() for w in st.get("manual", [])})
    if manual:
        out.append(_f("Untertitel", "von Hand anhören (englische Begriffe)", False,
                      ", ".join(manual), level="hinweis"))
    caps = captions["captions"]
    script_text = " ".join(s["text"] for s in script["scenes"]).split()
    cap_text = " ".join(c["text"] for c in caps).split()
    out.append(_f("Untertitel", "Untertitel enthalten genau den Skripttext", script_text == cap_text,
                  f"{len(cap_text)} von {len(script_text)} Wörtern"))
    long = [c["text"] for c in caps if len(c["text"]) > MAX_CAPTION_CHARS]
    out.append(_f("Untertitel", f"höchstens {MAX_CAPTION_CHARS} Zeichen pro Einblendung", not long,
                  "; ".join(long) or f"{len(caps)} Einblendungen", level="hinweis"))
    short = [c["text"] for c in caps if c["end"] - c["start"] < 0.3]
    out.append(_f("Untertitel", "jede Einblendung mindestens 0,3 s", not short, "; ".join(short) or "ok"))
    overlap = [caps[i]["text"] for i in range(len(caps) - 1) if caps[i]["end"] > caps[i + 1]["start"] + 1e-3]
    out.append(_f("Untertitel", "keine Überlappungen", not overlap, "; ".join(overlap) or "ok"))
    inside = all(0 <= c["start"] < c["end"] <= timeline["duration"] + 0.01 for c in caps)
    out.append(_f("Untertitel", "alle Einblendungen innerhalb des Videos", inside))
    return out


# ---------- Inhalt und Quellen ----------

_NUM = re.compile(r"\d+(?:[.,]\d+)?")


def _numbers(text: str) -> set[int]:
    return {int(float(n.replace(".", "").replace(",", "."))) for n in _NUM.findall(text)}


KNOWN_KINDS = {"feed", "grundsicherung", "asyl", "sachleistung", "anerkannt", "gemeinsam",
               "hook", "icon", "balken", "prozent", "liste", "menschen", "abschluss"}


def check_content(script: dict) -> list[dict]:
    out = []
    unknown = [f"Szene {s['id']}: {s['kind']}" for s in script["scenes"] if s["kind"] not in KNOWN_KINDS]
    out.append(_f("Inhalt", "alle Szenenbausteine bekannt", not unknown, "; ".join(unknown) or "ok"))
    spoken = " ".join(s["text"] for s in script["scenes"])
    spoken_nums = _numbers(spoken)
    source_nums = set()
    for src in script.get("sources", []):
        source_nums |= _numbers(src.get("claim", "") + " " + " ".join(src.get("expect", [])))
    counts = [s["countTo"] for s in script["scenes"] if s.get("countTo")]
    diffs = {abs(a - b) for a in counts for b in counts if a != b}

    def derived(n: int) -> bool:
        return n in source_nums or any(abs(n - d) <= 0.1 * d for d in diffs)

    unbelegt = sorted(n for n in spoken_nums if not derived(n) and not 1900 < n < 2100)
    out.append(_f("Inhalt", "jede Zahl im Text steht in einer Quelle", not unbelegt,
                  "ohne Beleg: " + ", ".join(map(str, unbelegt)) if unbelegt else "ok"))
    years = sorted(n for n in spoken_nums if 1900 < n < 2100)
    out.append(_f("Inhalt", "Jahreszahlen im Text", True, ", ".join(map(str, years)) or "keine"))
    for s in script["scenes"]:
        shown = " ".join(filter(None, [s.get("overlay"), s.get("overlaySub"), s.get("badge"),
                                       s.get("claim"), *(s.get("items") or []),
                                       *[f"{b['value']} {b.get('display', '')}" for b in s.get("bars") or []],
                                       str(s["percent"]) if s.get("percent") is not None else None]))
        for n in _numbers(shown):
            if n <= 10 or 1900 < n < 2100:  # Aufzählungen und Jahreszahlen
                continue
            ok = n in spoken_nums or n in source_nums or n in diffs
            out.append(_f("Inhalt", f"Szene {s['id']}: Einblendung {n} belegt", ok,
                          "steht im Sprechertext oder ist die Differenz zweier belegter Zahlen" if ok else shown))
    desc = script.get("description", "")
    out.append(_f("Inhalt", "KI-Stimme in der Beschreibung gekennzeichnet", "KI-generiert" in desc))
    out.append(_f("Inhalt", "Quellen angegeben", len(script.get("sources", [])) >= 1,
                  f"{len(script.get('sources', []))} Quellen"))
    return out


def check_sources(script: dict) -> list[dict]:
    import requests

    out = []
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) "
                      "Chrome/130.0 Safari/537.36",
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "de-DE,de;q=0.9,en;q=0.8",
    }
    thousands = re.compile(r"(?<=\d)\s*[.\s]\s*(?=\d{3}\b)")
    for src in script.get("sources", []):
        name = src["title"][:60]
        try:
            # checkUrl: maschinenlesbare Fassung derselben Quelle (z. B. Volltext-API), falls die
            # Seite für Menschen automatische Abrufe blockiert
            for attempt in range(3):  # langsame Server: bis zu dreimal versuchen
                try:
                    r = requests.get(src.get("checkUrl", src["url"]), headers=headers, timeout=60,
                                     allow_redirects=True)
                    break
                except requests.exceptions.Timeout:
                    if attempt == 2:
                        raise
            if "pdf" in r.headers.get("content-type", "") or r.content[:4] == b"%PDF":
                import io

                from pypdf import PdfReader

                text = " ".join(p.extract_text() or "" for p in PdfReader(io.BytesIO(r.content)).pages)
            else:
                r.encoding = r.apparent_encoding or r.encoding
                text = re.sub(r"<[^>]+>", " ", r.text)
            text = text.replace("\u00a0", " ").replace("\u202f", " ")
            text = thousands.sub("", text)  # 1.000 / 1 000 -> 1000
            text = re.sub(r"\s+", " ", text)
            out.append(_f("Quellen", f"erreichbar: {name}", r.status_code == 200, f"HTTP {r.status_code}"))
            if r.status_code == 200:
                missing = [e for e in src.get("expect", []) if thousands.sub("", e).lower() not in text.lower()]
                out.append(_f("Quellen", f"Beleg gefunden: {name}", not missing,
                              "fehlt: " + ", ".join(missing) if missing else "„" + "“, „".join(src.get("expect", [])) + "“ steht auf der Seite"))
        except Exception as e:
            out.append(_f("Quellen", f"erreichbar: {name}", False, f"{type(e).__name__}: {e}"[:200]))
    return out
