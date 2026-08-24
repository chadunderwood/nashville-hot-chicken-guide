#!/usr/bin/env python3
"""Build one /venues/{slug}/ page per locked research location."""

from __future__ import annotations

import html
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PAGES_SRC = Path(
    "/Users/chad/.hermes/kanban/attachments/t_917994b2/pages.json"
)
LOCKED_SRC = Path(
    "/Users/chad/.hermes/kanban/attachments/t_8bfd2120/locations.json"
)
LIVE_JSON = ROOT / "data" / "venues.json"

# Carry spice / price / rating from the live 16 where the concept matches.
# New research-only doors get guide-assigned values from the sourced write-ups
# (Infatuation heat notes, Eater standout language, typical plate price).
LIVE_TO_LOCKED = {
    "princes-hot-chicken-south": "princes-south",
    "hattie-bs-midtown": "hattie-bs-melrose",
    "boltons-east-nashville": "boltons",
    "pepperfire": "pepperfire",
    "reds-615-kitchen": "reds-615-kitchen",
    "brave-idiot": "brave-idiot",
    "four-hundred-degrees": "400-degrees",
    "party-fowl-donelson": "party-fowl-donelson",
    "bj-hot-chicken-murfreesboro-pike": "bj-hot-chicken-nashville",
    "helens-jefferson-street": "helens-hot-chicken",
    "waldos-germantown": "waldos-germantown",
    "bishops-meat-and-three": "bishops-franklin",
    "macks-hot-chicken": "macks-smyrna",
}

NEW_STATS = {
    "lillys-hot-chicken": {
        "spiceLevel": 4,
        "avgEntreePrice": 14,
        "rating": 4.0,
        "blurb": "Farmers' Market stall. Infatuation #8. Heat above the first rung lasts.",
    },
    "slow-burn-nashville": {
        "spiceLevel": 3,
        "avgEntreePrice": 15,
        "rating": 3.8,
        "blurb": "Current Eater pin at 614 18th Ave N. Call before you drive.",
    },
    "subculture-nolensville": {
        "spiceLevel": 3,
        "avgEntreePrice": 15,
        "rating": 4.0,
        "blurb": "Eater original. Official site marks 5737 Nolensville Pike permanently closed.",
    },
    "granddaddys-joelton": {
        "spiceLevel": 3,
        "avgEntreePrice": 15,
        "rating": 3.7,
        "blurb": "Joelton (Davidson County) shop on the official site. Call or text first.",
    },
    "moores-hendersonville": {
        "spiceLevel": 4,
        "avgEntreePrice": 13,
        "rating": 4.5,
        "blurb": "Eater suburb standout in Hendersonville. Strip-mall waits run long.",
    },
}

FEATURED = {"princes-south", "boltons", "reds-615-kitchen"}
SPICE = {1: "Mild", 2: "Medium", 3: "Hot", 4: "XHot", 5: "Fire"}
ICON = (
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' "
    "viewBox='0 0 32 32'%3E%3Crect fill='%239B1B1B' width='32' height='32' "
    "rx='4'/%3E%3Ctext x='16' y='22' text-anchor='middle' fill='%23FFF8F0' "
    "font-size='16' font-family='Georgia,serif'%3EH%3C/text%3E%3C/svg%3E"
)


def e(s: object) -> str:
    return html.escape(str(s), quote=True)


def initials(name: str) -> str:
    words = [
        w
        for w in re.split(r"\s+", name)
        if not re.match(r"^(and|&|the|of|a)$", w, re.I)
    ]
    return "".join(w[0] for w in words[:2]).upper()


def price_label(avg: float) -> str:
    if avg < 13:
        return "$"
    if avg < 18:
        return "$$"
    return "$$$"


def short_hours(hours: str) -> str:
    return re.split(r" Hours from | Official | Confirm | Eater venue", hours, maxsplit=1)[
        0
    ].strip()


def cite_html(text: str) -> str:
    return re.sub(r"\[(\d+)\]", r'<sup class="cite">[\1]</sup>', e(text))


def pips(level: int) -> str:
    dots = "".join(
        f'<span class="pip{" on" if i <= level else ""}"></span>' for i in range(1, 6)
    )
    label = SPICE.get(level, "")
    return (
        f'<span class="pips" aria-label="Spice {level} of 5, {label}">{dots}</span>'
    )


