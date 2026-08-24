# Nashville Hot Chicken Guide

Static four-page site. Live: https://chadunderwood.github.io/nashville-hot-chicken-guide/

## Pages

- `/` home
- `/venues.html` listing (`?spice=1,4&price=2`)
- `/venue.html?slug=` detail
- `/about.html`

Serve over HTTP. From this directory:

```
python3 -m http.server --bind 127.0.0.1 8876
```

## Tests

```
node tests/filters.test.mjs
node tests/links.mjs
node tests/e2e.mjs
```

## Locked rules

- Filters: AND across spice/price, OR within a group.
- Price from `avgEntreePrice`: `<13` `$`, `13–17.99` `$$`, `>=18` `$$$`.
- Meta order: spice · price · rating.
- No third-party font CDN. Latin Fraunces + Source Sans 3 ship from `/fonts/`.
