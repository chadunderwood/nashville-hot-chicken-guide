import { readFileSync, writeFileSync, readdirSync, unlinkSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const cssPath = join(root, "css/fonts.css");
const fontDir = join(root, "fonts");
const css = readFileSync(cssPath, "utf8");

const blocks = css.split("/* ").slice(1).map((chunk) => "/* " + chunk);
const keep = blocks.filter((b) => b.startsWith("/* latin */") && !b.includes("font-style: italic"));
if (!keep.length) throw new Error("no latin blocks");

const used = new Set();
for (const b of keep) {
  const m = b.match(/url\(\.\.\/fonts\/([^)]+)\)/);
  if (m) used.add(m[1]);
}

writeFileSync(cssPath, keep.join("").trim() + "\n");
for (const name of readdirSync(fontDir)) {
  if (!used.has(name)) unlinkSync(join(fontDir, name));
}
console.log("kept blocks", keep.length);
console.log("kept files", [...used].join("\n"));
