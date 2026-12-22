# VET NOT — TAŞINABİLİR VİDEO ÜRETİM SKILL & KURULUM DOSYASI (v3.6.4)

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
  - **Görsel Hook**: İlk karede (`0.0s`) logo introsu veya statik boş ekran olmaz; doğrudan konuyu anlatan hareketli sahne, anlamlı bir ilk 3 sn görsel olayı ve ilk 4 kelimede belirti/davranış adını veren kısa kanca başlık kartıyla başlanır.
  - **Kapanış Standardı**: Kırmızı tıbbi haçlı **"NE ZAMAN VETERİNER?"** kartı ve klinik sahne korunur; ancak klinik bilgi ilk yarıya (`≤ min(18 sn, süre × %60)`) taşınır. Kapanıştaki kart `≤ 3 sn`'lik kısa özet/mühür + seri bağlantısı ("Bölüm #2 yarın") ve tek cümle abone hatırlatması olur (`vetEmergencies` ve `clinicalWarnings` kategorilerinde acil yönlendirme yine öncelikli CTA kalır). Yeni projelerde genel bilgilendirme notu üst sabit rozette (`disclaimerPosition: 'top'`) yer alır.

---

## 2. Altyazı & Tipografi Standardı (Varsayılan)

- **Varsayılan Görünüm (`outlined` — Kutusuz Kalın Konturlu · Örnek Video Standardı)**:
  - `subtitleAppearance`: `'outlined'` (arka plan kutusu/kapsülü ve ilerleme çubuğu yoktur)
  - `subtitleOutlineWidth`: `18` px (`10–26 px` arası Stüdyo panelinden ayarlanabilir)
  - `subtitleAnim`: `'karaoke'`
  - **Renkler**: Normal kelimeler `#FFFFFF`, konuşulan aktif kelime `#FACC15` altın sarısı (`1.068x` mikro vurgu) + `#14181F` yuvarlak dış kontur ve hafif alt gölge.
  - **Konum**: Alt güvenli alan üzerinde yeni projelerde (`channelDataRules: true`) tüm sahnelerde tutarlı **`y = 1300`** (klinik sahne dâhil konum atlaması yapılmaz; Stüdyo kaydırıcısı `1150–1400 px`); arşiv projelerde eski `y = 1515` (klinik bant sahnelerinde `y = 1390`) korunur. Alt `%20` (`y > 1536`) ve sağ aksiyon alanı (`x > 950`) boş bırakılır.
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

1. **Seslendirme Metni Kalite Kontrol Kuralı, Türkçe İmla & "Önce / Sonra" Onay Kapısı**:
   - Video için seslendirme metni hazırlanırken Türkçe yazım ve imla kurallarına eksiksiz uyulur; anlamsız, kopuk veya çeviri kokan cümle yapısı kesinlikle oluşturulmaz. Her video konusu verildiğinde seslendirme metni de doğrudan bu kurallara uygun şekilde yazılır.
   - Her seslendirme metni ElevenLabs'a gönderilmeden önce **"Önce / Sonra" kontrol tablosuyla** gösterilir; her cümle **okunabilirlik, dil bilgisi, anlam ve bilimsel doğruluk** açısından denetlenir.
   - Anlamsız kelime, imla/yazım hatası, kopuk cümle veya çeviri kokan ifade kalırsa **ses üretimi durdurulur** ve kullanıcıdan onay istenir.
   - Son metin ancak **kullanıcı onayladıktan sonra** **`ses üretime hazır`** olarak işaretlenir.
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
1) Format & Süre: 9:16 (1080x1920 @ 30 FPS), Canvas 2D Flat Vector Cartoon (#0B2F3A kontur, #0F766E turkuaz, #FFF8E6 krem, #FBBF24 altın vurgu). Yeni projelerde varsayılan 22-30 sn (44-60 kelime, sert üst sınır 36 sn; >36 sn için 2 parçalı seri).
2) Altyazı & Güvenli Alan: Kutusuz, #14181F kalın dış konturlu #FFFFFF metin ve aktif kelimede #FACC15 karaoke vurgusu; tüm sahnelerde tutarlı y = 1300 (1150-1400 px ayarlanabilir), alt %20 (y>1536) ve sağ aksiyon sütunu (x>950) boş, bilgilendirme notu üst rozette.
3) Anlatım & Karakterler: İlk 4 kelimede belirti/davranış + ilk 3 sn'de görsel olay; klinik bilgi en geç min(18 sn, %60); yorum sorusu <= 22 sn; son 2-3 sn seri bağlantısı + tek cümle abone hatırlatması. Tam vücut karakterler, bağlı IK kol.
4) Ses & MP4: Yüklenen ElevenLabs MP3 dosyası 1.0x hızında korunur, ffmpeg silencedetect (-34dB) ile sahneler senkronlanır, stereo müzik + Foley eklenip iki geçişli EBU R128 (-15.0 LUFS / -1.5 dBTP) ile H.264 MP4 dışa aktarılır.
5) İş Akışı Kuralları:
   - "yeni video konusu ..." veya herhangi bir video konusu verdiğimde Türkçe yazım ve imla kurallarına eksiksiz uyan, anlamsız/kopuk cümle yapısı içermeyen doğal Türkçe seslendirme metnini (22-30 sn, ~2.0 kelime/sn) yaz; kelime/imla/cümle kontrolü yapıp doğal son halini + sahne özetini + doğrulanacak iddiaları + 5 Shorts başlığını (<=60 krk) + tek A/B sabit yorum sorusunu ver.
   - Ses dosyasını yüklediğimde birebir okunan metne göre sahneleri oluştur, contact sheet görsel kontrolü yap, MP4 üret ve YouTube metadata ile teslim et.
