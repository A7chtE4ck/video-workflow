"""Schritt 4: Sprachausgabe mit Piper (lokal, kostenlos).

Jede Szene wird einzeln gesprochen. Dadurch kennen wir die Szenengrenzen
exakt und die Animation kann sich danach richten.
"""
from __future__ import annotations

import array
import json
import re
import wave
from pathlib import Path

from .common import MODELS, run_ffmpeg, write_json

LEXICON = Path(__file__).with_name("aussprache.json")

LEAD_IN_MS = 400
TAIL_MS = 2600  # Platz für die Endkarte nach dem letzten Wort


_ONES = ["", "ein", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"]
_TENS = {2: "zwanzig", 3: "dreißig", 4: "vierzig", 5: "fünfzig", 6: "sechzig", 7: "siebzig", 8: "achtzig", 9: "neunzig"}


_TWO_DIGITS = re.compile(r"(?<![\d.,])\d{2}(?!\d)(?![.,]\d)")


def _two_digit_words(m: re.Match) -> str:
    """Piper spricht 34 als „vier und dreißig“ mit Pause. Ausgeschrieben klingt es richtig."""
    n = int(m.group(0))
    if 21 <= n <= 99 and n % 10:
        return _ONES[n % 10] + "und" + _TENS[n // 10]
    return m.group(0)


_YEAR = re.compile(r"(?<![\d.,])20\d{2}(?![\d.,]?\d)")


def _year_words(m: re.Match) -> str:
    """Piper zerhackt Jahreszahlen („zweitausendfünf … und zwanzig“). Ausgeschrieben klingen sie richtig."""
    rest = int(m.group(0)) % 100
    if rest == 0:
        tail = ""
    elif rest < 10:
        tail = ["", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun"][rest]
    elif rest < 20:
        tail = ["zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn",
                "achtzehn", "neunzehn"][rest - 10]
    else:
        tail = (_ONES[rest % 10] + "und" if rest % 10 else "") + _TENS[rest // 10]
    return "zweitausend" + tail


def _numbers_to_speech(text: str) -> str:
    return _TWO_DIGITS.sub(_two_digit_words, _YEAR.sub(_year_words, text))


def spoken_text(scene: dict) -> str:
    """Text für die Stimme: eigenes speak-Feld oder Skripttext mit Aussprache-Hilfen."""
    if scene.get("speak"):
        return _numbers_to_speech(scene["speak"])
    lex = {k: v for k, v in json.loads(LEXICON.read_text(encoding="utf-8")).items() if not k.startswith("_")}
    text = scene["text"]
    for word in sorted(lex, key=len, reverse=True):
        text = re.sub(rf"(?<![\wäöüß]){re.escape(word)}(?![\wäöüß])", lex[word], text)
    return _numbers_to_speech(text)


def _silence(n_samples: int) -> bytes:
    return array.array("h", [0] * n_samples).tobytes()


def synthesize(script: dict, out: Path) -> dict:
    from piper import PiperVoice, SynthesisConfig

    voice_name = script.get("voice", "de_DE-thorsten-high")
    model = MODELS / "piper" / f"{voice_name}.onnx"
    if not model.exists():
        raise FileNotFoundError(
            f"Stimme fehlt: {model}. Einmalig laden mit:\n"
            f"  .venv\\Scripts\\python -m piper.download_voices --download-dir models/piper {voice_name}"
        )
    voice = PiperVoice.load(str(model))
    # Weniger Zufall in der Stimme = gleichmäßigere Aussprache von Lauf zu Lauf
    cfg = SynthesisConfig(length_scale=float(script.get("lengthScale", 1.0)),
                          noise_scale=0.5, noise_w_scale=0.6)
    pause_ms = int(script.get("pauseAfterSceneMs", 350))

    parts_dir = out / "tts"
    parts_dir.mkdir(exist_ok=True)
    rate = None
    pcm = bytearray()
    scenes = []

    def add_silence(ms: int) -> None:
        pcm.extend(_silence(int(rate * ms / 1000)))

    for i, scene in enumerate(script["scenes"]):
        part = parts_dir / f"scene-{scene['id']:02d}.wav"
        with wave.open(str(part), "wb") as wf:
            voice.synthesize_wav(spoken_text(scene), wf, syn_config=cfg)
        with wave.open(str(part), "rb") as wf:
            if rate is None:
                rate = wf.getframerate()
                add_silence(LEAD_IN_MS)
            frames = wf.readframes(wf.getnframes())
        start = len(pcm) / 2 / rate
        pcm.extend(frames)
        speech_end = len(pcm) / 2 / rate
        add_silence(TAIL_MS if i == len(script["scenes"]) - 1 else pause_ms)
        scenes.append({"id": scene["id"], "start": start, "speechEnd": speech_end})

    total = len(pcm) / 2 / rate
    # Szenen lückenlos: jede Szene endet, wo die nächste beginnt (Bild wechselt kurz vor der Stimme).
    for i, s in enumerate(scenes):
        s["visualStart"] = 0.0 if i == 0 else max(scenes[i - 1]["speechEnd"], s["start"] - 0.15)
    for i, s in enumerate(scenes):
        s["visualEnd"] = scenes[i + 1]["visualStart"] if i + 1 < len(scenes) else total

    raw = out / "voice_raw.wav"
    with wave.open(str(raw), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(rate)
        wf.writeframes(bytes(pcm))

    # Lautheit für Social Media normalisieren (etwa -16 LUFS), 48 kHz.
    voice = out / "voice.wav"
    run_ffmpeg([
        "-y", "-i", str(raw),
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-ar", "48000", "-ac", "1", str(voice),
    ])
    timeline = {"duration": total, "scenes": scenes, "voice": voice_name}
    write_json(out / "timeline.json", timeline)
    return timeline
