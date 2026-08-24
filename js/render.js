import { SPICE, priceLabel } from "./filters.js";

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

export function initials(name) {
  return name
    .split(/\s+/)
    .filter((w) => !/^(and|&|the|of|a)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function pips(level) {
  const label = SPICE[level] || "";
  return `<span class="pips" aria-label="Spice ${level} of 5, ${label}">${
    [1, 2, 3, 4, 5]
      .map((i) => `<span class="pip${i <= level ? " on" : ""}"></span>`)
      .join("")
  }</span>`;
}

/** Locked meta order: spice · price · rating */
export function metaRow(v) {
  return `<div class="row-meta">
      ${pips(v.spiceLevel)}
      <span class="meta">${escapeHtml(SPICE[v.spiceLevel])}</span>
      <span class="meta">${priceLabel(v.avgEntreePrice)}</span>
      <span class="meta">${Number(v.rating).toFixed(1)} <span class="rating-den">/ 5</span></span>
    </div>`;
}

export function photoWell(v) {
  return `<div class="photo-well" data-spice="${v.spiceLevel}" aria-hidden="true">${escapeHtml(initials(v.name))}</div>`;
}

export function venueHref(slug) {
  return `venues/${encodeURIComponent(slug)}/`;
}

export function venueCard(v) {
  return `<a class="card" href="${venueHref(v.slug)}">
      ${photoWell(v)}
      <div class="card-body">
        <h3>${escapeHtml(v.name)}</h3>
        ${metaRow(v)}
        <p class="meta">${escapeHtml(v.address)}</p>
      </div>
    </a>`;
}

export function initChrome() {
  const b = document.querySelector("[data-burger]");
  const m = document.querySelector("[data-mobile-nav]");
  if (b && m) {
    b.addEventListener("click", () => {
      const open = m.classList.toggle("open");
      b.setAttribute("aria-expanded", String(open));
      b.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
  }
  const page = document.body.dataset.page;
  document.querySelectorAll("[data-nav]").forEach((a) => {
    if (a.dataset.nav === page) a.setAttribute("aria-current", "page");
  });
}
