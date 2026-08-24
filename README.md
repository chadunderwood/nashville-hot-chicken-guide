# Nashville Hot Chicken Guide

Static site. Live: https://chadunderwood.github.io/nashville-hot-chicken-guide/

## Pages

- `/` home
- `/venues.html` listing (`?spice=1,4&price=2`)
- `/venues/{slug}/` dedicated sourced page (one per locked research location)
- `/venue.html?slug=` redirects known slugs to `/venues/{slug}/`
- `/about.html`

Serve over HTTP. From this directory:

```
python3 -m http.server --bind 127.0.0.1 8876
```

Rebuild location pages from the locked research list:

```
python3 scripts/build_location_pages.py
```

## Tests

```
node tests/filters.test.mjs
node tests/links.mjs
node tests/e2e.mjs
```

## Locked rules

- 18 dedicated pages, one per t_8bfd2120 slug. No Hurt's, Scoreboard, Red Bird, or extra chain doors.
- Filters: AND across spice/price, OR within a group.
- Price from `avgEntreePrice`: `<13` `$`, `13–17.99` `$$`, `>=18` `$$$`.
- Meta order: spice · price · rating.
- No third-party font CDN. Latin Fraunces + Source Sans 3 ship from `/fonts/`.
