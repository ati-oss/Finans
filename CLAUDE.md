# Filiz

Üniversite öğrencisi için bütçe ve birikim uygulaması (PWA). Derleme adımı yok: düz HTML/CSS/JS.

- `index.html`: uygulamanın tamamı (stil, arayüz, mantık tek dosyada)
- `ekstre.js`: banka ekstresi (PDF/Excel/CSV) okuma
- `lib/`: pdf.js ve SheetJS, değiştirilmeden kullanılan hazır kütüphaneler
- `sw.js`: service worker; uygulama dosyalarını önbelleğe alır, internetsiz açılmayı sağlar (önce ağ, sonra önbellek)
- `tests/denetim.js`: 26 maddelik uçtan uca denetim
- `gizlilik.html` / `privacy.html`: gizlilik ve kullanım koşulları (Türkçe / İngilizce)
- `i18n/*.js`: arayüz çevirileri (en, es, pt, hi, id). Anahtar Türkçe metindir; kodda `T('Türkçe metin', {yer: tutucu})` kullanılır
- Veriler tarayıcının `localStorage`'ında `filiz-` ile başlayan anahtarlarda durur.

## Working preferences

- Kullanıcıyla Türkçe konuş; arayüz metinleri Türkçe, samimi ve "sen" diliyle yazılır ve `T()` ile sarılır. Yeni ya da değişen metni `i18n/` altındaki 5 dile de ekle.
- Kullanıcı yalnızca iPad'den (Safari / Claude uygulaması) çalışır: yerel terminal komutu, bilgisayar kurulumu ya da Remote Control önerme.
- Her işi `main`'den açılan yeni bir `claude/...` dalında yap; değişikliği ekran görüntüsüyle (iPhone ve iPad boyutu) göster.
- `main`'e birleştirmeden önce `tests/denetim.js` testini çalıştır (depo kökünde `python3 -m http.server 8777` açıkken) ve `/code-review` çalıştır; birleştirmeyi pull request açıp kullanıcı onay verince yap.
- Kullanıcı verisini asla bir sunucuya gönderme ve sunucu gerektiren özellik ekleme; her şey cihazda kalsın.
- Yeni dış bağımlılık (CDN, npm paketi) ekleme; gerekiyorsa `lib/` içine kopyala ve lisansını yanına koy.
- Bildirimler (toast) tek satıra, yaklaşık 40 karaktere sığsın.
- Renk ve dokunma alanlarında WCAG AA'yı koru: metin kontrastı en az 4,5:1, dokunma alanı en az 44 piksel.
- Yakınlaştırma ayarına (`user-scalable=no`) dokunma; kullanıcı bilerek böyle bıraktı.
