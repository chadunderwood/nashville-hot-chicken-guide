import { derivePriceTier, priceLabel, parseFilters, filtersToQuery, applyFilters } from "../js/filters.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/venues.json"), "utf8"));

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(derivePriceTier(12.99) === 1, "$ <13");
assert(derivePriceTier(13) === 2, "$$ at 13");
assert(derivePriceTier(17.99) === 2, "$$ at 17.99");
assert(derivePriceTier(18) === 3, "$$$ at 18");
assert(priceLabel(11) === "$", "label $");
assert(priceLabel(16) === "$$", "label $$");
assert(priceLabel(18) === "$$$", "label $$$");

const parsed = parseFilters("?spice=1,4&price=2");
assert(parsed.spice.join(",") === "1,4", "parse spice");
assert(parsed.price.join(",") === "2", "parse price");
assert(filtersToQuery({ spice: [4, 1], price: [2] }) === "?spice=1,4&price=2", "write query sorted");

assert(data.venues.length === 18, "18 venues");
const featured = data.venues.filter((v) => v.featured);
assert(featured.length === 3, "3 featured");
assert(
  featured.map((v) => v.slug).sort().join(",") ===
    "boltons,princes-south,reds-615-kitchen",
  "featured slugs from locked research list"
);

const all = applyFilters(data.venues, { spice: [], price: [] });
assert(all.length === 18, "no filters = all");
assert(all[0].rating >= all[1].rating, "rating desc");

const fire = applyFilters(data.venues, parseFilters("?spice=5"));
assert(fire.length === 3, `spice=5 expected 3 got ${fire.length}`);
assert(fire.every((v) => v.spiceLevel === 5), "spice=5 only fire");

const fireMid = applyFilters(data.venues, parseFilters("?spice=5&price=2"));
assert(fireMid.length === 3, "spice=5&price=2 all three fire venues are $$");

const empty = applyFilters(data.venues, parseFilters("?spice=1&price=3"));
assert(empty.length === 0, "spice=1&price=3 empty");

const cheapXhot = applyFilters(data.venues, parseFilters("?spice=4&price=1"));
assert(cheapXhot.length === 1 && cheapXhot[0].slug === "macks-smyrna", "Mack's is $ XHot");

const fixtureNames = ["Red Bird", "Slow Burn Chicken Shack", "Scoreboard Bar & Grill"];
for (const name of fixtureNames) {
  assert(!data.venues.some((v) => v.name === name), `fixture name leaked: ${name}`);
}
const locked = JSON.parse(readFileSync(join(root, "data/locked-slugs.json"), "utf8"));
assert(locked.slugs.length === 18, "locked 18");
assert(
  data.venues.map((v) => v.slug).join(",") === locked.slugs.join(","),
  "venues.json order matches locked slugs"
);

console.log("filters.test.mjs ok");
