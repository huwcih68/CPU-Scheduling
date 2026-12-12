const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.BROWSER_PATH});
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:5173/');
  await page.getByRole('heading', {name:'Mô phỏng CPU',exact:true}).waitFor();
  assert.equal(await page.locator('.hero').count(),0);
  await page.getByRole('button', {name:'Run Simulation'}).click();
  await page.getByRole('button', {name:'Đến cuối'}).click();
  for (const theme of ['light','dark']) {
    await page.getByRole('button', {name:`Giao diện ${theme}`,exact:true}).click();
    for (const width of [375,768,1024,1440,1920]) {
      await page.setViewportSize({width,height:900});
      assert(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth),`${theme} at ${width}px overflows`);
      assert.equal(await page.locator('.stat').count(),6);
      assert.equal(await page.locator('.results-table tbody tr').count(),4);
      const sizes = await page.locator('.stat strong').first().evaluate(el => ({size:parseFloat(globalThis.getComputedStyle(el).fontSize),font:globalThis.getComputedStyle(el).fontFamily}));
      assert(sizes.size >= 26);
      assert.match(sizes.font,/JetBrains Mono/);
    }
  }
  await page.setViewportSize({width:812,height:375});
  assert(await page.evaluate(() => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth));
  await page.getByRole('button', {name:'Tổng quan',exact:true}).click();
  await page.locator('.algorithm-open').first().waitFor();
  assert.equal(await page.locator('.algorithm-item').count(),8);
  await page.locator('.algorithm-help .disclosure-trigger').first().click();
  assert.equal(await page.locator('.algorithm-help .disclosure-trigger').first().getAttribute('aria-expanded'),'true');
  await page.locator('.algorithm-open').first().click();
  await page.getByRole('button', {name:'Run Simulation'}).click();
  await page.getByRole('button', {name:'Đến cuối'}).click();
  await page.setViewportSize({width:1440,height:1000});
  await page.evaluate(() => globalThis.scrollTo(0,0));
  await page.locator('.toast').waitFor({state:'hidden'});
  if (process.env.UI_SCREENSHOT_DIR) {
    const fs = require('node:fs');
    fs.mkdirSync(process.env.UI_SCREENSHOT_DIR,{recursive:true});
    for (const theme of ['light','dark']) {
      await page.getByRole('button', {name:`Giao diện ${theme}`,exact:true}).click();
      await page.evaluate(() => globalThis.scrollTo(0,0));
      await page.screenshot({path:`${process.env.UI_SCREENSHOT_DIR}/dashboard-${theme}.png`,fullPage:true});
    }
    await page.setViewportSize({width:375,height:812});
    await page.screenshot({path:`${process.env.UI_SCREENSHOT_DIR}/dashboard-mobile.png`,fullPage:true});
  }
  await page.getByRole('button', {name:'Giao diện system',exact:true}).click();
  for (const colorScheme of ['light','dark']) {
    await page.emulateMedia({colorScheme});
    const surface = await page.evaluate(() => globalThis.getComputedStyle(globalThis.document.documentElement).getPropertyValue('--surface').trim());
    assert.equal(surface,colorScheme === 'light' ? '#fcfaf4' : '#1b2730');
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.emulateMedia({media:'print'});
  assert.equal(await page.locator('.topbar').evaluate(el => globalThis.getComputedStyle(el).display),'none');
  assert(await page.locator('.gantt-scroll svg').evaluate(el => el.getBoundingClientRect().width <= el.parentElement.getBoundingClientRect().width));
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('UI layout passed: both themes, 375–1920px, landscape, reduced motion, metric typography and algorithm disclosures.');
})().catch(error => {console.error(error);process.exit(1)});
