#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo "  Vet Not Video Stüdyosu — Otomatik Ortam Kurulumu"
echo "=================================================="

check_cmd() {
  local cmd="$1"
  local help="$2"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "HATA: '$cmd' bulunamadı. $help"
    exit 1
  fi
}

check_cmd node "Node.js 18+ kurun: https://nodejs.org"
check_cmd npm "npm bulunamadı; Node.js ile birlikte gelir."
check_cmd ffmpeg "ffmpeg kurun -> Ubuntu/Debian: sudo apt-get install -y ffmpeg | macOS: brew install ffmpeg"
check_cmd ffprobe "ffprobe kurun (ffmpeg paketi içinde gelir)."

echo "✓ Node: $(node -v)"
echo "✓ npm:  $(npm -v)"
echo "✓ ffmpeg: $(ffmpeg -version | head -n 1)"

if [ ! -f "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf" ] && [ ! -f "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" ]; then
  echo "UYARI: NotoSans-Bold.ttf veya DejaVuSans-Bold.ttf bulunamadı."
  echo "  Ubuntu/Debian için kurulum: sudo apt-get install -y fonts-noto-core fonts-dejavu-core"
else
  echo "✓ Türkçe destekli sistem fontları hazır."
fi

echo ""
echo "1/3 · Bağımlılıklar kuruluyor (npm install)..."
npm install

echo ""
echo "2/3 · TypeScript doğrulaması çalıştırılıyor (npm run lint)..."
npm run lint

echo ""
echo "3/3 · Üretim derlemesi test ediliyor (npm run build)..."
npm run build

echo ""
echo "=================================================="
echo "  KURULUM TAMAMLANDI!"
echo "  Stüdyoyu başlatmak için: npm run dev"
echo "  Örnek MP4 üretimi için:  npx tsx scripts/render-cat-purr-myth-video.ts"
echo "=================================================="