def page_html(page: dict, stats: dict, sources: dict) -> str:
    name = page["name"]
    slug = page["slug"]
    spice = stats["spiceLevel"]
    price = stats["avgEntreePrice"]
    rating = stats["rating"]
    status = page.get("status") or "open"
    aka = page.get("also_known_as") or []
    related = page.get("related") or []
    context = page.get("context") or []
    signature = page.get("signature") or []
    src_ids = [str(s) for s in page.get("source_ids") or []]

    aka_html = (
        f'<p class="aka">Also known as {e(", ".join(aka))}</p>' if aka else ""
    )
    status_cls = "is-closed" if status == "closed" else ""
    phone = page.get("phone")
    website = page.get("website")
    phone_html = (
        f'<div><dt>Phone</dt><dd><a href="tel:{e(phone)}">{e(phone)}</a></dd></div>'
        if phone
        else ""
    )
    web_html = (
        f'<div><dt>Website</dt><dd><a href="{e(website)}">{e(website)}</a></dd></div>'
        if website
        else ""
    )
    sig_items = "".join(f"<li>{e(i)}</li>" for i in signature)
    context_html = "".join(f"<p>{cite_html(p)}</p>" for p in context)
    related_html = ""
    if related:
        items = "".join(f"<li>{cite_html(r)}</li>" for r in related)
        related_html = (
            "<section class=\"page-section\">"
            "<p class=\"eyebrow\">Related doors</p>"
            "<h2>Not a second v1 page</h2>"
            f"<ul class=\"sig\">{items}</ul></section>"
        )
    src_items = []
    for sid in src_ids:
        src = sources.get(sid) or {}
        title = src.get("title") or f"Source {sid}"
        url = src.get("url") or ""
        pub = src.get("publisher") or ""
        if url.startswith("http"):
            src_items.append(
                f'<li>[{e(sid)}] <a href="{e(url)}">{e(title)}</a>'
                f"{f' — {e(pub)}' if pub else ''}</li>"
            )
        else:
            src_items.append(
                f"<li>[{e(sid)}] {e(title)}{f' — {e(pub)}' if pub else ''}</li>"
            )
    maps = (
        "https://maps.google.com/?q="
        + html.escape(page["address"], quote=False).replace(" ", "+")
    )
    # encodeURIComponent-ish for maps
    from urllib.parse import quote_plus

    maps = "https://maps.google.com/?q=" + quote_plus(page["address"])
    blurb = stats.get("blurb") or page.get("why_address") or ""

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{e(name)} — Nashville Hot Chicken Guide</title>
  <meta name="description" content="{e(blurb)[:160]}">
  <link rel="icon" href="{ICON}">
  <link rel="preload" href="../../fonts/fraunces-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="../../fonts/source-sans-3-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../../css/fonts.css">
  <link rel="stylesheet" href="../../css/tokens.css">
  <link rel="stylesheet" href="../../css/app.css">
</head>
<body data-page="venue" data-slug="{e(slug)}">
  <a class="skip" href="#main">Skip to content</a>
  <header class="header">
    <div class="wrap header-inner">
      <a class="wordmark" href="../../index.html">Nashville Hot Chicken Guide</a>
      <nav class="nav" aria-label="Primary">
        <a href="../../venues.html" data-nav="venues">Venues</a>
        <a href="../../about.html" data-nav="about">About</a>
        <a class="btn btn-primary" href="../../venues.html">Browse</a>
      </nav>
      <div class="header-actions">
        <a class="btn btn-primary header-browse" href="../../venues.html">Browse</a>
        <button class="burger" type="button" data-burger aria-expanded="false" aria-controls="mobile-nav" aria-label="Open menu">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>
  </header>
  <div class="mobile-nav" id="mobile-nav" data-mobile-nav>
    <a href="../../venues.html">Venues</a>
    <a href="../../about.html">About</a>
  </div>

  <main id="main" class="wrap detail">
    <p><a data-back href="../../venues.html">← All venues</a></p>
    <div class="detail-hero">
      <div class="photo-well" data-spice="{spice}" aria-hidden="true">{e(initials(name))}</div>
      <div>
        <p class="eyebrow">{e(page.get("municipality") or "Venue")} · {e(page.get("bucket") or "core")}</p>
        <h1>{e(name)}</h1>
        {aka_html}
        <p><span class="status-pill {status_cls}">{e(status)}</span></p>
        <div class="row-meta">
          {pips(spice)}
          <span class="meta">{e(SPICE.get(spice, ""))}</span>
          <span class="meta">{price_label(price)}</span>
          <span class="meta">{float(rating):.1f} <span class="rating-den">/ 5</span></span>
        </div>
        <p class="dek" style="margin-top:16px">{e(page.get("why_address") or blurb)}</p>
        <p class="meta" style="margin-top:16px"><a href="{e(maps)}">{e(page["address"])}</a></p>
        <p class="meta">{e(page.get("hours") or "")}</p>
      </div>
    </div>

    <section class="facts card-plain">
      <dl>
        <dt>County</dt><dd>{e(page.get("county") or "")}</dd>
        <dt>Format</dt><dd>{e(page.get("format") or "")}</dd>
        {phone_html}
        {web_html}
      </dl>
    </section>

    <section class="page-section">
      <p class="eyebrow">Signature items</p>
      <h2>What to order</h2>
      <ul class="sig">{sig_items}</ul>
    </section>

    <section class="page-section prose-stack">
      <p class="eyebrow">Sourced context</p>
      <h2>The bird</h2>
      {context_html}
    </section>

    {related_html}

    <section class="page-section">
      <p class="eyebrow">Citations</p>
      <h2>Sources</h2>
      <ul class="sources">{"".join(src_items)}</ul>
    </section>
  </main>

  <footer class="footer">
    <div class="wrap footer-inner">
      <p>Nashville Hot Chicken Guide</p>
      <div class="footer-links">
        <a href="../../venues.html">Venues</a>
        <a href="../../about.html">About</a>
      </div>
      <p class="meta">Independent guide. Not affiliated with any restaurant. Pages sourced 2026-08-24.</p>
    </div>
  </footer>
  <script type="module">
    import {{ initChrome }} from "../../js/render.js";
    initChrome();
    const q = sessionStorage.getItem("nhc:listQuery") || "";
    const back = document.querySelector("[data-back]");
    if (back) back.setAttribute("href", "../../venues.html" + q);
  </script>
