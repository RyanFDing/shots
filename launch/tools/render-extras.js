// Renders the link-preview image (launch/site/assets/og.png) and a PDF of the 12-slide deck (launch/site/deck/shots-deck.pdf).
// Run from the repo root after build-deck.py: node launch/tools/render-extras.js   (uses the Playwright Chromium on the machine)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + path.resolve('launch/tools/og.html')); await p.waitForTimeout(500);
  await p.screenshot({ path: 'launch/site/assets/og.png' });
  const d = await b.newPage({ viewport: { width: 1920, height: 1080 }, colorScheme: 'light' });
  await d.goto('file://' + path.resolve('launch/site/deck/index.html') + '#1'); await d.waitForTimeout(800);
  await d.pdf({ path: 'launch/site/deck/shots-deck.pdf', width: '1920px', height: '1080px', printBackground: true, pageRanges: '' });
  await b.close();
})();
