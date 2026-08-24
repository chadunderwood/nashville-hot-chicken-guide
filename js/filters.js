export const SPICE = { 1: "Mild", 2: "Medium", 3: "Hot", 4: "XHot", 5: "Fire" };

/** Price tier from avgEntreePrice. <13 → 1 ($), 13–17.99 → 2 ($$), >=18 → 3 ($$$). */
export function derivePriceTier(avgEntreePrice) {
  const n = Number(avgEntreePrice);
  if (n < 13) return 1;
  if (n < 18) return 2;
  return 3;
}

export function priceLabel(avgEntreePrice) {
  return "$".repeat(derivePriceTier(avgEntreePrice));
}

export function parseFilters(search) {
  const q = new URLSearchParams(search || "");
  const spice = (q.get("spice") || "")
    .split(",")
    .map(Number)
    .filter((n) => n >= 1 && n <= 5);
  const price = (q.get("price") || "")
    .split(",")
    .map(Number)
    .filter((n) => n >= 1 && n <= 3);
  return { spice, price };
}

export function filtersToQuery(next) {
  const parts = [];
  if (next.spice.length) {
    parts.push(`spice=${[...new Set(next.spice)].sort((a, b) => a - b).join(",")}`);
  }
  if (next.price.length) {
    parts.push(`price=${[...new Set(next.price)].sort((a, b) => a - b).join(",")}`);
  }
  return parts.length ? `?${parts.join("&")}` : "";
}

/** AND across groups, OR within a group. Empty group = all. Sort: rating desc, name asc. */
export function applyFilters(list, f) {
  return list
    .filter((v) => {
      const spiceOk = !f.spice.length || f.spice.includes(v.spiceLevel);
      const priceOk = !f.price.length || f.price.includes(derivePriceTier(v.avgEntreePrice));
      return spiceOk && priceOk;
    })
    .sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
}

export function toggleValue(list, n) {
  return list.includes(n) ? list.filter((x) => x !== n) : list.concat(n);
}
