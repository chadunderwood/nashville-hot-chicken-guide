import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
venues = json.loads((root / "data/venues.json").read_text())
locked = json.loads((root / "data/locked-slugs.json").read_text())
print("count", len(venues["venues"]))
print("featured", [v["slug"] for v in venues["venues"] if v.get("featured")])
print("spice5", [v["slug"] for v in venues["venues"] if v["spiceLevel"] == 5])
print("slugs", [v["slug"] for v in venues["venues"]])
print("match_locked", [v["slug"] for v in venues["venues"]] == locked["slugs"])
req = [
    "slug",
    "name",
    "address",
    "hours",
    "signatureItems",
    "spiceLevel",
    "avgEntreePrice",
    "rating",
]
for v in venues["venues"]:
    missing = [k for k in req if k not in v]
    if missing:
        print("missing", v["slug"], missing)
    if len(v["signatureItems"]) > 6:
        print("too many sig", v["slug"])
    if v.get("blurb") and len(v["blurb"]) > 280:
        print("blurb long", v["slug"], len(v["blurb"]))
    page = root / "venues" / v["slug"] / "index.html"
    print("page", v["slug"], "ok" if page.exists() else "MISSING")
print("tagline", venues["site"]["tagline"])
print("about_len", len(venues["site"]["about"]))
