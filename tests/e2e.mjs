import { chromium } from "/Users/chad/.hermes/hermes-agent/node_modules/playwright/index.mjs";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(join(root, "data/venues.json"), "utf8"));
const BASE = process.env.BASE_URL || "http://127.0.0.1:8876";
const qa = join(root, "qa");
mkdirSync(qa, { recursive: true });

const failures = [];
const results = [];
function ok(name, cond, extra) {
  results.push({ name, pass: !!cond, extra: extra || null });
  if (!cond) failures.push(`${name}${extra ? " — " + extra : ""}`);
}

const htmlPages = ["/", "/index.html", "/venues.html", "/venue.html", "/about.html"];
const assets = [
  "/css/tokens.css",
  "/css/app.css",
  "/js/app.js",
  "/js/filters.js",
  "/js/render.js",
  "/data/venues.json",
];

for (const path of [...htmlPages, ...assets]) {
  const res = await fetch(BASE + path);
  ok(`GET ${path} ${res.status}`, res.ok, String(res.status));
}

const json = await (await fetch(BASE + "/data/venues.json")).json();
ok("json 18 venues", json.venues.length === 18, String(json.venues.length));

const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
});
const errors = [];

async function newPage(viewport) {
  const context = await browser.newContext({
    viewport: viewport || { width: 1280, height: 800 },
  });
  const page = await context.newPage();
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  return { context, page };
}

function clearErrors() {
  errors.length = 0;
}

// Home
{
  const { context, page } = await newPage({ width: 1440, height: 900 });
  await page.goto(BASE + "/", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-featured] .card");
  const featured = await page.$$eval("[data-featured] .card", (els) =>
    els.map((el) => ({ href: el.getAttribute("href"), name: el.querySelector("h3")?.textContent }))
  );
  ok("home featured 3", featured.length === 3, String(featured.length));
  const names = featured.map((f) => f.name).sort();
  ok(
    "home featured names",
    names.join("|") === "Bolton's Famous Hot Chicken & Fish|Prince's Hot Chicken South|Red's 615 Kitchen",
    names.join("|")
  );
  ok("home h1", (await page.textContent("h1")).includes("Hot chicken"));
  const links = await page.$$eval("a[href]", (els) => els.map((a) => a.getAttribute("href")));
  for (const href of ["venues.html", "about.html", "venues.html?spice=5"]) {
    ok(`home has ${href}`, links.some((h) => h === href || h.startsWith(href)));
  }
  await page.screenshot({ path: join(qa, "e2e-home-1440.png"), fullPage: true });
  const browseHidden = await page.evaluate(() => getComputedStyle(document.querySelector(".header-browse")).display);
  ok("home 1440 single Browse", browseHidden === "none", browseHidden);
  ok("home console clean", errors.length === 0, errors.join("; "));
  await context.close();
  clearErrors();
}

