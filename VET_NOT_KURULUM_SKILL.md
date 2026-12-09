# VET NOT — TAŞINABİLİR VİDEO ÜRETİM SKILL & KURULUM DOSYASI (v3.6)

Bu dosya, **Vet Not** YouTube Shorts video üretim sistemini başka bir Google AI Studio hesabında veya yeni bir projede birebir aynı standartla kurmak ve çalıştırmak için hazırlanmıştır.

---

## 1. Kanal & Video Standardı (Değişmez Çekirdek)

- **Format**: YouTube Shorts `9:16` · `1080 × 1920` · `30 FPS` · Canvas 2D Flat Vector Cartoon
- **Stil & Renk Paleti**:
  - Koyu Çivit Kontur (`ink`): `#0B2F3A` (`4–5 px` tutarlı dış çizgi)
  - Turkuaz (`teal`): `#0F766E` / `#159A8C`
  - Açık Nane (`mint`): `#A7F3D0`
  - Krem Zemin (`cream`): `#FFF8E6`
  - Altın Sarısı Vurgu (`gold`): `#FBBF24`
  - Klinik Uyarı Kırmızısı (`red`): `#EF4444` / `#DC2626`
- **Karakter & Sahne Bütünlüğü Kuralları**:
  - **Tam Vücut Kuralı**: İnsana ait el/kol asla havada tek başına çizilmez; her insan karakter tam vücut (`drawAnimatedVetNotHuman`) olarak sahnede yer alır ve dokunma/okşama hareketi bağlı IK kol (`nearArmIK`) ile kedi/köpek hedefine ulaşır.
  - **Vektör İkon Kuralı**: Linux Skia/Cairo ortamında soluk veya eksik çıkabilecek emoji karakterleri yerine her zaman kenarlıklı düz vektör çizimler (ev, kemik, üçgen uyarı, tıbbi artı, şimşek vb.) kullanılır.
  - **Görsel Hook**: İlk karede (`0.0s`) logo introsu veya statik boş ekran olmaz; doğrudan konuyu anlatan hareketli sahne ve kısa kanca başlık kartıyla başlanır.
  - **Kapanış Standardı**: Son sahnede Vet Not kliniği, kırmızı tıbbi haçlı **"NE ZAMAN VETERİNER?"** kartı, veteriner hekim + sakin hayvan ve alt kısımda genel bilgilendirme uyarı bandı yer alır.

---

## 2. Altyazı & Tipografi Standardı (Varsayılan)

- **Varsayılan Görünüm (`outlined` — Kutusuz Kalın Konturlu · Örnek Video Standardı)**:
  - `subtitleAppearance`: `'outlined'` (arka plan kutusu/kapsülü ve ilerleme çubuğu yoktur)
  - `subtitleOutlineWidth`: `18` px (`10–26 px` arası Stüdyo panelinden ayarlanabilir)
  - `subtitleAnim`: `'karaoke'`
  - **Renkler**: Normal kelimeler `#FFFFFF`, konuşulan aktif kelime `#FACC15` altın sarısı (`1.068x` mikro vurgu) + `#14181F` yuvarlak dış kontur ve hafif alt gölge.
  - **Konum**: Alt güvenli alan üzerinde `y = 1515` (son klinik uyarı bandı sahnelerinde `y = 1390`).
- **Alternatif Mod (`capsule`)**: Stüdyodaki *Video Yazı Formatı* panelinden tek tıkla klasik *Vet Not Kapsül* görünümüne geçiş yapılabilir.

---

## 3. Ses, Senkron & Mastering Standardı

