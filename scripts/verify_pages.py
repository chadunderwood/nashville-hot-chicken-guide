#!/usr/bin/env python3
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8878"
root = Path(__file__).resolve().parents[1]
slugs = json.loads((root / "data/locked-slugs.json").read_text())["slugs"]
paths = ["/", "/venues.html", "/about.html", "/venues/", "/data/venues.json"]
paths += [f"/venues/{slug}/" for slug in slugs]
fail = 0
for path in paths:
    url = BASE + path
    try:
        with urllib.request.urlopen(url, timeout=10) as res:
            code = res.status
    except urllib.error.HTTPError as err:
        code = err.code
    except Exception as err:
        print("FAIL", path, err)
        fail += 1
        continue
    mark = "ok" if 200 <= code < 400 else "FAIL"
    if mark == "FAIL":
        fail += 1
    print(mark, code, path)
print(f"{len(paths) - fail}/{len(paths)} ok")
sys.exit(1 if fail else 0)
