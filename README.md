# Video-Workflow: animierte Aufklärungsclips, kostenlos

Diese Pipeline macht aus einem Skript (Szenentabelle) einen fertig geprüften
Hochformat-Clip (1080 × 1920, 30 fps). Alles läuft lokal auf dem eigenen
Rechner und kostet nichts. Hochgeladen wird nichts: Ein Mensch gibt jeden
Clip frei und lädt ihn selbst hoch.

```
clips/<id>/script.json ─┬─► Stimme (Piper, Deutsch)
                        ├─► Untertitel (Whisper + Abgleich mit dem Skript)
                        ├─► Animation (Remotion, React)
                        └─► Prüfungen ─► out/<id>/pruefbericht.md ─► Freigabe (Mensch)
```

## Einmalig einrichten (Windows)

Voraussetzungen: Node.js 20+, Python 3.12, Git. Nichts wird systemweit installiert.

```powershell
npm install
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m piper.download_voices --download-dir models/piper de_DE-thorsten-high
```

Das Whisper-Modell (`medium`, etwa 1,5 GB) lädt sich beim ersten Lauf von selbst nach `models/whisper`.

## Einen Clip bauen

```powershell
.venv\Scripts\python -m pipeline.build clip-001
```

Das dauert auf einem Laptop etwa 3 bis 5 Minuten. Ergebnis in `out/clip-001/`:

| Datei | Inhalt |
|---|---|
| `video.mp4` | fertiger Clip mit eingebrannten Untertiteln |
| `subtitles.srt` | Untertitel zum separaten Hochladen (YouTube, Facebook) |
| `beschreibung.txt` | Beschreibungstext mit Quellen, KI-Hinweis und Hashtags |
| `pruefbericht.md` | Ergebnis aller automatischen Prüfungen |
| `kontaktbogen.png`, `frames/` | ein Standbild pro Szene zur schnellen Sichtprüfung |
| `status.json` | „wartet auf Freigabe“ oder „Prüfung fehlgeschlagen“ |

## Freigeben

Erst ansehen (mit und ohne Ton), dann:

```powershell
.venv\Scripts\python -m pipeline.approve clip-001
```

Die Freigabe klappt nur, wenn alle Prüfungen bestanden sind und das Video seitdem
nicht verändert wurde. Sie wird in `clips/<id>/freigabe.json` festgehalten.

## Was automatisch geprüft wird

- **Technik:** Format, Bildrate, Codecs, Länge, Bild und Ton gleich lang, Lautheit (−18 bis −13 LUFS), Dateigröße.
- **Untertitel und Aussprache:** Whisper hört die fertige Stimme ab, ohne das Skript zu kennen. Weicht das Gehörte vom Skript ab, ist meist die Aussprache falsch. Dann im Skript ein `speak`-Feld mit Lautschrift-Hilfe ergänzen (Beispiele in `clips/clip-001/script.json`). Außerdem: Untertitel = Skripttext, Länge, Überlappungen.
- **Inhalt:** Jede Zahl im Sprechertext und in den Einblendungen muss in einer Quelle stehen. KI-Kennzeichnung in der Beschreibung.
- **Quellen:** Jeder Link wird abgerufen, und die erwarteten Belege (`expect`) müssen auf der Seite stehen.

## Neuen Clip anlegen

`clips/clip-001` kopieren, `script.json` anpassen. Jede Szene hat:

| Feld | Bedeutung |
|---|---|
| `kind` | Szenenbaustein (siehe `src/scenes/`) |
| `text` | Sprechertext, zugleich Untertitel |
| `speak` | optional: Aussprache-Hilfe für die Stimme |
| `overlay`, `overlaySub`, `badge` | Texteinblendung |
| `countTo` | Zahl in der Einblendung zählt hoch |

Die Szenenbausteine von Clip 1 (Feed, Küchentisch mit Waage) sind auf dieses Thema
zugeschnitten. Für neue Themen kommen neue Bausteine in `src/scenes/` dazu.
Vorschau beim Gestalten: `npm run studio`.

## Lizenzen

- Stimme: Piper (GPL-3.0), Stimme „Thorsten“ (Datensatz CC0).
- Animation: [Remotion](https://www.remotion.dev/docs/license) ist kostenlos für Einzelpersonen und Teams bis 3 Personen.
- Untertitel: faster-whisper (MIT), Whisper-Modelle (MIT).
- Schrift: Nunito (SIL Open Font License).
