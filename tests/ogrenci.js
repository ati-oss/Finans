// Arkadaş hesapları, Kira & yurt kategorisi ve kurulumdaki gizlilik satırı (depo kökünde python3 -m http.server 8777 açıkken)
const { chromium, devices } = require('playwright');
const assert = require('assert');
const SHOT = process.argv[2];
(async () => {
  const b = await chromium.launch();
  const d = new Date(), db = { setup: true, payDay: 1, allowance: 6000, cardLimit: 0, target: 500, startSavings: 800, startMonth: `${d.getFullYear()}-${String(d.getMonth()).padStart(2, '0')}`, tx: [], subs: [], goals: [{ id: 'g1', name: 'Kulaklık', price: 3000, emoji: '🎧' }], withdrawals: [], lastBackup: Date.now() };
  for (const [name, dev] of [['iphone', devices['iPhone 13']], ['ipad', devices['iPad Pro 11']]]) {
    const ctx = await b.newContext({ ...dev, locale: 'tr-TR', deviceScaleFactor: SHOT ? 2 : 1 }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(db => { if (!localStorage.getItem('filiz-v1')) localStorage.setItem('filiz-v1', JSON.stringify(db)); localStorage.setItem('filiz-lang', 'tr'); sessionStorage.setItem('filiz-splash', '1');
      navigator.share = async o => { window.__shared = o.text; }; }, db);
    await p.goto('http://127.0.0.1:8777/'); await p.waitForTimeout(1200);
    await p.click('nav .tab[data-v="birikim"]'); await p.waitForTimeout(800);
    assert(await p.isVisible('#debtFirst'));
    const add = async (dir, who, amt, note) => {
      await p.click('#addDebt'); await p.waitForTimeout(500);
      await p.click(`#debtDir button[data-d="${dir}"]`); await p.fill('#debtName', who); await p.fill('#debtAmt', amt); await p.fill('#debtNote', note);
      await p.click('#debtSave'); await p.waitForTimeout(500);
    };
    await add('alacak', 'Ayşe', '150', 'Pizza'); await add('borc', 'Mert', '80', 'Sinema');
    const rows = await p.$$eval('#debtList .item', r => r.map(x => x.innerText.replace(/\s+/g, ' ')));
    console.log(name, rows); assert.equal(rows.length, 2); assert(/Ayşe Sana borçlu · Pizza \+₺150/.test(rows[0])); assert(/Mert Sen borçlusun · Sinema −₺80/.test(rows[1]));
    if (SHOT) { await p.evaluate(() => document.querySelector('#debtList').scrollIntoView({ block: 'center' })); await p.waitForTimeout(600); await p.screenshot({ path: `${SHOT}/ogr-${name}-hesaplar.png` }); }
    // Hatırlat yalnızca alacakta
    await p.click('#debtList .item >> nth=1'); await p.waitForTimeout(500); assert(await p.isHidden('#debtPing')); await p.click('#scrim', { position: { x: 10, y: 10 } }); await p.waitForTimeout(500);
    await p.click('#debtList .item >> nth=0'); await p.waitForTimeout(500);
    if (SHOT) await p.screenshot({ path: `${SHOT}/ogr-${name}-hesap.png` });
    await p.click('#debtPing'); await p.waitForTimeout(200);
    const msg = await p.evaluate(() => window.__shared); console.log(name, msg); assert.equal(msg, 'Selam Ayşe, Pizza için ₺150 kalmıştı; müsait olunca gönderebilir misin? 🙂');
    p.once('dialog', dl => dl.accept()); await p.click('#debtPaid'); await p.waitForTimeout(500);
    const st = await p.evaluate(() => JSON.parse(localStorage.getItem('filiz-v1')).debts.map(d => d.name)); assert.deepEqual(st, ['Mert']);
    // Yeni kategori
    await p.click('#addBtn'); await p.waitForTimeout(700);
    assert(await p.isVisible('#txCats .cat[data-c="kira"]'));
    assert.deepEqual(errs, []); await ctx.close();
  }
  // Yeni kullanıcıda gizlilik satırı
  const ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'tr-TR' }); const p = await ctx.newPage(); await p.goto('http://127.0.0.1:8777/'); await p.waitForTimeout(1200);
  assert(await p.isVisible('text=Hesap açmak yok, verilerin yalnızca bu cihazda.'));
  console.log('TAMAM'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