```

---

## EK: Deneysel Şablon Anahtarı (v3.7-deneysel)

- Stüdyo üst çubuğundaki **`Şablon: Klasik | Deneysel`** anahtarı varsayılan olarak **`Klasik` (v3.6)** modundadır ve seçim proje bazlı saklanır.
- **Klasik modda** hiçbir `v3.7` deneysel kuralı çalışmaz, uyarı paneli gizlidir ve dışa aktarmalar **`_v36`** sonekiyle mevcut v3.6 davranışını birebir korur.
- **Deneysel modda** düzenlemeler ayrı `experimental_settings` içindeki **`Deneysel kopya`** üzerinde yapılır, **`Zaman Çizelgesi`** altında **`v3.7 kontrol`** uyarı paneli (yalnızca uyarır, dışa aktarmayı engellemez) açılır ve dışa aktarmalara **`_v37x`** soneki eklenir.
- **`Eski düzene dön`** butonu (onaylı) Klasik v3.6 sahnelerine döner ancak Deneysel kopyayı silmez; **`Deneysel kopyayı sil`** butonu yalnızca kopyayı temizler ve Klasik veriyi etkilemez.

---

## EK-B: Seslendirme Kapanış Paylaşım Çağrısı & Düzenlenebilir Taslak

- Her yeni seslendirme metninin sonunda videodaki evcil hayvanın türüne göre paylaşım çağrısı eklenir (ör. kedi videosu: *"Kedisi olan birine gönder!"*, köpek videosu: *"Köpeği olan birine gönder!"*).
- Seslendirme metni **`Seslendirme Kalite Kapısı`** alanında her zaman yeniden düzenlenebilir ve **`Son Değişikliği Kaydet`** ile proje bazlı taslak olarak saklanır (onay sıfırlanır).
- Kullanıcı onay vermeden önceki sürümler, ses dosyaları, zaman çizelgeleri veya arşiv videoları değiştirilmez.

---

## EK-C: Hızlı Test Formatı (25–35 sn) & Değer Odaklı Tek Etkileşim Hedefi

- Mevcut **35–48 sn** formatı korunur; buna ek olarak **25–35 sn** hızlı test formatı kullanılabilir:
  - **0–2 sn**: Merak uyandıran soru ve güçlü animasyon
  - **2–5 sn**: Beklenmedik bilgi veya merak boşluğu
  - **5–15 sn**: Bilimsel açıklama
  - **15–25 sn**: Görsel örnek ve davranışın anlamı
  - **25–32 sn**: Sorunun net cevabı
  - **32–35 sn**: Etkileşim veya abone çağrısı
- **"Beğenmeyi ve abone olmayı unutmayın"** kalıbı yerine izleyiciye net bir takip nedeni verilir ve **her videoda yalnızca tek bir temel etkileşim hedefi** (takip, yorum veya paylaşım) kullanılır:
  - *"Kedinizin size anlatmaya çalıştığı şeyleri öğrenmek için Vet Not'u takip edin."*
  - *"Dostunuzun sağlığı için bilmeniz gerekenleri Vet Not'ta keşfedin."*
  - *"Sizin kediniz de bunu yapıyor mu? Yorumlara yazın."*
  - *"Bunu kedisi olan bir arkadaşınıza gönderin."*


