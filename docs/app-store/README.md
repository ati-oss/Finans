# App Store sayfası

Bu klasör Filiz'in App Store sayfasını tutar. `metadata.json` metinleri, `ekran/` ekran görüntülerini içerir (Türkçe ve İngilizce, iPhone 6,9" ve iPad 13", 5'er tane).

**Otomatik yüklenenler:** GitHub → Actions → **Mağaza sayfası** → Run workflow. Bunlar App Store Connect'e yazılır:
- ad, alt başlık, gizlilik bağlantısı
- açıklama, tanıtım metni, anahtar kelimeler, destek ve tanıtım bağlantıları
- kategori (Finans)
- ekran görüntüleri

## App Store Connect'te elle yapılacaklar

Apple bunları programla değiştirmeye izin vermiyor.

1. **Uygulama Gizliliği** (App Privacy): Get Started → "No, we do not collect data from this app" → Publish. Filiz hiçbir veriyi cihazdan dışarı göndermez.
2. **Yaş derecelendirmesi** (Age Rating): bütün sorulara "None / No". Sonuç 4+ olmalı.
3. **Fiyat** (Pricing and Availability): Free, bütün ülkeler.
4. **Sürüm sayfası** (1.0 Prepare for Submission):
   - Build: + ile TestFlight'taki son build'i seç.
   - Copyright: `2026 Adın Soyadın`
   - App Review Information: adın, telefonun, e-postan. "Sign-in required" işaretini kaldır.
   - Notes: aşağıdaki metni yapıştır.
5. **Add for Review** → **Submit**.

## İnceleme notu (Notes kutusuna)

```
Filiz is a budgeting app for university students. No account or sign-in is needed: on first launch the user answers three questions (monthly allowance, the day it arrives, monthly savings goal) and the app is ready.

All data is stored only on the device. The app has no server and sends no user data anywhere.

Native features to try:
- Add an expense with the yellow + button (haptic feedback on save). After the first expense the app offers an evening reminder (local notification at 9 PM).
- Plan > Settings > Lock: set a PIN, then enable Face ID.
- Plan > Settings > Backup: saves a JSON backup via the iOS share sheet (e.g. Save to Files).
- Long-press the app icon for the "Add expense" quick action.
- Savings > Friends & IOUs: "Remind" opens the share sheet with a friendly message.

The app is available in Turkish and English (plus Spanish, Portuguese, Hindi and Indonesian); the language follows the device and can be changed in Plan > Settings.
```
