// App Store ekran görüntüleri: iPhone 6.9" (1320x2868) ve iPad 13" (2064x2752), Türkçe ve İngilizce
// Çalıştırmak için: depo kökünde python3 -m http.server 8777 açıkken node docs/app-store/ekran-uret.js
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = '/home/user/finans/docs/app-store/ekran';
const d = new Date(), y = d.getFullYear(), m = d.getMonth();
const ds = (dd, mm = m) => { const x = new Date(y, mm, dd); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const today = d.getDate();
function seed(L) {
  const k = L === 'tr' ? 1 : 0.04, N = L === 'tr'
    ? { coffee: 'Kahve', burger: 'Burger', market: 'Haftalık market', bus: 'Otobüs', book: 'Kitap', cinema: 'Sinema', dinner: 'Arkadaşlarla yemek', sham: 'Şampuan', head: 'Kulaklık', trip: 'Yaz tatili', laptop: 'Laptop', pizza: 'Pizza', concert: 'Konser bileti', ayse: 'Ayşe', mert: 'Mert' }
    : { coffee: 'Coffee', burger: 'Burger', market: 'Weekly groceries', bus: 'Bus', book: 'Textbook', cinema: 'Movies', dinner: 'Dinner with friends', sham: 'Shampoo', head: 'Headphones', trip: 'Summer trip', laptop: 'Laptop', pizza: 'Pizza', concert: 'Concert ticket', ayse: 'Emma', mert: 'Jake' };
  const r = v => Math.round(v * k * 100) / 100, tx = [];
  const add = (amount, cat, source, date, note = '') => tx.push({ id: Math.random().toString(36).slice(2), created: 1, kind: 'gider', amount: r(amount), source, cat, date, note });
  // Bu ayın ilk günlerinden bugüne dağılmış gerçekçi harcamalar; kahve ve otobüs tekrar ettiği için "tek dokunuşla" çıkar
  const days = Array.from({ length: Math.max(1, today - 1) }, (_, i) => i + 1);
  days.forEach(n => { if (n % 2) add(75, 'kafe', 'kart', ds(n), N.coffee); if (n % 3 === 0) add(25, 'ulasim', 'hesap', ds(n), N.bus); });
  add(640, 'market', 'hesap', ds(2), N.market); add(185, 'yemek', 'kart', ds(4), N.burger); add(450, 'okul', 'kart', ds(5), N.book);
  add(260, 'eglence', 'kart', ds(6), N.cinema); add(380, 'yemek', 'hesap', ds(Math.max(1, today - 2)), N.dinner); add(150, 'bakim', 'kart', ds(Math.max(1, today - 1)), N.sham);
  add(520, 'market', 'hesap', ds(Math.max(1, today - 3)), N.market);
  return {
    setup: true, payDay: 1, allowance: r(12000), cardLimit: r(6000), target: r(1500), startSavings: r(6100), startMonth: `${y}-${String(m + 1).padStart(2, '0')}`, tx,
    subs: [{ id: 's1', name: 'Spotify', amount: L === 'tr' ? 59.99 : 5.99, day: 1, source: 'kart', start: `${y}-01` }, { id: 's2', name: 'iCloud+', amount: L === 'tr' ? 39.99 : 0.99, day: 20, source: 'hesap', start: `${y}-01` },
      { id: 's3', name: 'YouTube Premium', amount: L === 'tr' ? 79.99 : 7.99, day: 12, source: 'kart', start: `${y}-01` }, { id: 's4', name: L === 'tr' ? 'Spor salonu' : 'Gym', amount: L === 'tr' ? 600 : 25, day: 3, source: 'hesap', start: `${y}-01` }],
    goals: [{ id: 'g1', name: N.head, price: r(4500), emoji: '🎧' }, { id: 'g2', name: N.trip, price: r(15000), emoji: '✈️' }, { id: 'g3', name: N.laptop, price: r(32000), emoji: '💻' }],
    withdrawals: [], debts: [{ id: 'd1', dir: 'alacak', name: N.ayse, amount: r(150), note: N.pizza, date: ds(1) }, { id: 'd2', dir: 'borc', name: N.mert, amount: r(400), note: N.concert, date: ds(1) }],
    lastBackup: Date.now()
  };
}
const CAP = {
  tr: [['Bugün ne kadar<br><em>harcayabilirsin?</em>', 'Filiz her gün yeniden hesaplar'], ['10 saniyede<br><em>kaydet</em>', 'Sık harcamaların tek dokunuşla'],
    ['Paran nereye<br><em>gitti, gör</em>', 'Hesap ve kart ayrı ayrı'], ['Hedefine<br><em>adım adım</em>', 'Arkadaş hesapları da burada'], ['Aboneliklerini<br><em>unutma</em>', 'Hesap yok, verilerin telefonunda kalır']],
  en: [['Know what you<br><em>can spend today</em>', 'Recalculated for you every day'], ['Log it in<br><em>10 seconds</em>', 'Your regulars in one tap'],
    ['See where your<br><em>money went</em>', 'Account and card kept apart'], ['Save toward<br><em>your goals</em>', 'And track who owes who'], ['Never miss a<br><em>subscription</em>', 'No account. Your data stays on your phone']]
};
const DEV = {
  iphone: { W: 1320, H: 2868, cap: 600, vw: 410, vh: 823, dsf: 3, img: 1120, f1: 112, f2: 50, rad: 64 },
  ipad: { W: 2064, H: 2752, cap: 520, vw: 820, vh: 1002, dsf: 2, img: 1800, f1: 120, f2: 54, rad: 48 }
};
(async () => {
  const b = await chromium.launch();
  for (const L of ['tr', 'en']) for (const [dn, D] of Object.entries(DEV)) {
    fs.mkdirSync(`${OUT}/${L}`, { recursive: true });
    const ctx = await b.newContext({ viewport: { width: D.vw, height: D.vh }, deviceScaleFactor: D.dsf, isMobile: true, hasTouch: true, locale: L === 'tr' ? 'tr-TR' : 'en-US' });
    const p = await ctx.newPage(); p.on('pageerror', e => console.log('HATA', e.message));
    await p.addInitScript(([db, L]) => { localStorage.setItem('filiz-v1', JSON.stringify(db)); localStorage.setItem('filiz-lang', L); localStorage.setItem('filiz-cur', L === 'tr' ? 'TRY' : 'USD');
      localStorage.setItem('filiz-theme', '{"mode":"dark"}'); localStorage.setItem('filiz-remind', '1'); localStorage.setItem('filiz-remind-asked', '1'); sessionStorage.setItem('filiz-splash', '1');
      window.Capacitor = { isNativePlatform: () => true, nativePromise: (pl, mt) => Promise.resolve(mt === 'checkPermissions' ? { display: 'granted' } : {}) }; }, [seed(L), L]);
    await p.goto('http://127.0.0.1:8777/'); await p.addStyleTag({ content: '.toast{display:none!important} *{caret-color:transparent!important}' }); await p.waitForTimeout(1800);
    const raw = [];
    const grab = async () => raw.push(await p.screenshot());
    await grab();
    await p.click('#addBtn'); await p.waitForTimeout(900); await p.fill('#txAmt', L === 'tr' ? '85' : '4.50'); await p.fill('#txNote', L === 'tr' ? 'Simit ve çay' : 'Bagel'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(500); await grab();
    await p.mouse.click(5, 5); await p.waitForTimeout(700);
    await p.click('nav .tab[data-v="harcama"]'); await p.waitForTimeout(1500); await grab();
    await p.click('nav .tab[data-v="birikim"]'); await p.waitForTimeout(1800); await p.evaluate(() => document.getElementById('goalList').scrollIntoView({ block: 'center' })); await p.waitForTimeout(900); await grab();
    await p.click('nav .tab[data-v="plan"]'); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById('addSub').scrollIntoView({ block: 'start' })); await p.evaluate(() => scrollBy(0, -90)); await p.waitForTimeout(900); await grab();
    await ctx.close();
    const c = await b.newPage({ viewport: { width: D.W, height: D.H }, deviceScaleFactor: 1 });
    for (let i = 0; i < raw.length; i++) {
      const [h, s] = CAP[L][i];
      await c.setContent(`<body style="margin:0;width:${D.W}px;height:${D.H}px;overflow:hidden;background:#0b0b0b;font-family:-apple-system,'SF Pro Display','Inter',system-ui,sans-serif;position:relative">
        <div style="position:absolute;width:${D.W * 1.1}px;height:${D.W * 1.1}px;left:${-D.W * 0.05}px;top:${-D.W * 0.62}px;border-radius:50%;background:radial-gradient(circle,rgba(240,195,60,.30),transparent 62%)"></div>
        <div style="position:absolute;top:${D.cap * 0.2}px;width:100%;text-align:center;color:#fff">
          <div style="font-size:${D.f1}px;font-weight:800;letter-spacing:-2px;line-height:1.05">${h.replace(/<em>/g, '<em style="font-style:normal;color:#f0c33c">')}</div>
          <div style="margin-top:28px;font-size:${D.f2}px;font-weight:500;color:#b8b8b8">${s}</div></div>
        <img src="data:image/png;base64,${raw[i].toString('base64')}" style="position:absolute;left:${(D.W - D.img) / 2}px;top:${D.cap + 40}px;width:${D.img}px;border-radius:${D.rad}px;border:3px solid #2a2a2a;box-shadow:0 40px 120px rgba(0,0,0,.6)">
      </body>`);
      await c.waitForTimeout(150);
      await c.screenshot({ path: `${OUT}/${L}/${dn}-${i + 1}.png` });
    }
    await c.close();
  }
  await b.close(); console.log('TAMAM');
})();
