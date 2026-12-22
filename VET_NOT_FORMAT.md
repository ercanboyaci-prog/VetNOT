# VET NOT — RESMİ VİDEO ÜRETİM STANDARDI (v3.6.4)
## Viral Content, Storytelling & Shorts Channel Data Optimization

- **Aktif Sürüm**: `v3.6.4` (v3.0–v3.6.3.1 ile tam geriye dönük uyumlu)
- **Kanal Kimliği**: Veterinerlik bilim iletişimi (birincil hedef kitle: genel evcil hayvan sahipleri; bilimsel doğruluk asla izlenme uğruna feda edilmez).
- **Format**: YouTube Shorts `9:16` · `1080 × 1920` · `30 FPS` · Canvas 2D Flat Vector Cartoon
- **Süre Hedefi**: Yeni projelerde (`channelDataRules: true`) varsayılan `22–30 sn`, sert üst sınır `36 sn` (`> 36 sn` senaryolar için otomatik uyarı ve **"2 parçalı seri"** önerisi verilir). Arşiv projelerde (`channelDataRules: false`) eski `35–42 sn` (maks. `48 sn`) kuralı korunur. Orijinal ElevenLabs ses hızı **ASLA** değiştirilmez (`playbackRate = 1.0`).
- **Dış Varlık Kuralı**: Dış görsel, dış font veya telif durumu belirsiz dış ses dosyası kullanılmaz. Tek dosya offline HTML çıktısı zorunludur.

---

## 1. Korunan Çekirdek Sistemler (v3.0–v3.5)
- **Marka Paleti (`brandPalette.ts`)**: `#0B2F3A`, `#0F766E`, `#A7F3D0`, `#FFF8E6`, `#FBBF24`, `#EF4444`, `#93C5FD`, `#64748B`, `#159A8C`, `#67B7B0`.
- **Görsel & Rig (`visualStyleEngine.ts`, `motionEngine.ts`, `interactionPhysics.ts`, `environmentAssets.ts`, `brandIcons.ts`, `scientificGraphics.ts`, `cameraEngine.ts`)**: Merkezi `#0B2F3A` kontur sistemi, sol-üst aydınlatma, eklem tabanlı kedi/insan/veteriner rigleri, Interaction Anchors, 5 aşamalı Contact Constraint, `DynamicLayerQueue`, `Dynamic Safe Zone`, 15 ikon, 15 motion grafik, 10 anatomik yapı.
- **Ses, Senkron & Altyazı (`masterTimelineEngine.ts`, `alignmentEngine.ts`, `audioMixingEngine.ts`, `turkishTextNormalizer.ts`, `subtitleEngine.ts`, `standaloneBuilder.ts`)**: 11 kanallı deterministik `MasterTimeline`, 5 seviyeli Alignment Fallback Hierarchy, 15 Foley kategorisi, 8 müzik atmosferi, 5 kanallı miks (`-14 ile -16 LUFS`, `≤ -1.0 dBTP`). Altyazı motoru iki görünüm modunu destekler: **Kalın Kontur (`outlined` — varsayılan)**: kutusuz `#FFFFFF` metin + aktif kelimede `#FACC15` altın sarısı mikro vurgu (`1.068x`) + `#14181F` yuvarlak dış kontur (`10–26 px`, varsayılan `18 px`, `karaoke` modu); **Vet Not Kapsül (`capsule`)**: klasik koyu arka plan kapsülü ve `semanticKinetic` / `karaoke` / `reveal` / `static` modları. Tüm yazı/altyazı ayarları Stüdyo ve tek-dosya offline HTML çıktısında birebir senkron çalışır.
- **Korunan Dürüstlük Notu**: Gerçek ElevenLabs kelime alignment veya yerel ASR olmadan kelime zamanlaması `estimated_sentence_alignment` olarak raporlanır; tarayıcı otomasyonu yoksa `NOT_TESTED` yazılır.

---

## 2. v3.6 İçerik Zekâsı, Hikâye Anlatımı & İzleyici Tutma Sistemi

