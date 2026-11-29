const { chromium } = require('playwright');
// Recaptures the kit's app pictures (launch/site/assets/screens/*) at 390x844, device scale 2, light and dark, in sample mode.
// Serve a local build at /shots first (EXPO_BASE_URL=/shots npm run build:web; a static server mapping /shots to dist/),
// then from the repo root:  node launch/tools/recapture.js [base-url]   (default http://localhost:8787)
// Afterwards: sh launch/tools/crops.sh, then rebuild the decks, verdict and extras (launch/README.md "Rebuild").
// Animated keepers make a few pixels differ on every run; keep a new picture only if it visibly changed.
const OUT = require('path').join(__dirname, '..', 'site', 'assets', 'screens');
const BASE = (process.argv[2] || 'http://localhost:8787').replace(/\/$/, '');
(async () => {
  const b = await chromium.launch();
  for (const scheme of ['light', 'dark']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: scheme });
    const p = await ctx.newPage();
    const go = async (path) => { await p.goto(BASE + '/shots/' + path); await p.waitForTimeout(3000); };
    await go('today?sample=1'); await p.screenshot({ path: `${OUT}/today-phone-${scheme}.png` });
    await go('rooms?sample=1'); await p.screenshot({ path: `${OUT}/rooms-phone-${scheme}.png` });
    await go('ask?sample=1');
    await p.getByText('When does the pottery sign-up close?').first().click(); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/ask-answer-phone-${scheme}.png` });
    const q = await p.getByText('When does the pottery sign-up close?').first().boundingBox();
    const end = await p.getByText(/Calendar app alerts you|Add to Calendar/).last().boundingBox();
    await p.screenshot({ path: `${OUT}/ask-crop-${scheme}.png`, clip: { x: 0, y: Math.max(0, q.y - 16), width: 390, height: end.y + end.height + 5 - Math.max(0, q.y - 16) } });
    console.log(scheme, 'ask text:', (await p.evaluate(() => document.body.innerText)).slice(0, 300).replace(/\n/g, ' | '));
    await p.getByRole('button', { name: /^Add to Calendar/ }).first().click(); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/remind-phone-${scheme}.png` });
    console.log(scheme, 'remind:', (await p.evaluate(() => document.body.innerText)).slice(0, 300).replace(/\n/g, ' | '));
    await go('today?sample=1');
    await p.getByText('See reply').first().click(); await p.waitForTimeout(2500);
    await p.screenshot({ path: `${OUT}/act-phone-${scheme}.png` });
    if (scheme === 'light') {
      await p.getByText('Review text to Mom').last().click(); await p.waitForTimeout(2000);
      console.log('confirm:', (await p.evaluate(() => document.body.innerText)).slice(0, 400).replace(/\n/g, ' | '));
      const send = p.getByRole('button', { name: /^(Show the sample reply|Reply to Mom)$/ }).last();
      await send.click(); await p.waitForTimeout(4000);
      await p.screenshot({ path: `${OUT}/pizza-order-sample.png` });
      console.log('order:', (await p.evaluate(() => document.body.innerText)).slice(0, 500).replace(/\n/g, ' | '));
    }
    await ctx.close();
  }
  await b.close();
})();