// Listing + filters
{
  const { context, page } = await newPage({ width: 1440, height: 900 });
  await page.goto(BASE + "/venues.html", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-grid] .card");
  let count = await page.textContent("[data-count]");
  ok("listing 18 of 18", count.includes("Showing 18 of 18"), count);

  const cards = await page.$$eval("[data-grid] .card", (els) => els.length);
  ok("listing 18 cards", cards === 18, String(cards));

  await page.goto(BASE + "/venues.html?spice=5", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-grid] .card");
  count = await page.textContent("[data-count]");
  ok("spice=5 is 3 of 18", count.includes("Showing 3 of 18"), count);
  const firePressed = await page.getAttribute('[data-spice="5"]', "aria-pressed");
  ok("fire chip pressed", firePressed === "true", firePressed);

  await page.click('[data-price="2"]');
  await page.waitForFunction(() => location.search.includes("price=2"));
  const q = await page.evaluate(() => location.search);
  ok("query spice=5&price=2", q === "?spice=5&price=2", q);
  count = await page.textContent("[data-count]");
  ok("spice=5&price=2 is 3", count.includes("Showing 3 of 18"), count);

  await page.goto(BASE + "/venues.html?spice=1&price=3", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-empty].show");
  count = await page.textContent("[data-count]");
  ok("empty state 0 of 18", count.includes("Showing 0 of 18"), count);
  const emptyVisible = await page.isVisible("[data-empty]");
  ok("empty copy visible", emptyVisible);

  await page.click("[data-empty] [data-clear]");
  await page.waitForFunction(() => document.querySelector("[data-grid] .card"));
  count = await page.textContent("[data-count]");
  ok("clear restores 18", count.includes("Showing 18 of 18"), count);
  const clearedQ = await page.evaluate(() => location.search);
  ok("clear drops query", clearedQ === "", clearedQ);

  await page.click('[data-spice="4"]');
  await page.click('[data-price="1"]');
  await page.waitForFunction(() => location.search.includes("spice=4"));
  count = await page.textContent("[data-count]");
  ok("spice=4&price=1 is 1", count.includes("Showing 1 of 18"), count);
  const only = await page.textContent("[data-grid] h3");
  ok("Mack's is $ XHot", only.includes("Mack"), only);

  // multi spice OR
  await page.goto(BASE + "/venues.html?spice=1,5", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-grid] .card");
  const orCount = await page.$$eval("[data-grid] .card", (els) => els.length);
  const expectedOr = data.venues.filter((v) => v.spiceLevel === 1 || v.spiceLevel === 5).length;
  ok("spice=1,5 OR within group", orCount === expectedOr, `${orCount} vs ${expectedOr}`);

  // open a venue, then back
  await page.goto(BASE + "/venues.html?spice=5", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-grid] .card");
  await page.click('[href*="boltons"]');
  await page.waitForSelector(".detail-hero h1");
  const title = await page.textContent(".detail-hero h1");
  ok("detail Bolton's", title.includes("Bolton"), title);
  const maps = await page.getAttribute(".detail-hero a[href*='maps.google.com']", "href");
  ok("maps link present", maps && maps.includes("624") && maps.includes("Main"), maps);
  const backHref = await page.getAttribute("main a[data-back], main a[href*='venues.html']", "href");
  ok("back href keeps spice=5", backHref && backHref.includes("venues.html") && backHref.includes("spice=5"), backHref);
  await page.click("main a[data-back], main a[href*='venues.html']");
  await page.waitForSelector("[data-grid] .card");
  const backQ = await page.evaluate(() => location.search);
  ok("back keeps spice=5", backQ === "?spice=5", backQ);

  await page.screenshot({ path: join(qa, "e2e-venues-1440.png"), fullPage: true });
  ok("listing console clean", errors.length === 0, errors.join("; "));
  await context.close();
  clearErrors();
}

// Every venue slug
{
  const { context, page } = await newPage();
  for (const v of data.venues) {
    await page.goto(BASE + "/venues/" + encodeURIComponent(v.slug) + "/", {
      waitUntil: "networkidle",
    });
    await page.waitForSelector(".detail-hero h1, .page-status, .dek");
    const h1 = (await page.textContent("h1")) || "";
    ok(`venue ${v.slug}`, h1.includes(v.name.split(" ")[0]) && !h1.includes("Not found"), h1);
  }
  await page.goto(BASE + "/venue.html?slug=does-not-exist", { waitUntil: "networkidle" });
  const nf = await page.textContent("h1");
  ok("not-found slug", nf.includes("Not found"), nf);
  ok("detail loop console clean", errors.length === 0, errors.join("; "));
  await context.close();
  clearErrors();
}

// About
{
  const { context, page } = await newPage();
  await page.goto(BASE + "/about.html", { waitUntil: "networkidle" });
  const about = await page.textContent("[data-about]");
  ok("about copy loaded", about && about.includes("Prince"), about?.slice(0, 80));
  const cov = await page.textContent("[data-coverage]");
  ok("coverage 18 + Aug 2026", cov.includes("18 venues") && cov.includes("August 2026"), cov);
  ok("about console clean", errors.length === 0, errors.join("; "));
  await context.close();
  clearErrors();
}