</body>
</html>
"""


def venues_index_html() -> str:
    return """<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="refresh" content="0; url=../venues.html">
  <title>Venues — Nashville Hot Chicken Guide</title>
  <link rel="canonical" href="../venues.html">
</head>
<body>
  <p><a href="../venues.html">Browse venues</a></p>
</body>
</html>
"""


def main() -> None:
    pages_doc = json.loads(PAGES_SRC.read_text())
    locked = json.loads(LOCKED_SRC.read_text())
    live = json.loads(LIVE_JSON.read_text())
    sources = pages_doc["sources"]
    pages = pages_doc["pages"]
    locked_slugs = [row["slug"] for row in locked["pages"]]
    page_slugs = [row["slug"] for row in pages]
    if page_slugs != locked_slugs:
        raise SystemExit(f"pages.json slugs != locked list: {page_slugs} vs {locked_slugs}")

    live_by_locked: dict[str, dict] = {}
    for row in live["venues"]:
        mapped = LIVE_TO_LOCKED.get(row["slug"])
        if mapped:
            live_by_locked[mapped] = row

    venues_out = []
    dest_root = ROOT / "venues"
    if dest_root.exists():
        shutil.rmtree(dest_root)
    dest_root.mkdir(parents=True)
    (dest_root / "index.html").write_text(venues_index_html(), encoding="utf-8")

    for page in pages:
        slug = page["slug"]
        live_row = live_by_locked.get(slug)
        if live_row:
            stats = {
                "spiceLevel": live_row["spiceLevel"],
                "avgEntreePrice": live_row["avgEntreePrice"],
                "rating": live_row["rating"],
                "blurb": live_row.get("blurb") or page.get("why_address"),
            }
        else:
            stats = dict(NEW_STATS[slug])
        hours = short_hours(page.get("hours") or (live_row or {}).get("hours") or "Call ahead.")
        venue = {
            "slug": slug,
            "name": page["name"],
            "address": page["address"],
            "hours": hours,
            "signatureItems": (page.get("signature") or ["Hot chicken"])[:6],
            "spiceLevel": stats["spiceLevel"],
            "avgEntreePrice": stats["avgEntreePrice"],
            "rating": stats["rating"],
            "featured": slug in FEATURED,
            "blurb": (stats.get("blurb") or "")[:280],
        }
        venues_out.append(venue)
        out_dir = dest_root / slug
        out_dir.mkdir(parents=True)
        (out_dir / "index.html").write_text(
            page_html(page, stats, sources), encoding="utf-8"
        )

    about = live["site"]["about"]
    about = about.replace(
        "This site is a practical map, not a tourist checklist: South Nashville originals, East Nashville counters, a West End walk-up window, and a few trucks.",
        "This site is a practical map of 18 research-locked rooms: South Nashville originals, East Nashville counters, a West End walk-up window, suburb standouts, and one permanently parked truck. Extra chain doors stay on the parent page.",
    )
    payload = {
        "site": {
            "name": "Nashville Hot Chicken Guide",
            "tagline": "Find your heat. Eighteen verified birds across Greater Nashville.",
            "about": about,
        },
        "venues": venues_out,
    }
    (ROOT / "data" / "venues.json").write_text(
        json.dumps(payload, indent=2) + "\n", encoding="utf-8"
    )
    shutil.copyfile(PAGES_SRC, ROOT / "data" / "pages.json")
    (ROOT / "data" / "locked-slugs.json").write_text(
        json.dumps({"slugs": locked_slugs, "count": len(locked_slugs)}, indent=2)
        + "\n",
        encoding="utf-8",
    )
    print(f"built {len(venues_out)} venue pages")
    print("slugs:", ", ".join(locked_slugs))


if __name__ == "__main__":
    main()
