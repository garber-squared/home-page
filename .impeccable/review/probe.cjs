const { chromium } = require('/home/alexanderg/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core');
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/sbin/chromium' });
  const pages = ['/', '/contact', '/privacy', '/terms', '/proof-of-consent', '/nope'];
  const widths = [320, 390, 768, 1024, 1440, 1920];
  for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
    for (const p of pages) {
      const page = await ctx.newPage();
      const errs = [];
      page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errs.push(m.type() + ': ' + m.text().slice(0, 140)); });
      page.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 140)));
      page.on('requestfailed', (r) => errs.push('reqfail: ' + r.url().slice(0, 100)));
      page.on('response', (r) => { if (r.status() >= 400 && !(p === '/nope' && r.url().endsWith('/nope'))) errs.push(r.status() + ' ' + r.url().slice(0, 100)); });
      await page.goto('http://localhost:4321' + p, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelector('astro-dev-toolbar')?.remove());
      const info = await page.evaluate(() => {
        const vw = document.documentElement.clientWidth;
        const over = [];
        document.querySelectorAll('.sow *').forEach((el) => {
          const r = el.getBoundingClientRect();
          if (r.width && (r.right > vw + 1 || r.left < -1)) over.push(`${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} r=${Math.round(r.right)}`);
        });
        const small = [];
        document.querySelectorAll('.sow a').forEach((a) => {
          const r = a.getBoundingClientRect();
          if (r.height < 24) small.push(`${a.textContent.trim().slice(0, 22)}:${Math.round(r.height)}`);
        });
        return { sw: document.documentElement.scrollWidth, vw, over: over.slice(0, 6), small: small.slice(0, 8), fonts: [...document.fonts].filter((f) => f.status === 'loaded').length };
      });
      const flag = info.sw > info.vw || info.over.length || errs.length;
      console.log(`${w} ${p} sw=${info.sw}/${info.vw} fonts=${info.fonts}${flag ? ' OVER=' + JSON.stringify(info.over) + ' ERR=' + JSON.stringify(errs.slice(0, 4)) : ''}${w === 390 ? ' SMALL=' + JSON.stringify(info.small) : ''}`);
      if ((w === 320 || w === 1920) && p === '/') await page.screenshot({ path: `${process.argv[2]}/home-${w}.png`, fullPage: w === 320 });
      if (w === 390 && p === '/privacy') await page.screenshot({ path: `${process.argv[2]}/privacy-390.png`, fullPage: true });
      if (w === 1440 && p === '/') {
        const order = [];
        for (let i = 0; i < 14; i++) {
          await page.keyboard.press('Tab');
          order.push(await page.evaluate(() => { const a = document.activeElement; const s = getComputedStyle(a); return (a.textContent || a.getAttribute('aria-label') || a.tagName).trim().slice(0, 18) + (s.outlineStyle !== 'none' ? '' : '[NO-OUTLINE]'); }));
        }
        console.log('TAB:', order.join(' > '));
        console.log('HEADINGS:', await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3')].map((h) => h.tagName + ':' + h.textContent.trim().replace(/\s+/g, ' ').slice(0, 26)).join(' | ')));
      }
      await page.close();
    }
    await ctx.close();
  }
  await browser.close();
})();
