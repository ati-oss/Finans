// Tek dokunuşla ekleme ve "bugün kalan" denetimi (depo kökünde python3 -m http.server 8777 açıkken)
const { chromium, devices } = require('playwright');
const assert = require('assert');
(async () => {
  const b = await chromium.launch(); const ds = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const today = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; })();
  const tx = []; let i = 0; const add = (amount, cat, note, date, source = 'hesap') => tx.push({ id: 'x' + i++, created: i, kind: 'gider', amount, source, cat, date, note });
  [1, 2, 3].forEach(n => add(45, 'kafe', 'Kahve', ds(n))); [2, 5].forEach(n => add(25, 'ulasim', '', ds(n)));
  add(300, 'market', 'Market', ds(4)); add(60, 'yemek', 'Yemekhane', today);
  const d = new Date();
  const db = { setup: true, payDay: (d => (d.setDate(d.getDate() - 10), d.getDate()))(new Date()), // dönem son 10 günü kapsasın
    allowance: 6000, cardLimit: 0, target: 500, startSavings: 0, startMonth: `${d.getFullYear()}-${String(d.getMonth()).padStart(2,'0')}`, tx, subs: [], goals: [], withdrawals: [], lastBackup: Date.now() };
  for (const [name, dev] of [['iphone', devices['iPhone 13']], ['ipad', devices['iPad Pro 11']]]) {
    const ctx = await b.newContext({ ...dev, locale: 'tr-TR' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(db => { if (!localStorage.getItem('filiz-v1')) localStorage.setItem('filiz-v1', JSON.stringify(db)); localStorage.setItem('filiz-lang','tr'); sessionStorage.setItem('filiz-splash', '1'); }, db);
    await p.goto('http://127.0.0.1:8777/'); await p.waitForTimeout(1800);
    const daily = await p.textContent('#daily'); console.log(name, 'daily:', daily); assert(/Bugün .* daha harcayabilirsin/.test(daily));
    await p.click('#addBtn'); await p.waitForTimeout(900);
    const chips = await p.$$eval('#txQuick .chip', c => c.map(x => x.textContent)); console.log(name, 'chips:', chips);
    assert.equal(chips.length, 2); assert(chips[0].includes('Kahve'));
    const n0 = await p.evaluate(() => JSON.parse(localStorage.getItem('filiz-v1')).tx.length);
    await p.click('#txQuick .chip'); await p.waitForTimeout(600);
    const st = await p.evaluate(() => { const t = JSON.parse(localStorage.getItem('filiz-v1')).tx; return [t.length, t.at(-1)]; });
    console.log(name, 'eklendi:', st[1], 'toast:', await p.textContent('#toast'), 'daily:', await p.textContent('#daily'));
    assert.equal(st[0], n0 + 1); assert.equal(st[1].amount, 45); assert.equal(st[1].note, 'Kahve'); assert.equal(st[1].date, today);
    // Düzenlemede ve gelirde çipler görünmez
    await p.click('#addBtn'); await p.waitForTimeout(700); await p.click('#txKind button[data-k="gelir"]'); await p.waitForTimeout(200);
    assert(await p.isHidden('#txQuick'));
    assert.deepEqual(errs, []); await ctx.close();
  }
  console.log('TAMAM'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
