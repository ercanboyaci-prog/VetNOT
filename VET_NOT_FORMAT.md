# VET NOT — RESMİ VİDEO ÜRETİM STANDARDI (v3.6)
## Viral Content, Storytelling & Audience Retention Engine

- **Aktif Sürüm**: `v3.6` (v3.0–v3.5 ile tam geriye dönük uyumlu)
- **Kanal Kimliği**: Veterinerlik bilim iletişimi (birincil hedef kitle: genel evcil hayvan sahipleri; bilimsel doğruluk asla izlenme uğruna feda edilmez).
- **Format**: YouTube Shorts `9:16` · `1080 × 1920` · `30 FPS` · Canvas 2D Flat Vector Cartoon
- **Süre Hedefi**: Varsayılan `35–42 sn` (içerik gerektirirse maks. `48 sn`). Orijinal ElevenLabs ses hızı **ASLA** değiştirilmez (`playbackRate = 1.0`).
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
- **Video Yazı Formatı & Altyazı Paneli**: `Altyazı Görünümü` seçici (`Kalın Kontur (Kutusuz · Örnek Video)` ↔ `Vet Not Kapsül`), `Siyah Kontur Kalınlığı` kaydırıcısı (`10–26 px`, varsayılan `18 px`), `Altyazı Animasyonu` (`Karaoke (Sarı Kelime)` / `Anlamsal Kinetik` / `Satır Satır` / `Sabit`), yazı tipi/büyüklük/harf durumu kontrolleri ve canlı proje seçici (aktif varsayılan proje: `catZoomies`).
- **İçerik Yönetimi Sekmesi**: Konu, kategori, hedef süre, hook seçimi, senaryo + canlı süre tahmini, sahne planı, görsel tempo, bilimsel kaynak durumu, başlık/açıklama, seslendirme durumu, yayın hazırlık durumu ve Analytics CSV/JSON içe aktarma araçları (tümü kullanıcı tarafından düzenlenebilir).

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

1. **Seslendirme Metni Kalite Kontrol Kuralı (Zorunlu)**:
   - Her yeni seslendirme metni yazıldıktan hemen sonra cümle cümle ve kelime kelime mutlaka kontrol edilir.
   - Anlamsız kelimeler, çeviri kokan kalıplar, devrik/yapay cümleler, tekrarlar veya kulağa doğal gelmeyen ifadeler tespit edilirse metin **yayınlanmadan önce düzeltilir**; kullanıcıya yalnızca arındırılmış, akıcı ve doğal Türkçe **son hali** sunulur.
2. **Aktif Video Standardı**:
   - Tüm yeni video üretimleri **Video 3 (`dogDisease` — V3.6 Canvas 2D)** standardına göre yapılır (`1080×1920`, `30 FPS`, dokunulmamış **`1.0x`** orijinal ElevenLabs ses hızı, `-15.0 LUFS / -1.5 dBTP` iki geçişli mastering).
3. **YouTube Shorts Metadata Kuralı (Zorunlu)**:
   - Her video teslimatının sonunda kopyala-yapıştır hazır **YouTube Başlık (ve alternatifler), Açıklama ve Hashtag'ler** mutlaka yazılır.
4. **Varsayılan Altyazı & Panel Standardı (Kullanıcı Onaylı)**:
   - Yeni üretilen tüm videolarda kutusuz, kalın siyah/koyu (`#14181F`) konturlu beyaz (`#FFFFFF`) altyazı ve konuşulan aktif kelimede altın sarısı (`#FACC15`) karaoke vurgusu (`subtitleAppearance: 'outlined'`, `subtitleOutlineWidth: 18`, `subtitleAnim: 'karaoke'`) varsayılan olarak uygulanır; Stüdyodaki *Video Yazı Formatı* bölümünden kontur kalınlığı (`10–26 px`) ve `Vet Not Kapsül` (`capsule`) görünümü isteğe bağlı değiştirilebilir.

