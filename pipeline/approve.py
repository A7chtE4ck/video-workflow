"""Schritt 7: Freigabe durch einen Menschen.

    .venv\\Scripts\\python -m pipeline.approve clip-001

Gibt nur einen Clip frei, der alle Prüfungen bestanden hat und seitdem
nicht verändert wurde. Die Freigabe wird in clips/<id>/freigabe.json
festgehalten (mit Prüfsumme des Videos).
"""
from __future__ import annotations

import argparse
import sys
from datetime import datetime

from .build import sha256
from .common import OUT, ROOT, read_json, write_json


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("clip")
    args = ap.parse_args(argv)
    out = OUT / args.clip
    status_path = out / "status.json"
    if not status_path.exists():
        print("Noch nicht gebaut. Erst: python -m pipeline.build", args.clip)
        return 1
    status = read_json(status_path)
    if status["status"] != "wartet auf Freigabe":
        print(f"Freigabe nicht möglich, Status ist: {status['status']}")
        for e in status.get("errors", []):
            print("  -", e)
        return 1
    if sha256(out / status["video"]) != status["sha256"]:
        print("Das Video wurde nach der Prüfung verändert. Bitte neu bauen.")
        return 1
    record = {
        "clip": args.clip,
        "status": "freigegeben",
        "sha256": status["sha256"],
        "freigegeben_am": datetime.now().isoformat(timespec="seconds"),
        "freigegeben_von": "manuell",
    }
    status["status"] = "freigegeben"
    write_json(status_path, status)
    write_json(ROOT / "clips" / args.clip / "freigabe.json", record)
    print(f"{args.clip} ist freigegeben. Video: {out / status['video']}")
    print(f"Beschreibung zum Hochladen: {out / 'beschreibung.txt'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
