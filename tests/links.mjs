import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.BASE_URL || "http://127.0.0.1:8876";
const data = JSON.parse(readFileSync(join(root, "data/venues.json"), "utf8"));

const paths = [
  "/",
  "/index.html",
  "/venues.html",
  "/venues.html?spice=5",
  "/venues.html?spice=5&price=2",
  "/venues.html?spice=1&price=3",
  "/about.html",
  "/css/tokens.css",
  "/css/app.css",
  "/js/app.js",
  "/js/filters.js",
  "/js/render.js",
  "/data/venues.json",
  "/schema/venues.schema.json",
  "/venues/",
];
for (const v of data.venues) paths.push("/venues/" + encodeURIComponent(v.slug) + "/");
paths.push("/venue.html?slug=does-not-exist");

let fail = 0;
for (const path of paths) {
  const res = await fetch(BASE + path);
  const mark = res.ok ? "ok" : "FAIL";
  if (!res.ok) fail += 1;
  console.log(mark, res.status, path);
}

const htmlFiles = ["index.html", "venues.html", "venue.html", "about.html"];
const hrefs = new Set();
for (const f of htmlFiles) {
  const html = readFileSync(join(root, f), "utf8");
  for (const m of html.matchAll(/href="([^"]+)"/g)) hrefs.add(m[1]);
  for (const m of html.matchAll(/src="([^"]+)"/g)) hrefs.add(m[1]);
}

console.log("--- static hrefs ---");
for (const href of [...hrefs].sort()) {
  if (href.startsWith("#") || href.startsWith("data:") || href.startsWith("https://")) {
    console.log("skip", href.slice(0, 80));
    continue;
  }
  const res = await fetch(new URL(href, BASE + "/").href);
  const mark = res.ok ? "ok" : "FAIL";
  if (!res.ok) fail += 1;
  console.log(mark, res.status, href);
}

if (fail) {
  console.log(`links FAILED ${fail}`);
  process.exit(1);
}
console.log("links ok");
