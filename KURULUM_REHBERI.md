# Vet Not Video Stüdyosu — Başka Kullanıcı / Hesap Kurulum Rehberi

Bu rehber, mevcut **Vet Not** video motorunu ve tüm üretim standartlarını **başka bir Google AI Studio hesabına** veya **yerel bilgisayarınıza** adım adım kurmanız için hazırlanmıştır.

---

## Yöntem 1: Mevcut Stüdyoyu Birebir Başka Google AI Studio Hesabına Taşıma (Önerilen)

Bu yöntemle tüm karakterler, sahne motoru, kutusuz kalın konturlu karaoke altyazı sistemi ve MP4 render betikleri birebir taşınır:

1. **Mevcut Hesaptan Projeyi Dışa Aktarın**
   - Sağ üst menüden **GitHub'a Aktar (Push to GitHub)** veya **Download App (ZIP indir)** seçeneğini kullanın.
   - İsterseniz eski videoların büyük `.mp4` / `.mp3` dosyalarını yeni hesapta `public/` içinden temizleyebilirsiniz (kod dosyaları `src/`, `scripts/`, `assets/`, `package.json`, `VET_NOT_FORMAT.md`, `VET_NOT_KURULUM_SKILL.md` korunmalıdır).

2. **Yeni Google AI Studio Hesabında Açın**
   - Diğer Google kullanıcınızla Google AI Studio Build ekranına girin.
   - **Import from GitHub** ile aktardığınız repoyu seçin (veya indirdiğiniz ZIP içeriğini yükleyin).

3. **Yeni Hesapta Kurulum & Yetkiyi Tanıtın**
   - Yeni sohbette şu tek cümleyi yazmanız yeterlidir:
     > `VET_NOT_FORMAT.md ve VET_NOT_KURULUM_SKILL.md dosyalarını oku, kuralları aktif et.`
   - Eğer varsa yeni hesabınızda kullanılacak ilk video konusunu hemen yazın:
     > `yeni video konusu ...`

---

## Yöntem 2: Bilgisayarda veya Yeni Sunucuda Kurulum (`setup-vetnot.sh`)

Projeyi ZIP veya GitHub üzerinden yerel bir makineye indirdiyseniz:

1. **Gerekli Sistem Araçlarını Hazırlayın**
   - **Node.js 18+**
   - **ffmpeg & ffprobe** (MP4 ve `-15.0 LUFS` ses mastering için zorunludur)
   - Linux sistemlerde Türkçe karakterler için `fonts-noto-core` ve `fonts-dejavu-core`
2. **Otomatik Kurulum Scriptini Çalıştırın**
   ```bash
   chmod +x setup-vetnot.sh
   ./setup-vetnot.sh
   ```
3. **Stüdyoyu Başlatın**
   ```bash
   npm run dev
   ```
   Tarayıcıdan `http://localhost:3000` adresini açın.
4. **Başsız (Headless) MP4 Üretimi Testi**
   ```bash
   npx tsx scripts/render-cat-purr-myth-video.ts
   ```
   Bu komut `public/` içine `1080×1920 @ 30fps` MP4 + 12 kare contact sheet + rapor üretir.

---

## Yöntem 3: Başka AI Studio Hesabında Sıfırdan Kurulum (Dosya Taşımadan)

Eğer ZIP/GitHub taşımak istemiyor, sıfır bir projede sadece aynı video kurallarıyla başlamak istiyorsanız:
1. `VET_NOT_KURULUM_SKILL.md` dosyasının sonundaki **"Başka Hesapta Sıfırdan Başlatma Promptu"** kutusunu kopyalayın.
2. Diğer Google AI Studio hesabında yeni bir Build sohbeti açıp bu metni yapıştırın.
3. Yapı kurulduktan sonra **`yeni video konusu ...`** diyerek ilk videoyu başlatın.

---

## Her Yeni Video İçin Günlük Kullanım Akışı (3 Adım)

1. **`yeni video konusu <Konu Başlığı>`** (veya bir video konusu) yazın → Türkçe yazım ve imla kurallarına uygun, anlamsız cümle içermeyen kalite kontrolünden geçmiş son seslendirme metni + sahne planı + YouTube metadata gelir.
2. Metni ElevenLabs'te (**Zuhal - Turkish Narrator**) seslendirip MP3 dosyasını sohbete yükleyin ve **`üret`** yazın.
3. Sistem MP3'ü `1.0x` hızında koruyarak sahneleri senkronlar, kutusuz kalın konturlu altyazıyı işler, `-15.0 LUFS` mastering ile `public/*.mp4` dosyasını ve kopyalanabilir YouTube başlık/açıklama/hashtag bilgilerini teslim eder.
