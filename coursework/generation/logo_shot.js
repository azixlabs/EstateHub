// Снимок логотипа EstateHub с работающего сайта в высоком разрешении (для презентации).
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 5 });
  await p.goto('http://localhost:3000/login');
  await p.waitForTimeout(1500);
  await p.locator('header a[aria-label^="EstateHub"]').first().screenshot({ path: path.join(__dirname, '..', 'diagrams', 'logo_light.png'), omitBackground: true });
  await p.goto('http://localhost:3000/');
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await p.waitForTimeout(1200);
  await p.locator('footer a[aria-label^="EstateHub"]').first().screenshot({ path: path.join(__dirname, '..', 'diagrams', 'logo_dark.png'), omitBackground: true });
  await b.close();
})();