### 2.1 İçerik Kategorileri (`contentIntelligenceEngine.ts`)
13 kategori (`catBehavior`, `dogBehavior`, `surprisingTraits`, `petHealth`, `mythsVsFacts`, `anatomy`, `physiology`, `senses`, `nutrition`, `welfare`, `clinicalWarnings`, `vetEmergencies`, `humanAnimalBond`). Her kategori kendi ton, tempo, müzik atmosferi, loop izni ve CTA önceliğine sahiptir. Acil/klinik videolar asla eğlence formatında üretilmez.

### 2.2 Konu Değerlendirme & Hedef Kitle Dili (`contentIntelligenceEngine.ts`)
- **Topic Intelligence**: 11 ölçüt üzerinden `0–100` **tahmini editoryal değerlendirme puanı** (`isRealTrendData: false` — gerçek viral olasılık değildir).
- **Audience Language**: Kısa günlük Türkçe cümleler; akademik jargon, AI kalıp girişleri, abartılı kesinlik (`kesinlikle`, `%100`) ve yanlış antropomorfizm (`intikam`, `inat`) tespiti.

### 2.3 Hook, Hikâye, Visual Beat & Pattern Interrupt (`storytellingEngine.ts`)
- **Hook Generation**: 10 arketip; her konu için en az **7 puanlı alternatif** (7 ölçüt) + gerekçeli seçim.
- **Visual Hook Director**: İlk karede logo introsu/statik başlık yok; ses kapalıyken bile anlaşılır görsel olay.
- **Storytelling & Information Density**: 8 adımlı anlatım akışı; 1 ana soru + 2–3 temel açıklama + 1 net payoff + kısa klinik uyarı.
- **Visual Beat Engine**: 12 beat türü; ortalama `2–4 sn` içinde anlamlı görsel gelişme (katı kesme zorunluluğu değildir).
- **Pattern Interrupt Engine**: 9 kontrollü yöntem (rastgele zoom, ekran sallama, yanıp sönen grafik yasaktır).
- **Payoff, Natural Loop & CTA**: Başlangıç sorusuna net bilimsel cevap; 6 loop türü (uygun olmayan videolarda normal kapanış); 5 CTA türü (acil durumlarda klinik yönlendirme öncelikli).
- **Metadata Engine**: 5 YouTube Shorts başlığı, 3 açılış alternatifi, kısa açıklama, ilgili hashtag'ler, anahtar kelimeler, sabit yorum, ilk kare metni, kapak karesi zaman noktası.

### 2.4 Editoryal Puan & Bilimsel Güvenlik Kapısı (§19 & §21)
- **100 Puanlık Editoryal Skor**: Hook (20), Hedef kitle (15), Hikâye (15), Görsel anlatım (15), Bilimsel açıklık (15), Payoff (10), Paylaşılabilirlik (5), Kapanış/loop (5). **Gerçek YouTube izleyici tutma oranı değildir.**
- **Scientific Content Guard**: Kaynak doğrulaması olmayan iddialar `NEEDS_VERIFICATION` veya `UNVERIFIED` işaretlenir; kaynak/DOI asla uydurulmaz. Yüksek editoryal puan alsa bile güvenlik kapısını geçmeyen veya yeni seslendirmesi olmayan senaryo **`publishReady: false`** kalır.

### 2.5 YouTube Analytics Geri Bildirim Şeması (§20)
19 alanlı resmi içe aktarma şeması (`public/analytics-import-template.csv`, CSV & JSON destekli). Gerçek veri yokken sahte metrik üretilmez; farklı ölçüm pencereleri ve düşük örneklem (`< 10` video) için otomatik uyarı verilir.

### 2.6 Stüdyo Arayüzü (`src/App.tsx`, `src/components/ContentManagementPanel.tsx`)
- **Video Yazı Formatı & Altyazı Paneli**: `Altyazı Görünümü` seçici (`Kalın Kontur (Kutusuz · Örnek Video)` ↔ `Vet Not Kapsül`), `Siyah Kontur Kalınlığı` kaydırıcısı (`10–26 px`, varsayılan `18 px`), `Altyazı Dikey Konum` kaydırıcısı (`1150–1400 px`, `subtitleY` tanımlı değilse yeni projelerde `1300 px`), `Altyazı Animasyonu` (`Karaoke (Sarı Kelime)` / `Anlamsal Kinetik` / `Satır Satır` / `Sabit`), yazı tipi/büyüklük/harf durumu kontrolleri ve canlı proje seçici.
- **İçerik Yönetimi Sekmesi**: Konu, kategori, hedef süre, `channelDataRules` bayrağı, seri/bölüm bağlantısı, hook seçimi, senaryo + canlı süre & kelime/sn tahmini, sahne planı, zaman kapıları & Shorts metadata kontrolü, bilimsel kaynak durumu + `Doğrulanacak iddialar`, zaman sınırlı kanal öncelik hipotezi ve Analytics CSV/JSON içe aktarma araçları (tümü kullanıcı tarafından düzenlenebilir).