- **Ses Hızı**: Yüklenen orijinal ElevenLabs (Zuhal - Turkish Narrator) MP3 dosyası **KESİNLİKLE `1.0x` orijinal hızında** korunur; hızlandırma veya yavaşlatma yapılmaz.
- **Metin-Ses Uyumu**: Altyazı ve zamanlama, yüklenen MP3 dosyasında okunan kelimelerle **kelime kelime birebir** eşleşir.
- **Zamanlama Ölçümü**: `ffprobe` ile tam süre ölçülür; `ffmpeg silencedetect=noise=-34dB:d=0.14` ile gerçek cümle arası boşlukların orta noktaları sahne ve cümle geçiş sınırı olarak alınır.
- **Miks & Mastering**:
  - Deterministik stereo arka plan müziği (`curious`, `warm`, `scientific`, `clinical` vb.) + yumuşak Foley ses efektleri seslendirme altına otomatik ducking ile yerleştirilir.
  - İki geçişli EBU R128 loudness mastering ile çıkış **`-15.0 LUFS`** ve **`≤ -1.5 dBTP`** seviyesine sabitlenir.
  - MP4 kodlama: `1080×1920 @ 30fps`, `libx264` (`crf 20`, `yuv420p`), `aac 192k 48kHz`, `+faststart`.

---

## 4. Zorunlu Üretim & Kalite Kontrol Kuralları

1. **Seslendirme Metni Kalite Kontrol Kuralı**:
   - Yeni konu verildiğinde yazılan Türkçe seslendirme metni **yayınlanmadan önce cümle cümle ve kelime kelime kontrol edilir**.
   - Anlamsız kelimeler, çeviri kokan kalıplar, gereksiz tekrarlar ve kulağa yapay gelen cümleler düzeltilir; kullanıcıya yalnızca akıcı, doğal ve bilimsel olarak doğru **son metin** sunulur.
2. **Bilimsel Doğruluk & Antropomorfizm Yasağı**:
   - İzlenme uğruna abartılı kesinlik (`%100`, `kesinlikle`) veya yanlış insani niyet yüklemeleri (`intikam`, `inat`, `özür diliyor` gibi gerçek dışı iddialar) kullanılmaz.
3. **Görsel Doğrulama Zorunluluğu**:
   - MP4 üretildikten sonra 12 karelik gerçek Skia contact sheet (`*-contact-sheet.png`) oluşturulup tüm kareler gözle kontrol edilir (taşan metin, kayıp ikon, havada kalan uzuv, kare kayması kalmamalıdır).
4. **Zorunlu YouTube Shorts Metadata**:
   - Her video teslimatının sonunda kopyala-yapıştır hazır **Önerilen Başlık, 3 Alternatif Başlık, Açıklama ve Hashtag'ler** mutlaka yazılır.

---

## 5. Başka Hesapta Sıfırdan Başlatma Promptu (Kopyala-Yapıştır)

Yeni bir Google AI Studio Build sohbetinde sıfırdan kurulum yapacaksanız aşağıdaki metni ilk mesaj olarak yapıştırabilirsiniz:

```text
Bu projede "Vet Not" YouTube Shorts animasyon stüdyosunu kur ve tüm gelecek video üretimlerini aşağıdaki kurallara göre yap:
1) Format: 9:16 (1080x1920 @ 30 FPS), Canvas 2D Flat Vector Cartoon (#0B2F3A kontur, #0F766E turkuaz, #FFF8E6 krem, #FBBF24 altın vurgu).
2) Altyazı (Varsayılan): Kutusuz, #14181F kalın dış konturlu (18 px, 10-26 px ayarlanabilir) #FFFFFF metin ve konuşulan aktif kelimede #FACC15 altın sarısı karaoke vurgusu; panelde Kapsül modu seçimi de olsun.
3) Karakterler: Tam vücut çizilir, asla havada tek başına el/kol bırakılmaz; dokunma hareketleri bağlı IK kol ile yapılır.
4) Ses & MP4: Yüklenen ElevenLabs MP3 dosyası 1.0x hızında korunur, ffmpeg silencedetect (-34dB) ile sahneler senkronlanır, stereo müzik + Foley eklenip iki geçişli EBU R128 (-15.0 LUFS / -1.5 dBTP) ile H.264 MP4 dışa aktarılır.
5) İş Akışı Kuralları:
   - "yeni video konusu ..." dediğimde Türkçe seslendirme metnini yaz, kelime/cümle kontrolü yapıp doğal son halini + sahne özetini + YouTube Shorts başlık/açıklama/hashtag'lerini ver.
   - Ses dosyasını yüklediğimde birebir okunan metne göre sahneleri oluştur, contact sheet görsel kontrolü yap, MP4 üret ve YouTube metadata ile teslim et.
```
