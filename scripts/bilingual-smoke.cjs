// Run with Node, playwright-core and Chrome. Optional argument: local HTTP base URL.
const assert = require('node:assert/strict');
const { chromium } = require('playwright-core');
const { pathToFileURL } = require('node:url');
const path = require('node:path');

async function run(browser) {
  const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const base = process.argv[2] || pathToFileURL(path.resolve(__dirname, '../index.html'));
  if (!process.argv[2]) await page.context().setOffline(true);
  const language = () => page.locator('html').getAttribute('lang');
  const switchTo = lang => page.click('[data-lang=' + lang + ']');
  async function check(label) {
    await page.waitForTimeout(400);
    assert.equal(await language(), 'en');
    const leftovers = await page.evaluate(() => {
      const strings = [document.title, ...VisualDexI18n.untranslated()];
      for (const el of document.querySelectorAll('[placeholder],[aria-label],[title],[alt]')) {
        if (!el.closest('.vd-lang-switch')) {
          for (const key of ['placeholder','aria-label','title','alt']) strings.push(el.getAttribute(key));
        }
      }
      return [...new Set(strings.filter(t => t && /[一-鿿]/.test(t)))];
    });
    if (leftovers.length) errors.push([label, leftovers.slice(0, 10)]);
    console.log(label, leftovers.length);
  }
  await page.goto(new URL('index.html', base).href);
  assert.equal(await language(), 'zh-Hant');
  await switchTo('en');
  await page.fill('#dex-search', '皮卡丘');
  await page.waitForSelector('.dex-tile');
  assert.match(await page.innerText('.dex-tile'), /Pikachu/);
  await check('Home');
  await page.reload();
  assert.equal(await language(), 'en');
  for (const id of [1,3,5,9]) {
    await page.click('.module-card[href*="ac' + id + '/"]');
    await page.waitForSelector('[data-lang=en]');
    assert.equal(await language(), 'en');
    if (id === 1) {
      await page.fill('#f-search', '皮');
      await check('AC1 partial search');
      await page.fill('#f-search', 'venusaur');
      await page.click('#f-suggest li');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(650);
      await page.locator('#scatter circle').evaluateAll(nodes => nodes.find(n => n.__data__.id === 3).dispatchEvent(new MouseEvent('mouseenter')));
      assert.match(await page.textContent('#tooltip'), /Venusaur/);
    }
    if (id === 3) {
      await page.fill('#search', '暴鯉龍');
      assert.match(await page.innerText('#search-results'), /Gyarados/);
      await page.click('#sample-team');
      await page.locator('#heatmap .cell').first().dispatchEvent('mousemove');
      await check('AC3 tooltip');
      await page.locator('#heatmap .cell').first().click();
    }
    if (id === 5) {
      assert.equal(await page.inputValue('#v1-target'), 'Charmander');
      await page.locator('.cell.clickable').first().dispatchEvent('mousemove');
      await check('AC5 matrix');
      await page.locator('.cell.clickable').nth(1).dispatchEvent('mousemove');
      await check('AC5 intersection');
      await page.click('[data-tab=v2]');
      await page.fill('#v2-mv', 'Ancient Power');
      await page.locator('.v2-cell').first().dispatchEvent('mousemove');
      await check('AC5 source');
      await page.locator('.v2-cell').first().click();
      await check('AC5 details');
      await page.click('[data-tab=v3]');
      await page.locator('.route-row').first().click();
    }
    if (id === 9) {
      assert.equal(await page.locator('#charts svg').count(), 4);
      const remaining = await page.evaluate(() => {
        const s = window.AC9Scenario;
        const labels = [
          ...s.roster.map(p => p.name),
          ...Object.values(AC9_DATA.moves).map(m => m.name),
          ...s.items.flatMap(i => [i.name, s.itemEffect(i.id).description]),
          ...Array.from(s.G.abilities, a => s.abilityInfo(a.name).description)
        ];
        return labels.filter(t => /[一-鿿]/.test(VisualDexI18n.translate(t)));
      });
      assert.deepEqual(remaining, []);
      await page.click('#attack-b');
      await page.selectOption('#weather', 'Rain');
      const input = page.locator('[data-side="0"] [data-control=item-search]');
      await input.fill('Life Orb');
      await input.press('Enter');
      assert.equal(await page.inputValue('[data-side="0"] [data-control=item]'), 'lifeorb');
      assert.ok(await page.isHidden('#error'));
    }
    await check('AC' + id);
    const values = () => page.locator('select').evaluateAll(nodes => nodes.map(n => n.value));
    const metrics = () => page.locator('#metrics strong, .route-row, #scatter circle').evaluateAll(
      nodes => nodes.map(n => [n.getAttribute('cx'), n.textContent.match(/[\d.]+/g)]));
    const before = await values(), numbers = await metrics();
    await switchTo('zh');
    await page.waitForTimeout(400);
    assert.equal(await language(), 'zh-Hant');
    assert.match(await page.innerText('main'), /[一-鿿]/);
    assert.deepEqual(await values(), before);
    assert.deepEqual(await metrics(), numbers);
    await switchTo('en');
    await check('AC' + id + ' restored');
    const home = page.locator('a[href*="index.html"]').filter({hasText:/Home|All modules/i});
    if (await home.count()) await home.first().click();
    else await page.goBack();
    await page.waitForSelector('.module-card');
    assert.equal(await language(), 'en');
  }
  assert.deepEqual(errors, []);
}
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try { await run(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
