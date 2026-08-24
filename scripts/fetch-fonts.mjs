import { mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const fontDir = join(root, "fonts");
mkdirSync(fontDir, { recursive: true });

const cssUrl =
  "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Source+Sans+3:ital,wght@0,400;0,600;0,700;1,400&display=swap";

const cssRes = await fetch(cssUrl, {
  headers: {
    "User-Agent":
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  },
});
if (!cssRes.ok) throw new Error("font css " + cssRes.status);
const remoteCss = await cssRes.text();

const urls = [...new Set([...remoteCss.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]))];
console.log("font files", urls.length);

const nameFor = (url) => {
  const u = new URL(url);
  return u.pathname.split("/").pop();
};

let localCss = remoteCss;
for (const url of urls) {
  const name = nameFor(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + " " + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(join(fontDir, name), buf);
  console.log(name, buf.length);
  localCss = localCss.split(url).join("../fonts/" + name);
}

writeFileSync(join(root, "css/fonts.css"), localCss);
console.log("wrote css/fonts.css");