### 2.7 Kanal Verisi Optimizasyonu (v3.6.4 — `channelDataRules`)
- **Geriye Dönük Koruma**: Yeni kurallar `channelDataRules` bayrağıyla ayrıştırılır (yeni plan/projelerde `true`, arşiv projelerde `false`). Çekirdek karakter (`src/characters/**`), `1.0x` ses hızı, `-15.0 LUFS / -1.5 dBTP` mastering ve regresyon çıktıları değişmez.
- **Kelime Bütçesi & Tempo**: Projedeki 19 Zuhal ses kaydından ölçülen ortalama konuşma hızı **`2.105 kelime/sn`** (`1500 kelime / 712.51 sn`); ölçüm yoksa güvenli varsayılan **`2.0 kelime/sn`** (`22–30 sn ≈ 44–60 kelime`). Sahne süresi önerilen `3–6 sn`, sert alt sınır `1.5 sn`; kart metni `≤ 6 kelime` ve seslendirmeyi birebir tekrar etmez.
- **Anlatım Zaman Kapıları**: Hook `0–3 sn` (ilk 4 kelimede belirti/davranış + ilk 3 sn'de anlamlı görsel olay); kritik klinik bilgi ("ne zaman veteriner?") en geç `min(18 sn, süre × %60)`; yorum çağrısı en geç `22 sn`; son `2–3 sn` seri bağlantısı + tek cümle abone hatırlatması. Uzun sebep listeleri tek videoya sıkıştırılmaz; 2. bölüm özeti üretilir.
- **Güvenli Alan & Bilgilendirme Konumu**: Alt `%20` (`y > 1536`) ve sağ aksiyon sütunu (`x > 950`, `SHORTS_SAFE_AREA.youtubeActionColumnX = 936`) boş bırakılır. Yeni projelerde altyazı varsayılanı tüm sahnelerde tutarlı `y = 1300` (klinik sahne dâhil zıplama yok) ve genel bilgilendirme notu `disclaimerPosition: 'top'` üst rozettedir.
- **Shorts Metadata & Türkçe Guard**: 5 başlık (`≤ 60 krk`, `"!"` merak/uyarı + arama S&C başlığı, `"bunu/bu belirtiyi"` yasak, `≤ 1` hashtag), son 3 gün konu çakışma uyarısı, sabit yorumda tek somut A/B veya evet/hayır sorusu, kaynak doğrulanmamış sayısal/klinik ifadelerde otomatik `NEEDS_VERIFICATION` listesi ve Türkçe imla/terim uyarısı.
- **Zaman Sınırlı Öncelik & Uyarı Katmanı**: Kategori ağırlıkları (`catBehavior: 1.25`, `humanAnimalBond: 1.2`, `nutrition: 1.15`, `dogBehavior: 0.85`, kapsam dışı: `child_videos`, `animal_sound_compilation`) `isRealTrendData: false` ve `expiresAt: 2027-01-16` ile sınırlandırılır. QC raporundaki `channelDataChecks` **yalnızca uyarı katmanıdır**; `readyForRender` kapısını ve 15 temel kontrolü değiştirmez.

---

## 3. Üretim Komutları & Aktif Video Çıktıları
- `npm run dev` — Geliştirme stüdyosu (`http://localhost:3000`)
- `npm run lint` — `tsc --noEmit`
- `npm run build` — Vite üretim derlemesi
- `npm run build:html -- --id=catZoomies` — Tek dosya offline HTML çıktısı + QC raporu (`--id=<projectId>` tüm projeler için desteklenir)
- **Aktif V3.6 Video Üretim Betikleri (Video 3–6)**:
  - `npx tsx scripts/render-dog-disease-video.ts` — Video 3 (`dogDisease`, `39.10 sn`, `public/vet-not-kopeginiz-hastaliklari-koklayabilir-mi.mp4`, `-15.0 LUFS`)
  - `npx tsx scripts/render-cat-night-watch-video.ts` — Video 4 (`catNightWatch`, `43.27 sn`, `public/vet-not-kediniz-neden-karanlikta-size-bakiyor.mp4`, `-15.0 LUFS`)
  - `npx tsx scripts/render-dog-poop-watch-video.ts` — Video 5 (`dogPoopWatch`, `37.90 sn`, `public/vet-not-kopeginiz-tuvaletini-yaparken-neden-size-bakiyor.mp4`, `-15.0 LUFS`)
  - `npx tsx scripts/render-cat-zoomies-video.ts` — Video 6 (`catZoomies`, `23.67 sn`, `public/vet-not-kediniz-gece-3te-neden-kosuyor.mp4`, `-15.0 LUFS`)
  - **Taslak Hazır (Video 7)**: `catMilkMyth` (*Kediler Süt İçer Diye Biliyorsanız Yanılıyorsunuz!*) — seslendirme metni `public/cat-milk-myth-v36-script.txt` (ses kaydı bekleniyor).
- **Korunan Regresyon & Karakter Prototipi Betikleri**:
  - `npx tsx scripts/render-v35-regression.ts --mp4` — Referans 47.57 sn MP4 & ses mastering (`bathroom-v35-final.mp4`)
  - `npx tsx scripts/generate-v36-artifacts.ts` — Tüm v3.6 JSON, script, CSV şablon ve storyboard contact sheet çıktıları
  - `npx tsx scripts/render-v361-artifacts.ts` — Tüm v3.6.1 karakter dönüş/ifade sayfaları, referans karşılaştırması, 20 sn sessiz demo MP4 (`vetnot-v361-character-demo.mp4`), `bathroom-v361-final.mp4` ve 4 JSON denetim raporu (`--sheets-only` ile yalnızca PNG sayfaları)
  - `npx tsx scripts/render-v362-artifacts.ts` — V3.6.2 organik karakter kabul sayfaları (5 karakter + referans & anatomi karşılaştırma), 22 sn sessiz animasyon demo MP4 (`v362-character-demo.mp4`) ve 3 JSON denetim raporu (`bathroom` videosunu yeniden render etmez)

---

## 4. V3.6.1 Referans Tabanlı Karakter Kimliği ve Animasyon Standardı

- **Render Yaklaşımı**: Canvas 2D stilize **2.5D Bézier vektör + katmanlı degrade gölgelendirme** (gerçek 3D mesh render değildir). Statik referans PNG'leri video karelerine yapıştırılmaz.
- **Kilitli Referans Kaynakları** (`assets/character-references/`): `cat-01.png`, `dog-01.png`, `veterinarian-female-01.png`, `pet-owners-01.png`.
- **5 Kalıcı Karakter (`src/characters/registry/characterRegistry.ts`, `consistencyLocked: true`)**:
  1. `VETNOT_CAT_01` — Gri tekir kedi (`#8A94A6` / `#576070`), beyaz burun/göğüs/pati (`#F5F7FA`), sarı-yeşil 10 katmanlı göz (`#A3D977`), turkuaz tasma (`#0F766E`) + altın pati madalyon (`#FBBF24`), 12 ifade (Feline Grimace Scale `discomfort` dâhil), 26 animasyon, 15 anchor.
  2. `VETNOT_DOG_01` — Mavi-gri/krem köpek (`#858FA8` / `#F9F0DF`), mercan kulak içi (`#F49B8C`), çift görünüm modu: **`naturalQuadruped` (varsayılan)** ve `anthropomorphicMascot` (opsiyonel yeşil kazak + ampul amblem + kareli şort), 12 ifade, duyguya duyarlı kuyruk dili, 25 animasyon, 15 anchor.
  3. `VETNOT_VET_FEMALE_01` — Kadın veteriner hekim (yüksek topuz + turkuaz toka, beyaz önlük + kol pati logosu, V yaka turkuaz scrubs, stetoskop), 11 ifade, 26 animasyon, 13 anchor.
  4. `VETNOT_OWNER_FEMALE_01` — Kadın evcil hayvan sahibi (yüksek topuz + arka bukle, altın halka küpe, krem-petrol çizgili kazak, kıvrık paça kot), 11 ifade, 23 animasyon, 13 anchor.
  5. `VETNOT_OWNER_MALE_01` — Erkek evcil hayvan sahibi (dağınık kahverengi saç, hafif sakal, açık petrol kapüşonlu + beyaz tişört, sol bilekte akıllı saat, bej kargo pantolon), 11 ifade, 23 animasyon, 13 anchor.
- **6 Görünüm Açısı**: `front`, `frontThreeQuarter`, `sideLeft`, `sideRight`, `rearThreeQuarter`, `back`.
- **Geriye Dönük Koruma**: `setUseV361Characters(enabled)` bayrağı varsayılan olarak **`false`**'tur; eski arşiv videoları (`urinary`, `bathroom-v35-final.mp4`, `dogDisease`) değiştirilmez. Stüdyoda **Karakterler** sekmesi üzerinden canlı önizleme, referans karşılaştırma ve isteğe bağlı banyo önizleme geçişi sunulur.

---

## 5. V3.6.2 Organik Karakter Geometrisi ve Yeniden İnşa Standardı

- **Yeni Modüller (`src/characters/geometry/`)**: `characterGeometryEngine.ts`, `organicLimbRenderer.ts`, `humanAnatomyGeometry.ts`, `animalAnatomyGeometry.ts`, `characterProportionValidator.ts`.
- **Temel Anatomik İyileştirmeler**: Çubuk kol/bacak, dikdörtgen gövde, daire el, ince yan profil ve kopuk boyun yapıları kaldırıldı. Çok segmentli S-eğrisi omurga zarfları, bağımsız tam derinlikli insan yan profili, entegre boyun-trapezius köprüsü, eklem bükülmesine duyarlı konik uzuvlar, **9 pozlu anatomik el sistemi**, kedi/köpek için 3 eklemli **digitigrade** uzuvlar, köpek uzun sarkık damla kulaklar ve öne uzanan krem burun eklendi.
- **Teknik Sınır & Onay Kapısı**: Canvas 2D prosedürel vektör yaklaşımı korunmuştur (gerçek 3D mesh değildir). Kullanıcı karakter görsel onayını verene kadar `bathroom` videosu yeniden render edilmez ve `V3.7` başlatılmaz.

---

## 6. V3.6.3 Hibrit Sprite Rig & 2D Mesh Deformation (Prototip)

- **Komutlar**:
  - `npx tsx scripts/build-v363-atlases.ts` — Şeffaf PNG sprite atlasları (`v363-cat-sprite-atlas.png`, `v363-owner-sprite-atlas.png`), rig manifestleri (`v363-cat-rig.json`, `v363-owner-rig.json`) ve `v363-missing-assets.json`.
  - `npx tsx scripts/render-v363-prototype.ts` — Referans/V3.6.2/V3.6.3 karşılaştırma, kabul/temas sayfası, 16 sn demo MP4 (`v363-prototype-demo.mp4`), fiziksel temas ve performans denetim JSON'ları.
- **Mimari (`src/characters/spriteRig/`)**: Mevcut Canvas 2D motoru üzerinde **üçgen tabanlı affine texture mapping** (`meshDeformationEngine.ts`), hiyerarşik FK + analitik 2-kemikli IK + **tam vücut temas çözücü** (`skeletalRigEngine.ts`, kol uzatmadan kök adımı + diz bükme + omurga eğme ile `≤ 5 px` yakın / `≤ 10 px` genel sapma), doku önbelleği (`spriteAssetManager.ts`) ve hibrit çok-açılı/ifadeli render (`hybridCharacterRenderer.ts`).
- **Prototip Kapsamı & Durma Kapısı (§13 & §16)**: Yalnızca **`VETNOT_CAT_01`** ve **`VETNOT_OWNER_FEMALE_01`** üretilmiştir. Eksik açılar (`owner` arka / 3-4 arka) yatay sıkıştırma ile taklit edilmez, `NOT_READY` raporlanır. Kullanıcı görsel onayı olmadan diğer 3 karaktere geçilmez, `bathroom` videosu yeniden render edilmez ve `V3.7` başlatılmaz.

---

## 7. V3.6.3.1 Organic Skinning, Seamless Joints & Natural Character Animation

- **Komutlar**:
  - `npx tsx scripts/build-v3631-atlases.ts` — Dikişsiz soketli atlaslar (`v3631-cat-sprite-atlas.png`, `v3631-owner-sprite-atlas.png`) ve rig manifestleri (`v3631-cat-rig.json`, `v3631-owner-rig.json`).
  - `npx tsx scripts/render-v3631-artifacts.ts` — 6 yakın çekim/denetim PNG'si, 30 sn sessiz demo MP4 (`v3631-character-demo.mp4`, `1080×1920 @ 30fps`, 900 kare, 6×5 sn blok) ve 4 JSON denetim raporu (`v3631-animation-audit.json`, `v3631-contact-audit.json`, `v3631-performance-audit.json`, `v3631-missing-assets.json`).
- **Yeni Modüller (`src/characters/spriteRig/`)**: `locomotionEngine.ts` (kedi 4 vuruşlu lateral yürüyüş `RH→RF→LH→LF` + insan 6 fazlı çift-destekli yürüyüş), `poseTransitionEngine.ts` (C2 `smootherstep01`, 8 geçişte sabit ölçek ve zemin teması), `catFacialRig.ts` (kilitli kafa tabanı + bağımsız kulaklar, 10 katmanlı sarı-yeşil göz/bakış/göz kırpma, bıyık, burun ve ağız; 8 ifade, Feline Grimace Scale `discomfort` dâhil), `seamlessJointRenderer.ts` (tek canlı hareketli turkuaz tasma + sallanan altın pati madalyon, referans oranlı insan boynu, soket-yumuşatmalı kol/bacak bağlantıları ve petrol manşete oturan **8 pozlu el kütüphanesi**).
- **Doğrulama & §19 Durma Kapısı**: Temas denetimi gerçek render edilmiş `1080×1920` RGBA piksel yüzey mesafesiyle yapılır. Yalnızca `VETNOT_CAT_01` ve `VETNOT_OWNER_FEMALE_01` güncellenmiştir; diğer 3 karakter (`VETNOT_DOG_01`, `VETNOT_VET_FEMALE_01`, `VETNOT_OWNER_MALE_01`), `bathroom` yeniden render'ı ve `V3.7` kullanıcı görsel onayına kadar bekletilir.

---

## 8. Kalıcı Üretim & Seslendirme Metni Kuralları (Kullanıcı Onaylı)

1. **Seslendirme Metni Kalite Kontrol Kuralı, Türkçe İmla & "Önce / Sonra" Onay Kapısı (Zorunlu)**:
   - **Türkçe Yazım ve İmla Kurallarına Tam Uyum**: Video için seslendirme metni hazırlanırken TDK Türkçe yazım ve imla kurallarına eksiksiz uyulur (`ya da`, `her şey`, `bir şey`, `hiçbir`, `birçok`, `birkaç`, `yalnız`, `yanlış`, `gözyaşı`, `de/da`/`ki`/`mi` yazımı, noktalama ve büyük/küçük harf uyumu).
   - **Anlamlı ve Akıcı Cümle Yapısı**: Anlamsız, kopuk, özne-yüklem uyumsuz, tekrar eden veya çeviri kokan cümle yapısı **asla** oluşturulmaz.
   - **Konu Verildiğinde Otomatik Uygulama**: Yeni bir video konusu verildiğinde sahne planı ve metadata ile birlikte seslendirme metni de mutlaka bu Türkçe yazım, imla ve anlamlı cümle kurallarına göre yazılır.
   - Her yeni seslendirme metni ElevenLabs'a gönderilmeden önce mutlaka **"Önce / Sonra" kontrol tablosuyla** (`src/script/scriptGate.ts`) sunulur; her cümle **okunabilirlik, dil bilgisi, anlam ve bilimsel doğruluk** açısından tek tek denetlenir.
   - Anlamsız kelime, kopuk cümle, yazım/imla hatası, tekrar veya çeviri kokan ifade tespit edilirse **ses üretimi durdurulur** (`Ses Üret` pasif kalır) ve kullanıcıdan onay istenir.
   - Son metin ancak **kullanıcı `approveScript()` ile onayladıktan sonra** **`ses üretime hazır`** olarak işaretlenir.
2. **Aktif Video Standardı**:
   - Tüm yeni video üretimleri **Video 3 (`dogDisease` — V3.6 Canvas 2D)** standardına göre yapılır (`1080×1920`, `30 FPS`, dokunulmamış **`1.0x`** orijinal ElevenLabs ses hızı, `-15.0 LUFS / -1.5 dBTP` iki geçişli mastering).
3. **YouTube Shorts Metadata Kuralı (Zorunlu)**:
   - Her video teslimatının sonunda kopyala-yapıştır hazır **YouTube Başlık (ve alternatifler), Açıklama ve Hashtag'ler** mutlaka yazılır.
4. **Varsayılan Altyazı & Panel Standardı (Kullanıcı Onaylı)**:
   - Yeni üretilen tüm videolarda kutusuz, kalın siyah/koyu (`#14181F`) konturlu beyaz (`#FFFFFF`) altyazı ve konuşulan aktif kelimede altın sarısı (`#FACC15`) karaoke vurgusu (`subtitleAppearance: 'outlined'`, `subtitleOutlineWidth: 18`, `subtitleAnim: 'karaoke'`) varsayılan olarak uygulanır; Stüdyodaki *Video Yazı Formatı* bölümünden kontur kalınlığı (`10–26 px`) ve `Vet Not Kapsül` (`capsule`) görünümü isteğe bağlı değiştirilebilir.


---

## EK-A: v3.7-deneysel (İsteğe Bağlı Katman)

> **Not**: Resmi standart **`v3.6` (Klasik)** olarak kalır. `v3.7-deneysel` katmanı tamamen isteğe bağlıdır; **Klasik** seçiliyken hiçbir deneysel kural çalışmaz, hiçbir uyarı görünmez ve önizleme/dışa aktarma çıktısı v3.6 ile birebir aynı kalır.

### A.1 Geri Dönüş & Veri İzolasyonu Mekanizması
- **Anlık Yedek (`v3.6-yedek`)**: Değişiklik öncesi proje çekirdeği `snapshots/v3.6-yedek` altında saklanır.
- **Üst Çubuk Anahtarı (`Şablon: Klasik | Deneysel`)**: Varsayılan **`Klasik`**'tir. Seçim proje/video bazlı `experimental_settings` içinde saklanır.
- **Deneysel Kopya**: Deneysel moda geçilip düzenleme yapıldığında orijinal Klasik sahneler silinmez veya üzerine yazılmaz; değişiklikler ayrı bir **`Deneysel kopya`** üzerinde tutulur.
- **Eski Düzene Dön**: Onay penceresiyle Deneysel modu kapatır ve videoyu orijinal Klasik sahnelerine döndürür; oluşturulan **Deneysel kopyayı silmez** (isteyen tekrar açabilir).
- **Deneysel Kopyayı Sil**: Yalnızca seçili videonun `Deneysel kopya` verisini siler; Klasik veriye dokunmaz.
- **Dosya Adı Sonekleri**: Dışa aktarılan MP4/HTML/PNG dosya adlarına Klasik modda **`_v36`**, Deneysel modda **`_v37x`** soneki eklenir.

### A.2 Deneysel Kurallar (Yalnızca Uyarı · Dışa Aktarmayı Engellemez)
Zaman Çizelgesi altında **`v3.7 kontrol`** panelinde her kural için `✓` / `⚠` durumu ve ihlal saniyesi gösterilir; kullanıcı her kuralı tek tek açıp kapatabilir:
1. **Süre**: Hedef `19–21 sn`; `25 sn`'yi aşarsa uyarı verir.
2. **Sahne Ritmi**: Ekranda her `≤ 2,5 sn`'de görsel değişim (zoom, kesim, karakter pozu); aynı görsel `> 2,5 sn` statik kalırsa uyarır.
3. **Bir Sahne = Bir Fikir**: Kart/bilgi paneli başına en fazla `3 kelime` etiket ve `1080` genişlikte en az `48 px` yazı boyutu.
4. **Kanca (`0–2,5 sn`)**: Tek satır başlık `≥ 110 px`; üst etiket ve tekrar eden ikinci kart yok; en güçlü bilgi ilk `2 sn` içinde verilir.
5. **Kelime-Görsel Eşzamanı**: Anlatıdaki her anahtar kavrama (belirtiler, bitki/ürün adları) ayrı ikon/kesim; hepsi tek karta doldurulmaz.
6. **Yerleşim**: Altyazı kare yüksekliğinin `%60–65` hizasında; alt `%20` Shorts arayüzü için boş güvenli alan; ana karakter kare yüksekliğinin `≥ %30`'u kadar.
7. **CTA & Loop**: Tek sahne ve `≤ 3 sn`; soru + seri vaadi aynı kartta ve ses tarafından okunur; abone kartı ya `≥ 2,5 sn` ya da `0` (hiç); son kare ilk kareyle aynı (`loop` seçeneği).
8. **Doğruluk Alanı**: Her videoda **"tür/ürün adı"** (ör. `Lilium / Hemerocallis` ayrımı) ve **"kaynak"** alanı zorunlu uyarı olarak kontrol edilir ve **`Bilimsel Kaynaklar`** sekmesine bağlanır; zaman/süre iddiaları kaynaksızsa uyarılır.

---

## EK-B: Tür Bazlı Paylaşım Çağrısı & Düzenlenebilir Seslendirme Taslağı Kuralı

- **Evcil Hayvan Türüne Göre Kapanış Çağrısı (Zorunlu)**: Her yeni seslendirme metninin kapanış bölümünde videodaki evcil hayvanın türüne uygun kısa bir paylaşım çağrısı yer alır:
  - **Kedi videoları**: *"Kedisi olan birine gönder!"*
  - **Köpek videoları**: *"Köpeği olan birine gönder!"*
  - **Diğer türler**: *"[Tür] olan birine gönder!"*
- **Düzenlenebilir & Kaydedilebilir Seslendirme Metni**: Stüdyodaki **`Ses ve Görüntü`** sekmesi altındaki **Seslendirme Kalite Kapısı** alanında metin her zaman yeniden düzenlenebilir ve **`Son Değişikliği Kaydet`** düğmesiyle proje bazlı taslak olarak saklanabilir. Metin her değiştiğinde onay sıfırlanır.
- **Onay Öncesi Koruma**: Kullanıcı açıkça onay vermeden önceki sürümler, mevcut `cues` zaman çizelgeleri, arşiv projeleri, ses dosyaları ve dışa aktarılmış MP4 çıktıları **kesinlikle değiştirilmez**.

---

## EK-C: Hızlı Test Formatı (25–35 sn) & Değer Odaklı Tek Etkileşim Hedefi

> **Not**: Mevcut **`35–48 sn`** formatı korunur. Bu ek bölüm, paralel test edilecek **`25–35 sn`** daha hızlı video akışını ve yeni kapanış etkileşim kuralını tanımlar.

### C.1 Hızlı Test Formatı Zaman Çizelgesi (25–35 sn)
| Zaman | İçerik |
| :--- | :--- |
| **0–2 sn** | Merak uyandıran soru ve güçlü animasyon |
| **2–5 sn** | Beklenmedik bilgi veya merak boşluğu |
| **5–15 sn** | Bilimsel açıklama |
| **15–25 sn** | Görsel örnek ve davranışın anlamı |
| **25–32 sn** | Sorunun net cevabı |
| **32–35 sn** | Etkileşim veya abone çağrısı |

### C.2 Değer Odaklı Abone Çağrısı & Tek Etkileşim Hedefi Kuralı
- Sürekli aynı *"Beğenmeyi ve abone olmayı unutmayın"* kalıbı **kullanılmaz**; izleyiciye takip/abone olması için somut bir neden verilir.
- **Her videoda yalnızca BİR temel etkileşim hedefi** kullanılır (Takip/Abone **veya** Yorum **veya** Paylaşım).
- **Onaylı Örnek Çağrılar**:
  - *"Kedinizin size anlatmaya çalıştığı şeyleri öğrenmek için Vet Not'u takip edin."*
  - *"Dostunuzun sağlığı için bilmeniz gerekenleri Vet Not'ta keşfedin."*
  - *"Sizin kediniz de bunu yapıyor mu? Yorumlara yazın."*
  - *"Bunu kedisi olan bir arkadaşınıza gönderin."*


