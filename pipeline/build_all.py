"""Baut mehrere Clips nacheinander und schreibt eine Übersicht.

    .venv\\Scripts\\python -m pipeline.build_all              (alle Clips unter clips/)
    .venv\\Scripts\\python -m pipeline.build_all clip-002 clip-003
"""
from __future__ import annotations

import sys
import time
import traceback

from . import build
from .common import OUT, ROOT, read_json


def main(argv=None) -> int:
    names = (argv if argv is not None else sys.argv[1:]) or sorted(p.name for p in (ROOT / "clips").iterdir() if p.is_dir())
    rows = []
    for name in names:
        print(f"\n===== {name} =====", flush=True)
        t = time.time()
        try:
            build.main([name])
            st = read_json(OUT / name / "status.json")
            rows.append((name, st["status"], f"{time.time() - t:.0f} s", "; ".join(st.get("errors", []))))
        except Exception as e:
            traceback.print_exc()
            rows.append((name, "Abbruch", f"{time.time() - t:.0f} s", f"{type(e).__name__}: {e}"[:200]))
    lines = ["| Clip | Status | Dauer | Fehler |", "|---|---|---|---|"]
    lines += [f"| {a} | {b} | {c} | {d} |" for a, b, c, d in rows]
    (OUT / "uebersicht.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n" + "\n".join(lines))
    return 0 if all(r[1] == "wartet auf Freigabe" for r in rows) else 1


if __name__ == "__main__":
    sys.exit(main())
