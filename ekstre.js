// Banka ekstresi okuyucu: tablo satırlarından (Excel/CSV) tarih, açıklama ve tutar çıkarır.
// Tutar işareti: eksi = paranın çıkışı, artı = giriş. Kredi kartı ekstrelerinde bu genelde terstir;
// arayüz bunu sezip kullanıcıya çevirme seçeneği sunar.
(function (root) {
  const fold = s => String(s ?? '').toLocaleLowerCase('tr')
    .replace(/\u0307/g, '').replace(/ı/g, 'i').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ö/g, 'o').replace(/ç/g, 'c')
    .replace(/\s+/g, ' ').trim();
  const pad = n => String(n).padStart(2, '0');
  const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];

  function parseDate(v) {
    if (v instanceof Date && !isNaN(v)) return `${v.getFullYear()}-${pad(v.getMonth() + 1)}-${pad(v.getDate())}`;
    if (typeof v === 'number' && v > 20000 && v < 80000) { // Excel gün sayısı
      const d = new Date(Math.round((v - 25569) * 864e5));
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }
    const s = fold(v);
    if (!s) return null;
    let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
    if (m) return ok(+m[1], +m[2], +m[3]);
    m = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{2,4})\b/);
    if (m) return ok(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
    m = s.match(/^(\d{1,2}) ([a-z]+) (\d{4})/);
    if (m) { const i = AYLAR.findIndex(a => m[2].startsWith(a.slice(0, 3))); if (i >= 0) return ok(+m[3], i + 1, +m[1]); }
    return null;
    function ok(y, mo, d) { return y > 1990 && y < 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? `${y}-${pad(mo)}-${pad(d)}` : null; }
  }

  function parseAmount(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    let s = String(v ?? '').trim();
    if (!s || !/\d/.test(s)) return null;
    if (/[a-zçğıöşü]{4,}/i.test(s.replace(/\b(tl|try|usd|eur)\b/gi, ''))) return null; // metin, tutar değil
    let neg = false;
    if (/^\(.*\)$/.test(s)) { neg = true; s = s.slice(1, -1); }
    s = s.replace(/\b(tl|try)\b|₺/gi, '').replace(/\s/g, '');
    if (/^-|-$/.test(s)) neg = true;
    if (/(borc|b)$/i.test(s)) neg = true;
    s = s.replace(/[^\d.,]/g, '');
    if (!s) return null;
    const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
    if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
    else if (lc >= 0) s = s.split(',').length > 2 ? s.replace(/,/g, '') : s.replace(',', '.');
    else if (ld >= 0 && (s.split('.').length > 2 || s.length - ld - 1 === 3)) s = s.replace(/\./g, '');
    const n = Number(s);
    return isFinite(n) ? (neg ? -n : n) : null;
  }

  // Başlık satırını bul ve sütunları eşle
  function findColumns(rows) {
    for (let r = 0; r < Math.min(rows.length, 60); r++) {
      const h = rows[r].map(fold);
      const dateC = pick(h, c => /tarih/.test(c) && !/valor|son odeme|hesap kesim|ekstre/.test(c), c => /islem tarihi/.test(c));
      if (dateC < 0) continue;
      const bad = c => /bakiye|limit|puan|bonus|kur\b|doviz|taksit sayisi|kalan/.test(c);
      const debit = pick(h, c => /borc/.test(c) && !bad(c));
      const credit = pick(h, c => /alacak/.test(c) && !bad(c));
      const amount = pick(h, c => /tutar|miktar|amount/.test(c) && !bad(c), c => /\btl\b|islem tutari/.test(c));
      if (amount < 0 && (debit < 0 || credit < 0)) continue;
      const used = new Set([dateC, amount, debit, credit]);
      const desc = pick(h, (c, i) => !used.has(i) && /aciklama|islem|detay|isyeri|uye is|yer\b|description|merchant|karsi taraf/.test(c) && !/tarih|tutar|no\b|numara|tip|kanal/.test(c),
        c => /aciklama|isyeri/.test(c));
      return { header: r, date: dateC, desc, amount, debit, credit };
    }
    return null;
    function pick(h, test, prefer) {
      const all = h.map((c, i) => test(c, i) ? i : -1).filter(i => i >= 0);
      if (!all.length) return -1;
      return (prefer && all.find(i => prefer(h[i]))) ?? all[0];
    }
  }

  // Satırlar: dizi dizisi (hücreler). Dönen: [{ date, desc, amount }]
  function parseRows(rows) {
    rows = rows.filter(r => Array.isArray(r) && r.some(c => String(c ?? '').trim() !== ''));
    const col = findColumns(rows), out = [];
    if (col) {
      for (const r of rows.slice(col.header + 1)) {
        const date = parseDate(r[col.date]);
        if (!date) continue;
        let amount;
        if (col.amount >= 0) amount = parseAmount(r[col.amount]);
        if ((amount == null || col.amount < 0) && (col.debit >= 0 || col.credit >= 0)) {
          const d = Math.abs(parseAmount(r[col.debit]) || 0), c = Math.abs(parseAmount(r[col.credit]) || 0);
          amount = d || c ? c - d : null;
        }
        if (amount == null || amount === 0) continue;
        let desc = col.desc >= 0 ? String(r[col.desc] ?? '').trim() : '';
        if (!desc) desc = longestText(r, [col.date, col.amount, col.debit, col.credit]);
        out.push({ date, desc, amount: Math.round(amount * 100) / 100 });
      }
      if (out.length) return out;
    }
    // Başlık yoksa: her satırda bir tarih ve ondan sonraki ilk tutar
    for (const r of rows) {
      const di = r.findIndex(c => parseDate(c));
      if (di < 0) continue;
      let ai = -1;
      for (let i = di + 1; i < r.length; i++) {
        const a = parseAmount(r[i]);
        if (a == null || a === 0 || parseDate(r[i])) continue;
        if (typeof r[i] === 'number' || /[.,]\d{2}\s*(tl|try)?$|^-/i.test(String(r[i]).trim())) { ai = i; break; }
      }
      if (ai < 0) continue;
      const amount = parseAmount(r[ai]);
      if (!amount) continue;
      out.push({ date: parseDate(r[di]), desc: longestText(r, [di, ai]), amount: Math.round(amount * 100) / 100 });
    }
    return out;
  }
  function longestText(r, skip) {
    return r.map((c, i) => skip.includes(i) || typeof c !== 'string' || parseAmount(c) != null && !/[a-z]{3}/i.test(c) ? '' : c.trim())
      .reduce((a, c) => c.length > a.length ? c : a, '');
  }

  // Açıklamadan kategori tahmini
  const CAT_WORDS = [
    ['market', 'migros|a101|a 101|\\bbim\\b|sok market|\\bsok\\b|carrefour|file market|macro|metro gross|happy center|onur market|kim market|bakkal|market|gurmar|tarim kredi'],
    ['yemek', 'yemeksepeti|getir yemek|trendyol yemek|burger|kfc|mcdonald|dominos|pizza|doner|kebap|lokanta|restoran|restaurant|cig kofte|simit|pide|tavuk|sushi|popeyes|little caesars|usta'],
    ['kafe', 'starbucks|kahve|coffee|cafe|kafe|espresso|gloria|caribou|tchibo|pastane|firin|bakery'],
    ['ulasim', 'uber|yandex|pamukkale tur|pamukkale$|kamil koc|metro turizm|bitaksi|marti|binbin|\\bhop\\b|shell|opet|\\bbp\\b|petrol|akaryakit|total|aytemiz|metro\\b|kentkart|istanbulkart|otobus|thy|pegasus|ajet|obilet|havaist|otopark|park\\b|taksi|dolmus'],
    ['giyim', 'zara|lc waikiki|lcw|h&m|\\bhm\\b|defacto|koton|mavi|superstep|nike|adidas|puma|bershka|pull&bear|pull and bear|stradivarius|mango|boyner|flo\\b|converse|intersport|decathlon|colins|ltb|champion|massimo'],
    ['bakim', 'hiq nutrition|supplementler|protein|rossmann|gratis|watsons|eve\\b|eczane|berber|kuafor|sephora|mac cosmetics|flormar|golden rose|barber'],
    ['teknoloji', 'playstatio|apple|mediamarkt|media markt|teknosa|vatan|itopya|incehesap|samsung|xiaomi|vodafone|turkcell|turk telekom|steam|playstation|google play|app store'],
    ['eglence', 'youtube|s sport|sinema|cinema|cinemaximum|paribu cineverse|biletix|passo|mobilet|bowling|konser|tiyatro|oyun|netflix|spotify|disney|exxen|blutv|bar\\b|pub'],
    ['okul', 'kirtasiye|kitap|d&r|dr\\b|idefix|universite|okul|harc|fotokopi|nobel|kitapyurdu'],
    ['hediye', 'toyzz|cicek|ciceksepeti|hediye|gift'],
    ['kira', '\\bkira\\b|\\byurdu\\b|aidat|\\bkyk\\b']
  ].map(([k, w]) => [k, new RegExp(w)]);
  function guessCat(desc) {
    const d = fold(desc);
    for (const [k, re] of CAT_WORDS) if (re.test(d)) return k;
    if (/trendyol|hepsiburada|amazon|n11|getir/.test(d)) return 'diger';
    return 'diger';
  }


  // ---------- PDF ----------
  // lines: sayfa sırasıyla satırlar; her satır x'e göre sıralı hücreler [{x, s}]
  const isAmt = s => /^[-+]?\(?\d{1,3}([.,]\d{3})*([.,]\d{2})\)?\s*-?\s*(tl|try|b|a)?$/i.test(String(s).trim()) && parseAmount(s) != null;
  const isRef = s => /^[A-Z]{0,3}\d{6,}[-/\d]*\/?$|^M\d{8}-/.test(String(s).trim());
  function parsePdfLines(lines) {
    const out = []; let cur = null, dx = null;
    for (const line of lines) {
      if (!line.length) continue;
      const first = line[0].s.trim(), tok = first.split(/\s+/);
      const date = parseDate(tok[0]);
      const am = line.slice(1).filter(c => isAmt(c.s));
      if (date && (am.length || tok.slice(1).some(isAmt))) {
        let cells = line.slice(1);
        if (tok.length > 1) cells = [{ x: line[0].x, s: tok.slice(1).join(' ') }, ...cells];
        const parts = []; const amts = [];
        for (const c of cells) {
          const t = c.s.trim();
          if (isAmt(t)) amts.push(t);
          else if (!isRef(t) && !parseDate(t)) parts.push(c);
          else if (!isRef(t)) { /* ikinci tarih sütunu (valör) */ }
        }
        if (!amts.length) { cur = null; continue; }
        const amount = parseAmount(amts[0]);
        if (!amount) { cur = null; continue; }
        dx = parts.length ? parts[0].x : null;
        cur = { date, desc: parts.map(c => c.s.trim()).join(' '), amount: Math.round(amount * 100) / 100 };
        const bal = amts.length > 1 ? parseAmount(amts[amts.length - 1]) : null; // son sütun: işlem sonrası bakiye
        if (bal != null) cur.bal = Math.round(bal * 100) / 100;
        out.push(cur);
      } else if (cur && dx != null) {
        // açıklamanın alt satıra taşan devamı
        const c = line.find(c => Math.abs(c.x - dx) < 14 && !isRef(c.s.trim()) && !isAmt(c.s));
        if (c && line.length <= 2) cur.desc += c.s.trim();
      }
    }
    return out;
  }

  // ---------- Açıklamayı sadeleştir ----------
  const title = s => s.split(' ').map(w => /İ/.test(w) ? w.toLocaleLowerCase('tr') : w.toLowerCase()).join(' ').replace(/(^|[\s(/.-])(\S)/g, (m, a, b) => a + b.toLocaleUpperCase('tr'));
  const ALIAS = [[/google ?you/, 'YouTube Premium'], [/google s ?s|s sport/, 'S Sport Plus'], [/spotify/, 'Spotify'], [/netflix/, 'Netflix'],
    [/takehiq|hiq nutrition/, 'HIQ Nutrition'], [/playstatio/, 'PlayStation'], [/vodafone/, 'Vodafone'], [/turkcell/, 'Turkcell'],
    [/yemeksepeti/, 'Yemeksepeti'], [/hepsiburada/, 'Hepsiburada'], [/trendyol/, 'Trendyol'], [/getir/, 'Getir'], [/amazon/, 'Amazon'],
    [/apple\.com|itunes/, 'Apple'], [/yandex/, 'Yandex Go'], [/uber/, 'Uber'], [/toyzz/, 'Toyzz Shop'], [/superstep/, 'Superstep'], [/boyner/, 'Boyner'], [/zara/, 'Zara']];
  function cleanDesc(raw) {
    let s = String(raw || '').replace(/\s+/g, ' ').trim(), m;
    if ((m = s.match(/G[İI]DEN (?:FAST|EFT|HAVALE).*?G[ÖO]NDER[İI]LEN,\s*([^,]+),/i))) return 'Para gönderme · ' + title(m[1].trim());
    if ((m = s.match(/^([^,]{3,40}),\s*\1\s*'DAN/i))) return 'Gelen para · ' + title(m[1].trim());
    if (/^(ALISVERIS|HBPOS|POS|SANAL POS|ISLEM)/i.test(fold(s).toUpperCase()) || /\d{16}/.test(s)) {
      if ((m = s.match(/\\([^\\]+?)\s*0{3,}\s*\d*\s*$/))) s = m[1];
      else if ((m = s.match(/\s\/\s*([^/]+)$/))) s = m[1];
      else s = s.replace(/^\S+\s+\d{16}\s+(P?N:?\s?\d+\s+)?(\d{4}\s+)?/i, '');
      s = s.replace(/\s+(IST|ISTANBUL|ANK|ANKARA|IZM|TR)\s*$/i, '').trim();
    }
    const f = fold(s);
    for (const [re, n] of ALIAS) if (re.test(f)) return n;
    return s === s.toLocaleUpperCase('tr') && /[A-ZÇĞİÖŞÜ]{3}/.test(s) ? title(s) : s;
  }
  // Ekstrenin son bakiyesi: en geç tarihli satırın bakiyesi (dosya eskiden yeniye ya da yeniden eskiye olabilir)
  function endBalance(rows) {
    const b = rows.filter(r => r.bal != null);
    if (!b.length) return null;
    const asc = b[0].date <= b[b.length - 1].date, max = b.reduce((m, r) => r.date > m ? r.date : m, b[0].date);
    const same = b.filter(r => r.date === max), r = asc ? same[same.length - 1] : same[0];
    return { amount: r.bal, date: r.date };
  }
  // Havale ücretini (aynı gün, aynı açıklama, küçük tutar) asıl gönderime kat; açıklamaları sadeleştir
  function tidy(rows) {
    const out = [];
    for (const r of rows) {
      const p = out[out.length - 1];
      if (p && r.amount < 0 && p.amount < 0 && Math.abs(r.amount) <= 20 && Math.abs(p.amount) > Math.abs(r.amount)
        && p.date === r.date && fold(p.raw) === fold(r.desc) && /fast|eft|havale/i.test(r.desc)) {
        p.amount = Math.round((p.amount + r.amount) * 100) / 100; continue;
      }
      out.push({ ...r, raw: r.desc });
    }
    return out.map(({ raw, ...r }) => ({ ...r, desc: cleanDesc(raw) }));
  }

  root.Ekstre = { parseRows, parsePdfLines, endBalance, tidy, cleanDesc, parseDate, parseAmount, guessCat, fold };
  if (typeof module !== 'undefined') module.exports = root.Ekstre;
})(typeof self !== 'undefined' ? self : this);
