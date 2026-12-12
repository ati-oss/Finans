// Filiz uçtan uca denetim: her madde GEÇTİ/KALDI yazar.
// Çalıştırma (Claude Code bulut oturumunda): depo kökünde `python3 -m http.server 8777` açıkken `node tests/denetim.js`
// Gerekenler: playwright (bulut ortamında hazır), erişilebilirlik için isteğe bağlı axe-core.
const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://127.0.0.1:8777/';
let AXE = null; try { AXE = require.resolve('axe-core/axe.min.js', { paths: [process.cwd(), '/tmp'] }); } catch { }
const res = [];
const ok = (name, pass, info = '') => { res.push([name, pass, info]); console.log((pass ? 'GEÇTİ ' : 'KALDI ') + name + (info ? ' — ' + info : '')); };
const X = '<img src=x onerror="window.__xss=1">';

(async () => {
  const b = await chromium.launch();
  const mk = async (init, opts = {}) => {
    const ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'tr-TR', acceptDownloads: true, ...opts });
    const ext = [];
    await ctx.route(/^https?:/, r => { const u = r.request().url(); if (!u.startsWith(BASE)) { ext.push(u); return r.abort(); } r.continue(); });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
    if (init) await p.addInitScript(init.fn, init.arg);
    return { ctx, p, errs, ext };
  };
  const views = async p => { for (const v of ['Harcama', 'Birikim', 'Plan', 'Özet']) { await p.click(`nav >> text=${v}`); await p.waitForTimeout(400); } await p.click('#openSet2').catch(() => {}); await p.waitForTimeout(300); await p.click('nav >> text=Özet'); };
  const db = p => p.evaluate(() => JSON.parse(localStorage.getItem('filiz-v1')));

  // 1) Yeni kullanıcı kurulumu
  let { ctx, p, errs, ext } = await mk({ fn: () => sessionStorage.setItem('filiz-splash', '1') });
  await p.goto(BASE); await p.waitForTimeout(1200);
  await p.fill('#suAllow', '8000'); await p.fill('#suDay', '1'); await p.fill('#suTarget', '1000'); await p.click('#suGo'); await p.waitForTimeout(800);
  let d = await db(p);
  ok('Kurulum kaydediliyor', d.setup && d.allowance === 8000 && d.payDay === 1 && d.target === 1000, JSON.stringify({ a: d.allowance, p: d.payDay, t: d.target }));

  // 2) Harcama ekle / düzenle / sil
  await p.click('#addBtn'); await p.waitForTimeout(600); await p.fill('#txAmt', '1.234,56'); await p.fill('#txNote', 'Test'); await p.click('#txSave'); await p.waitForTimeout(600);
  d = await db(p); ok('Harcama ekleme (1.234,56)', d.tx.length === 1 && d.tx[0].amount === 1234.56, String(d.tx[0]?.amount));
  await p.click('#addBtn'); await p.waitForTimeout(600); await p.fill('#txAmt', '0'); await p.click('#txSave'); await p.waitForTimeout(400);
  d = await db(p); ok('Sıfır tutar reddediliyor', d.tx.length === 1);
  await p.click('#scrim', { position: { x: 20, y: 20 } }).catch(() => {}); await p.waitForTimeout(500);
  await p.click('#addBtn'); await p.waitForTimeout(600); await p.fill('#txAmt', '-50'); await p.click('#txSave'); await p.waitForTimeout(400);
  d = await db(p); ok('Eksi tutar reddediliyor', d.tx.length === 1 || d.tx.every(t => t.amount > 0), d.tx.map(t => t.amount).join(','));
  await p.click('#scrim', { position: { x: 20, y: 20 } }).catch(() => {}); await p.waitForTimeout(500);
  await p.click('nav >> text=Harcama'); await p.waitForTimeout(700);
  await p.click('#txGroups .item'); await p.waitForTimeout(600); await p.fill('#txAmt', '99'); await p.click('#txSave'); await p.waitForTimeout(600);
  d = await db(p); ok('Harcama düzenleme', d.tx.length === 1 && d.tx[0].amount === 99);
  await p.click('#txGroups .item'); await p.waitForTimeout(600); await p.click('#txDel'); await p.waitForTimeout(600);
  d = await db(p); ok('Harcama silme', d.tx.length === 0);

  // 3) Abonelik ve hedef
  await p.click('nav >> text=Plan'); await p.waitForTimeout(600); await p.click('#addSub'); await p.waitForTimeout(600);
  await p.fill('#subName', 'Spotify'); await p.fill('#subAmt', '59,99'); await p.fill('#subDay', '5'); await p.click('#subSave'); await p.waitForTimeout(600);
  d = await db(p); ok('Abonelik ekleme', d.subs.length === 1 && d.subs[0].amount === 59.99, JSON.stringify(d.subs[0] || {}));
  await p.click('nav >> text=Birikim'); await p.waitForTimeout(600); await p.click('#addGoal'); await p.waitForTimeout(600);
  await p.fill('#goalName', 'Kulaklık'); await p.fill('#goalPrice', '3000'); await p.click('#goalSave'); await p.waitForTimeout(600);
  d = await db(p); ok('Hedef ekleme', d.goals.length === 1 && d.goals[0].price === 3000, JSON.stringify(d.goals[0] || {}));

  // 4) Yedek al → geri yükle
  await p.click('nav >> text=Plan'); await p.waitForTimeout(500); await p.click('#openSet2'); await p.waitForTimeout(600);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('#exportBtn')]);
  let bpath = dl && await dl.path();
  ok('Yedek dosyası iniyor', !!bpath, dl ? dl.suggestedFilename() : 'indirme yok');
  if (bpath) {
    const before = JSON.stringify((({ subs, goals }) => ({ subs, goals }))(await db(p)));
    await p.evaluate(() => { localStorage.setItem('filiz-v1', JSON.stringify({ setup: true, tx: [], subs: [], goals: [] })); });
    await p.reload(); await p.waitForTimeout(1200); await p.click('nav >> text=Plan'); await p.click('#openSet2'); await p.waitForTimeout(500);
    await p.setInputFiles('#importFile', bpath); await p.waitForTimeout(800);
    const after = JSON.stringify((({ subs, goals }) => ({ subs, goals }))(await db(p)));
    ok('Yedekten geri yükleme aynı veriyi veriyor', before === after);
  }
  ok('Akış boyunca sayfa hatası yok', errs.length === 0, errs.join(' | '));
  ok('Dış sunucuya istek yok', ext.length === 0, [...new Set(ext.map(u => new URL(u).host))].join(', '));
  await ctx.close();

  // 5) Kötü niyetli metinler (XSS): kayıt, abonelik, hedef ve yedekten gelen alanlar
  const evil = { setup: true, payDay: 1, allowance: 5000, target: 500,
    tx: [{ id: X, kind: 'gider', amount: 10, source: X, cat: X, date: new Date().toISOString().slice(0, 10), note: X, created: 1 }],
    subs: [{ id: X, name: X, amount: 5, day: 1, source: X, start: X }], goals: [{ id: X, name: X, price: 100, emoji: X }], withdrawals: [{ id: X, amount: 1, date: X, note: X }] };
  ({ ctx, p, errs } = await mk({ fn: db => { localStorage.setItem('filiz-v1', JSON.stringify(db)); sessionStorage.setItem('filiz-splash', '1'); }, arg: evil }));
  await p.goto(BASE); await p.waitForTimeout(1200); await views(p);
  for (const sel of ['#txGroups .item', '#subs .item', '#goalList .item']) {
    const tab = sel.startsWith('#tx') ? 'Harcama' : sel.startsWith('#subs') ? 'Plan' : 'Birikim';
    await p.click(`nav >> text=${tab}`); await p.waitForTimeout(500); await p.click(sel).catch(() => {}); await p.waitForTimeout(500);
    await p.click('#scrim', { position: { x: 20, y: 20 } }).catch(() => {}); await p.waitForTimeout(400);
  }
  ok('Kötü niyetli metin kod çalıştıramıyor (XSS)', !(await p.evaluate(() => window.__xss)));
  ok('Garip yedek alanlarıyla sayfa çökmüyor', errs.length === 0, errs.join(' | '));
  await ctx.close();

  // 6) Bozuk kayıtlı veri
  for (const bad of ['{bozuk', 'null', '[]', '"yazi"', '{"setup":true,"tx":null,"subs":null,"goals":null}', '{"setup":true,"tx":[{"amount":"abc"}],"subs":[{}],"goals":[{}]}']) {
    ({ ctx, p, errs } = await mk({ fn: v => { localStorage.setItem('filiz-v1', v); sessionStorage.setItem('filiz-splash', '1'); }, arg: bad }));
    await p.goto(BASE); await p.waitForTimeout(1200); if (!(await p.isVisible('#suGo'))) await views(p).catch(e => errs.push('gezinme: ' + e.message.split('\n')[0]));
    ok(`Bozuk veri açılıyor: ${bad.slice(0, 40)}`, errs.length === 0, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }

  // 7) İnternetsiz açılma (service worker)
  ({ ctx, p, errs } = await mk({ fn: () => sessionStorage.setItem('filiz-splash', '1') }));
  await p.goto(BASE); await p.waitForTimeout(2500);
  await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForTimeout(1500);
  await ctx.setOffline(true); await p.reload().catch(() => {}); await p.waitForTimeout(4500);
  ok('İnternetsiz açılıyor', await p.evaluate(() => !!document.querySelector('#suGo') || !!document.querySelector('#hello')).catch(() => false));
  await ctx.close();

  // 8) Gece yarısı: uygulama arka planda açık kalıp ertesi gün dönülünce
  const seed = { setup: true, payDay: 1, allowance: 5000, target: 500, tx: [], subs: [], goals: [], withdrawals: [] };
  ({ ctx, p, errs } = await mk({ fn: db => { localStorage.setItem('filiz-v1', JSON.stringify(db)); sessionStorage.setItem('filiz-splash', '1'); }, arg: seed }));
  await p.clock.install({ time: new Date(2026, 11, 11, 23, 58) });
  await p.goto(BASE); await p.waitForTimeout(1500);
  await p.clock.fastForward('03:00');
  await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await p.waitForTimeout(1500);
  await p.click('#addBtn').catch(() => {}); await p.waitForTimeout(700);
  const dd = await p.inputValue('#txDate').catch(() => '?');
  ok('Ertesi gün yeni kayıt bugünün tarihiyle açılıyor', dd === '2026-12-12', dd);
  await ctx.close();

  // 9) 5000 kayıtla hız
  const big = { ...seed, tx: Array.from({ length: 5000 }, (_, i) => ({ id: 'b' + i, kind: 'gider', amount: 10 + i % 90, source: i % 2 ? 'kart' : 'hesap', cat: ['yemek', 'kafe', 'market', 'ulasim'][i % 4], date: new Date(2026, 11 - (i % 12), 1 + i % 28).toISOString().slice(0, 10), note: 'not ' + i, created: i })) };
  ({ ctx, p, errs } = await mk({ fn: db => { localStorage.setItem('filiz-v1', JSON.stringify(db)); sessionStorage.setItem('filiz-splash', '1'); }, arg: big }));
  await p.goto(BASE); await p.waitForTimeout(1500);
  const t = {};
  for (const v of ['Harcama', 'Birikim', 'Özet']) { const t0 = Date.now(); await p.click(`nav >> text=${v}`); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => r()))); t[v] = Date.now() - t0; }
  ok('5000 kayıtla sekmeler 300 ms altında açılıyor', Object.values(t).every(x => x < 300), JSON.stringify(t));
  ok('5000 kayıtla hata yok', errs.length === 0, errs.join(' | '));
  await ctx.close();

  // 10) Erişilebilirlik (axe) koyu ve açık temada
  for (const mode of AXE ? ['dark', 'light'] : []) {
    ({ ctx, p, errs } = await mk({ fn: ([db, m]) => { localStorage.setItem('filiz-v1', JSON.stringify(db)); localStorage.setItem('filiz-theme', JSON.stringify({ mode: m })); sessionStorage.setItem('filiz-splash', '1'); }, arg: [{ ...seed, tx: big.tx.slice(0, 30), subs: [{ id: 's', name: 'Spotify', amount: 59.99, day: 5, source: 'kart' }], goals: [{ id: 'g', name: 'Kulaklık', price: 3000, emoji: '🎧' }] }, mode] }));
    await p.goto(BASE); await p.waitForTimeout(1500);
    const all = {};
    for (const v of ['Özet', 'Harcama', 'Birikim', 'Plan']) {
      await p.click(`nav >> text=${v}`); await p.waitForTimeout(1300);
      await p.addScriptTag({ path: AXE });
      const vi = await p.evaluate(async () => (await axe.run({ resultTypes: ['violations'] })).violations.map(v => v.id + '(' + v.nodes.length + ')'));
      vi.filter(x => !/^meta-viewport|^page-has-heading-one/.test(x)).forEach(x => (all[x] = (all[x] || []).concat(v)));
    }
    ok(`Erişilebilirlik (${mode})`, Object.keys(all).length === 0, JSON.stringify(all));
    await ctx.close();
  }

  console.log(`\n${res.filter(r => r[1]).length}/${res.length} geçti`);
  await b.close();
  process.exitCode = res.every(r => r[1]) ? 0 : 1;
})();
