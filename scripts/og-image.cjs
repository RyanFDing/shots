// Regenerates public/og.png (1200x630): NODE_PATH=$(npm root -g) node scripts/og-image.cjs
const { chromium } = require("playwright");
const fs = require("node:fs");
const path = require("node:path");
(async () => {
  const root = path.resolve(__dirname, "..");
  const html = fs.readFileSync(path.join(__dirname, "og-image.html"), "utf8").replaceAll("__ROOT__", root);
  const tmp = path.join(__dirname, ".og-image.tmp.html");
  fs.writeFileSync(tmp, html);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto("file://" + tmp);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(root, "public/og.png") });
  await browser.close();
  fs.unlinkSync(tmp);
})();
