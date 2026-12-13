# Filiz yayın kontrol listesi

Profesyonel bir uygulamanın yayından önce geçtiği kontroller ve Filiz'in her birindeki durumu. Son denetim: 13 Aralık 2026 (App Store sürümü dahil).

✅ yapıldı ve geçti · 🔧 eksik bulundu ve düzeltildi · ⏳ bu ortamda yapılamaz, yapılması gerekiyor

## 1. İşlevsellik

| Kontrol | Durum |
|---|---|
| Yeni kullanıcı kurulumu (3 soru) kaydediliyor | ✅ |
| Harcama ekleme, Türkçe tutar biçimi ("1.234,56") | ✅ |
| Sıfır ve eksi tutar reddediliyor | ✅ |
| Harcama düzenleme ve silme | ✅ |
| Abonelik ve hedef ekleme | ✅ |
| Yedek alma ve aynı veriyle geri yükleme | ✅ |
| Uygulama arka planda açık kalıp ertesi gün açılınca "bugün" doğru | 🔧 Dünün tarihinde kalıyordu. Artık gün değişince kendini yeniliyor. |

## 2. Veri güvenliği

| Kontrol | Durum |
|---|---|
| Kayıtlı veri bozuksa uygulama yine açılıyor | 🔧 Bir liste bozulunca uygulama açılmıyordu. Artık bozuk kısım boş başlıyor. |
| Bozuk ya da eksik yedek dosyası uygulamayı çökertmiyor | 🔧 Yedekten gelen veri de aynı kontrolden geçiyor. |
| Cihazda yer kalmazsa kayıt sessizce kaybolmuyor | 🔧 Artık kullanıcıya "Kaydedilemedi" uyarısı çıkıyor. |
| Safari'nin 7 gün açılmayan sitelerin verisini silmesine karşı önlem | 🔧 Ana ekrana eklenmemişse Özet'te "Ana ekrana ekle" önerisi çıkıyor. |
| Haftalık yedek hatırlatması | ✅ |

## 3. Güvenlik

| Kontrol | Durum |
|---|---|
| Kötü niyetli metin (not, abonelik adı, hedef adı, yedek dosyası) kod çalıştıramıyor (XSS) | ✅ |
| PIN açık hâliyle saklanmıyor, Face ID cihazda doğrulanıyor | ✅ |
| Dış kütüphaneler depoda, CDN yok | ✅ |

## 4. Gizlilik

| Kontrol | Durum |
|---|---|
| Hiçbir kullanıcı verisi sunucuya gitmiyor | 🔧 Abonelik logoları Google'dan çekiliyordu, bu da hangi aboneliklerin olduğunu Google'a gösteriyordu. Artık marka rengi ve baş harf kullanılıyor, dışarıya hiç istek yok. |
| Reklam, takip aracı, çerez yok | ✅ |
| Gizlilik ve kullanım koşulları sayfası | 🔧 Eklendi: `gizlilik.html`, Ayarlar'ın altından açılıyor. |

## 5. Erişilebilirlik

| Kontrol | Durum |
|---|---|
| axe denetimi, koyu ve açık tema, 4 ekran | ✅ Hata yok |
| Lighthouse erişilebilirlik | 🔧 90'dan 94'e çıktı. Pencerelere ekran okuyucu adı eklendi. Kalan tek madde yakınlaştırmanın kapalı olması, o bilerek bırakıldı. |
| Dokunma alanları en az 44 piksel | 🔧 Hatırlatma kapatma düğmesi büyütüldü. |
| "Hareketi azalt" ayarına uyuluyor | ✅ |

## 6. Hız

| Kontrol | Durum |
|---|---|
| Lighthouse hız puanı | ✅ 99 |
| 5000 kayıtla sekmeler 300 ms altında açılıyor | ✅ En yavaşı 155 ms |

## 7. Uygulama gibi çalışma (PWA)

