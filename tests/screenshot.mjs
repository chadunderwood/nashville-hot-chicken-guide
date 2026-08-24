import { chromium } from "/Users/chad/.hermes/hermes-agent/node_modules/playwright/index.mjs";
import { mkdirSync } from "node:fs";

const out = new URL("../qa/", import.meta.url);
mkdirSync(new URL(out), { recursive: true });

const views = [
  { name: "320", width: 320, height: 780 },
  { name: "768", width: 768, height: 1024 },
  { name: "1440", width: 1440, height: 900 },
];

const pages = [
  { name: "home", path: "/" },
  { name: "venues", path: "/venues.html?spice=5&price=2" },
  { name: "venue", path: "/venue.html?slug=princes-hot-chicken-south" },
  { name: "about", path: "/about.html" },
];

const browser = await chromium.launch();
const results = [];

for (const view of views) {
  const context = await browser.newContext({
    viewport: { width: view.width, height: view.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });

  for (const p of pages) {
    await page.goto(`http://127.0.0.1:8765${p.path}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(200);
    const file = new URL(`../qa/${p.name}-${view.name}.png`, import.meta.url);
    await page.screenshot({ path: file, fullPage: true });
    const layout = await page.evaluate(() => {
      const burger = document.querySelector(".burger");
      const nav = document.querySelector(".nav");
      const toggle = document.querySelector("[data-filter-toggle]");
      const well = document.querySelector("[data-filters]");
      const grid = document.querySelector("[data-grid], [data-featured]");
      const hero = document.querySelector(".detail-hero");
      const cs = (el) => (el ? getComputedStyle(el) : null);
      return {
        burger: burger ? cs(burger).display : null,
        nav: nav ? cs(nav).display : null,
        toggle: toggle ? cs(toggle).display : null,
        wellDisplay: well ? cs(well).display : null,
        listingCols: document.querySelector(".listing")
          ? cs(document.querySelector(".listing")).gridTemplateColumns
          : null,
        cardCols: grid ? cs(grid).gridTemplateColumns : null,
        detailCols: hero ? cs(hero).gridTemplateColumns : null,
        h1: getComputedStyle(document.querySelector("h1")).fontSize,
        gutter: getComputedStyle(document.documentElement).getPropertyValue("--gutter").trim(),
      };
    });
    results.push({ view: view.name, page: p.name, errors: [...errors], layout });
    errors.length = 0;
  }
  await context.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