// Responsive
const viewChecks = [
  {
    name: "320",
    width: 320,
    height: 780,
    expect: { burger: "grid", nav: "none", toggle: "inline-flex" },
  },
  {
    name: "768",
    width: 768,
    height: 1024,
    expect: { burger: "none", nav: "flex", toggle: "none" },
  },
  {
    name: "1440",
    width: 1440,
    height: 900,
    expect: { burger: "none", nav: "flex", toggle: "none" },
  },
];

for (const view of viewChecks) {
  const { context, page } = await newPage({ width: view.width, height: view.height });
  await page.goto(BASE + "/venues.html", { waitUntil: "networkidle" });
  await page.waitForSelector("[data-grid] .card");
  const layout = await page.evaluate(() => {
    const cs = (el) => (el ? getComputedStyle(el) : null);
    const grid = document.querySelector("[data-grid]");
    return {
      burger: cs(document.querySelector(".burger"))?.display,
      nav: cs(document.querySelector(".nav"))?.display,
      toggle: cs(document.querySelector("[data-filter-toggle]"))?.display,
      headerBrowse: cs(document.querySelector(".header-browse"))?.display,
      well: cs(document.querySelector("[data-filters]"))?.display,
      listingCols: cs(document.querySelector(".listing"))?.gridTemplateColumns,
      cardCols: grid ? cs(grid).gridTemplateColumns.split(" ").length : 0,
    };
  });
  ok(`${view.name} burger=${view.expect.burger}`, layout.burger === view.expect.burger, layout.burger);
  ok(`${view.name} nav=${view.expect.nav}`, layout.nav === view.expect.nav, layout.nav);
  ok(`${view.name} toggle=${view.expect.toggle}`, layout.toggle === view.expect.toggle, layout.toggle);
  if (view.name === "320") {
    ok("320 chips wrap (1 col cards)", layout.cardCols === 1, String(layout.cardCols));
    await page.screenshot({ path: join(qa, `e2e-venues-${view.name}.png`), fullPage: true });
    await page.click("[data-burger]");
    const open = await page.getAttribute("[data-burger]", "aria-expanded");
    ok("320 hamburger opens", open === "true", open);
  } else {
    if (layout.headerBrowse) {
      ok(`${view.name} header-browse hidden`, layout.headerBrowse === "none", layout.headerBrowse);
    }
    await page.screenshot({ path: join(qa, `e2e-venues-${view.name}.png`), fullPage: true });
  }
  if (view.name === "768") ok("768 2-col cards", layout.cardCols === 2, String(layout.cardCols));
  if (view.name === "1440") {
    ok("1440 3-col cards", layout.cardCols === 3, String(layout.cardCols));
    ok("1440 240px rail", layout.listingCols.startsWith("240px"), layout.listingCols);
  }
  await context.close();
  clearErrors();
}

// 3G-ish load
{
  const context = await browser.newContext();
  const page = await context.newPage();
  const client = await context.newCDPSession(page);
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    downloadThroughput: Math.floor((1.6 * 1024 * 1024) / 8),
    uploadThroughput: Math.floor((750 * 1024) / 8),
    latency: 150,
  });
  const timings = {};
  for (const path of ["/", "/venues.html", "/venues/princes-south/", "/about.html"]) {
    const start = Date.now();
    await page.goto(BASE + path, { waitUntil: "load" });
    const loadMs = Date.now() - start;
    const paint = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const fcp = performance.getEntriesByName("first-contentful-paint")[0];
      return {
        load: nav ? nav.loadEventEnd : null,
        fcp: fcp ? fcp.startTime : null,
        transfer: nav ? nav.transferSize : null,
      };
    });
    timings[path] = { wallMs: loadMs, ...paint };
    ok(`${path} 3G load < 2000ms`, loadMs < 2000, String(loadMs));
  }
  writeFileSync(join(qa, "e2e-3g.json"), JSON.stringify(timings, null, 2));
  await context.close();
}

await browser.close();

const report = { pass: results.filter((r) => r.pass).length, fail: failures.length, failures, results };
writeFileSync(join(qa, "e2e-report.json"), JSON.stringify(report, null, 2));
console.log(`E2E ${report.pass} passed, ${report.fail} failed`);
if (failures.length) {
  for (const f of failures) console.log("FAIL", f);
  process.exit(1);
}
