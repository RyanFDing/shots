// Renders the app's generated keeper art (src/design/keepers-v2/keeperArt.ts) into standalone SVG files for launch/site.
// Run from the repo root: node launch/tools/keepers-svg.mjs
import fs from "node:fs";
const src = fs.readFileSync("src/design/keepers-v2/keeperArt.ts", "utf8");
const line = src.split("\n").find((l) => l.startsWith("export const KEEPER_ART"));
const art = JSON.parse(line.slice(line.indexOf("= ") + 2).replace(/;\s*$/, ""));
const CAMEL = new Set(["patternUnits", "patternTransform", "clipPathUnits", "viewBox", "gradientUnits", "patternContentUnits"]);
const kebab = (k) => CAMEL.has(k) ? k : k.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
const tagName = { clipPath: "clipPath" };
function el(e, prefix) {
  const attrs = Object.entries(e.p)
    .map(([k, v]) => `${k === "clipPath" ? "clip-path" : k.startsWith("xlink") ? k : kebab(k)}="${String(v).split("§").join(prefix)}"`)
    .join(" ");
  const t = tagName[e.t] ?? e.t;
  return e.c?.length ? `<${t} ${attrs}>${e.c.map((c) => el(c, prefix)).join("")}</${t}>` : `<${t} ${attrs}/>`;
}
function svg(layers, face, prefix, label) {
  const f = layers.face[face] ?? layers.face.rest;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${layers.vb}" role="img" aria-label="${label}"><defs>${layers.defs.map((d) => el(d, prefix)).join("")}</defs><g>${layers.back.map((d) => el(d, prefix)).join("")}</g><g>${f.map((d) => el(d, prefix)).join("")}</g><g>${layers.front.map((d) => el(d, prefix)).join("")}</g></svg>\n`;
}
const out = "launch/site/assets/keepers";
fs.mkdirSync(out, { recursive: true });
for (const [id, k] of Object.entries(art)) {
  for (const pose of ["rest", "holding", "sleeping"]) {
    for (const face of ["rest", "smile"]) {
      fs.writeFileSync(`${out}/${id}-${pose}${face === "smile" ? "-smile" : ""}.svg`, svg(k.poses[pose], face, `${id}${pose}${face}`, `${k.name}, keeper of ${k.room}`));
    }
  }
  fs.writeFileSync(`${out}/${id}-avatar.svg`, svg(k.avatar, "rest", `${id}av`, k.name));
}
console.log(fs.readdirSync(out).join(" "));
