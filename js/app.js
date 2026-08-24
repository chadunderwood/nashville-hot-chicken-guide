import { parseFilters, filtersToQuery, applyFilters, toggleValue } from "./filters.js";
import { escapeHtml, metaRow, photoWell, venueCard, initChrome } from "./render.js";

const LIST_QUERY_KEY = "nhc:listQuery";

async function loadData() {
  const res = await fetch("data/venues.json");
  if (!res.ok) throw new Error(`Could not load venues (${res.status})`);
  return res.json();
}

function rememberListQuery() {
  if (document.body.dataset.page === "venues") {
    sessionStorage.setItem(LIST_QUERY_KEY, location.search || "");
  }
  if (document.body.dataset.page === "home" || document.body.dataset.page === "about") {
    sessionStorage.removeItem(LIST_QUERY_KEY);
  }
}

function initHome(venues) {
  const strip = document.querySelector("[data-featured]");
  if (!strip) return;
  const featured = venues.filter((v) => v.featured).slice(0, 3);
  strip.innerHTML = featured.map(venueCard).join("");
}

function initListing(venues) {
  const well = document.querySelector("[data-filters]");
  const grid = document.querySelector("[data-grid]");
  const count = document.querySelector("[data-count]");
  const empty = document.querySelector("[data-empty]");
  const toggle = document.querySelector("[data-filter-toggle]");
  if (!grid) return;

  if (toggle && well) {
    toggle.addEventListener("click", () => {
      const open = well.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  function paint() {
    const f = parseFilters(location.search);
    document.querySelectorAll("[data-spice]").forEach((el) => {
      el.setAttribute("aria-pressed", String(f.spice.includes(Number(el.dataset.spice))));
    });
    document.querySelectorAll("[data-price]").forEach((el) => {
      el.setAttribute("aria-pressed", String(f.price.includes(Number(el.dataset.price))));
    });
    const rows = applyFilters(venues, f);
    grid.innerHTML = rows.map(venueCard).join("");
    if (count) count.textContent = `Showing ${rows.length} of ${venues.length}`;
    if (empty) empty.classList.toggle("show", rows.length === 0);
    const hasFilter = f.spice.length + f.price.length > 0;
    document.querySelectorAll("[data-clear]").forEach((el) => {
      if (el.matches(".btn-ghost")) el.hidden = !hasFilter;
    });
    if (toggle && well && hasFilter && window.matchMedia("(max-width: 767px)").matches) {
      well.classList.add("open");
      toggle.setAttribute("aria-expanded", "true");
    }
    rememberListQuery();
  }

  well?.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-spice],[data-price]");
    if (!chip) return;
    const f = parseFilters(location.search);
    if (chip.dataset.spice) {
      f.spice = toggleValue(f.spice, Number(chip.dataset.spice));
    }
    if (chip.dataset.price) {
      f.price = toggleValue(f.price, Number(chip.dataset.price));
    }
    history.replaceState(null, "", filtersToQuery(f) || location.pathname);
    paint();
  });

  document.querySelectorAll("[data-clear]").forEach((el) => {
    el.addEventListener("click", () => {
      history.replaceState(null, "", location.pathname);
      paint();
    });
  });

  paint();
}

function initDetail(venues) {
  const root = document.querySelector("[data-detail]");
  if (!root) return;
  const slug = new URLSearchParams(location.search).get("slug");
  const v = venues.find((row) => row.slug === slug);
  const backQ = sessionStorage.getItem(LIST_QUERY_KEY) || "";

  if (!v) {
    document.title = "Not found — Nashville Hot Chicken Guide";
    root.innerHTML = `
      <p><a href="venues.html${escapeHtml(backQ)}">← All venues</a></p>
      <h1>Not found</h1>
      <p class="dek">That venue is not in this guide.</p>
      <p><a class="btn btn-primary" href="venues.html">Back to list</a></p>
    `;
    return;
  }

  document.title = `${v.name} — Nashville Hot Chicken Guide`;
  const items = (v.signatureItems || []).map((i) => `<li>${escapeHtml(i)}</li>`).join("");
  const blurb = v.blurb ? `<p class="dek" style="margin-top:16px">${escapeHtml(v.blurb)}</p>` : "";
  root.innerHTML = `
      <p><a href="venues.html${escapeHtml(backQ)}">← All venues</a></p>
      <div class="detail-hero">
        ${photoWell(v)}
        <div>
          <p class="eyebrow">Venue</p>
          <h1>${escapeHtml(v.name)}</h1>
          ${metaRow(v)}
          ${blurb}
          <p class="meta" style="margin-top:16px"><a href="https://maps.google.com/?q=${encodeURIComponent(v.address)}">${escapeHtml(v.address)}</a></p>
          <p class="meta">${escapeHtml(v.hours)}</p>
        </div>
      </div>
      <section>
        <p class="eyebrow">Signature items</p>
        <h2>What to order</h2>
        <ul class="sig">${items}</ul>
      </section>
    `;
}

function initAbout(data) {
  const about = document.querySelector("[data-about]");
  const coverage = document.querySelector("[data-coverage]");
  if (about) about.textContent = data.site.about;
  if (coverage) {
    coverage.textContent = `Coverage is ${data.venues.length} venues. Hours and prices checked August 2026.`;
  }
}

function showLoadError(err) {
  const main = document.querySelector("main") || document.body;
  main.innerHTML = `<div class="wrap page-status"><h1>Couldn’t load the guide</h1><p class="dek">Serve these files over http so venues.json can load. ${escapeHtml(err.message)}</p></div>`;
}

document.addEventListener("DOMContentLoaded", async () => {
  initChrome();
  try {
    const data = await loadData();
    initHome(data.venues);
    initListing(data.venues);
    initDetail(data.venues);
    initAbout(data);
    rememberListQuery();
  } catch (err) {
    showLoadError(err);
  }
});
