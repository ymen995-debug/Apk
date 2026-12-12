# Yankı: cevabı telefonda üreten Türkçe sesli asistan

## Telefondan APK alma (bilgisayar gerekmez)
1. GitHub'da yeni bir depo aç.
2. `yanki.zip` dosyasını depoya olduğu gibi yükle (Add file > Upload files).
3. Add file > Create new file; ad: `.github/workflows/apk.yml`; içine `apk.yml` içeriğini yapıştır.
4. Actions > Yanki APK > Run workflow.
5. İş bitince `yanki-apk` dosyasını indir, açıp APK'yı kur ("Bilinmeyen kaynaklar" izni gerekir).

## İlk kullanım
Bir model indir (470-806 MB, Wi-Fi). Ses için Android ayarlarında Türkçe metin okuma verisi kurulu olmalı.

## Komut örnekleri (model beklemeden)
saat kaç · bugün günlerden ne · sabah 7 buçukta alarm kur · 10 dakikalık zamanlayıcı kur ·
Google'da hava durumu ara · YouTube'da kedi videoları aç · Spotify'da Barış Manço çal ·
Kadıköy için yol tarifi ver · not al: süt al · notlarımı oku · bunu hatırla: adım Ali ·
12 çarpı 5 kaç · tekrar et · dur · her şeyi unut

## Gereksinim ve sınırlar
- 64 bit (arm64) Android.
- Küçük modeller yanlış bilgi verebilir.
- Ses tanıma Android'in servisini kullanır. Google servisi olmayan cihazda klavye kullan.
- Arama, harita, Spotify ve YouTube komutları internete çıkar.