| Kontrol | Durum |
|---|---|
| İnternetsiz açılıyor | ✅ |
| Ana ekrana eklenebiliyor (manifest, simgeler) | ✅ |
| Kurulum penceresinde ekran görüntüleri ve açıklama | 🔧 Manifest'e eklendi. |

## 8. Tanıtım ve pazarlama

| Kontrol | Durum |
|---|---|
| Arama motoru açıklaması | 🔧 Eklendi. Lighthouse SEO 91'den 100'e çıktı. |
| Paylaşım görseli (WhatsApp, X, Instagram'da link önizlemesi) | 🔧 Eklendi: `icons/og.png` |
| Tanıtım metni ve ekran görüntüleri | 🔧 README yeniden yazıldı, `docs/ekran/` eklendi. |
| Kullanım kitapçığı | ✅ `docs/Filiz-Kullanim-Kitapcigi.pdf` |
| Geri bildirim kanalı | ✅ GitHub Issues |

## 9. Tekrarlanabilir test

| Kontrol | Durum |
|---|---|
| Bütün bu kontrolleri tek komutla tekrar çalıştıran test | 🔧 Eklendi: `tests/denetim.js` (26 madde). Her değişiklikten sonra Claude çalıştırır. |

## 10. Bu ortamda yapılamayanlar

| Kontrol | Neden ve ne yapılmalı |
|---|---|
| ⏳ Gerçek iPad'de deneme | Testler bilgisayardaki Chromium'da yapıldı. Safari'nin kendine özgü davranışlarını görmek için yayından önce gerçek cihazda baştan sona bir tur atılmalı. |
| ⏳ Gerçek kullanıcılarla deneme | 3–5 arkadaşa linki ver, kurulumdan ilk harcamaya kadar yanlarında izle, takıldıkları yerleri not al. |
| ⏳ Lisans | Depo herkese açık ama lisans dosyası yok. Lisans olmadan başkalarına kodu kullanma ya da kopyalama izni verilmemiş olur. Açık kaynak olmasını istiyorsan bir lisans seçilmeli. |
| ⏳ Google Play | Filiz, pwa2play eklentisiyle Play Store paketine dönüştürülebilir. Bunun için 25 dolarlık Google Play geliştirici hesabı gerekir. |
| ⏳ Özel alan adı | Şu an adres `ati-oss.github.io/Finans`. `filiz.app` gibi bir alan adı alınırsa tanıtımda daha akılda kalıcı olur. |

## 11. App Store sürümü (13 Aralık 2026)

| Kontrol | Durum |
|---|---|
| Gerçek iPhone'da TestFlight ile deneme: Face ID, titreşim | ✅ |
| Her ekran × 6 dil × 3 cihaz (iPhone SE, iPhone 15 Pro Max, iPad yatay): sayfa hatası, yana taşma | ✅ Hata yok |
| axe erişilebilirlik, koyu ve açık tema, iOS sürümü | ✅ Yalnızca bilerek kapalı bırakılan yakınlaştırma |
| Dokunma alanları en az 44 piksel | 🔧 Tümü/Hesap/Kart gibi seçim düğmeleri ve hedef simgeleri 31–37 pikseldi, büyütüldü. |
| Uzun hedef adında fiyat görünüyor | 🔧 Fiyat ad ile birlikte kesiliyordu. |
| Uygulamada Safari'ye ve web'e özel metin kalmamış | 🔧 Yedek metni ve Kestirme kartı uygulamaya göre düzenlendi. |
| Arkadaşa hatırlatma mesajı uygulamada paylaşılabiliyor | 🔧 iOS paylaşım menüsü kullanılıyor. |
| Bildirim izni reddedilince geri açılabiliyor | 🔧 Düğme iOS Ayarlar'ını açıyor, dönünce hatırlatıcı kendiliğinden kuruluyor. |
| ⏳ Akşam hatırlatıcısının gerçekten gelmesi, ana ekran kısayolu, puan penceresi | Yalnızca gerçek cihazda görülebilir. Puan penceresi TestFlight'ta görünmez, yalnızca App Store sürümünde çıkar. |

