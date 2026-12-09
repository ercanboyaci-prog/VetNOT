import React, { useEffect, useRef, useState } from 'react';
import { Eye, Lock, Pause, Play, RotateCcw } from 'lucide-react';
import {
  ALL_CHARACTER_IDS,
  ALL_CHARACTER_VIEWS,
  CHARACTER_VIEW_LABELS_TR,
  drawVetNotCharacter,
  getCharacterIdentity,
  type CharacterQuality,
  type CharacterView,
  type DogAppearanceMode,
  type VetNotCharacterId,
} from '../characters';

const EXPRESSION_LABELS_TR: Record<string, string> = {
  neutral: 'Nötr',
  curiosity: 'Meraklı',
  curious: 'Meraklı',
  surprise: 'Şaşkın',
  surprised: 'Şaşkın',
  happiness: 'Mutlu',
  happy: 'Mutlu',
  relaxed: 'Rahat',
  worry: 'Endişeli',
  worried: 'Endişeli',
  fear: 'Korkmuş',
  alert: 'Dikkatli',
  discomfort: 'Rahatsız (Klinik)',
  sleepy: 'Uykulu',
  playful: 'Oyuncu',
  affection: 'Sevecen',
  excited: 'Heyecanlı',
  thoughtful: 'Düşünceli',
  determined: 'Kararlı',
  friendly: 'Samimi',
  explaining: 'Açıklıyor',
  concerned: 'Hafif Endişeli',
  serious: 'Ciddi',
  reassuring: 'Güven Veren',
  reassured: 'İçi Rahat',
  smiling: 'Gülümseyen',
  clinicalWarning: 'Klinik Uyarı',
  listening: 'Dinliyor',
};

const QUALITY_LABELS_TR: Record<CharacterQuality, string> = {
  preview: 'Önizleme',
  standard: 'Standart',
  cinematic: 'Sinematik',
};

interface CharacterLibraryPanelProps {
  useV361Preview?: boolean;
  onToggleV361Preview?: (enabled: boolean) => void;
}

export const CharacterLibraryPanel: React.FC<CharacterLibraryPanelProps> = ({
  useV361Preview = false,
  onToggleV361Preview,
}) => {
  const [selectedId, setSelectedId] = useState<VetNotCharacterId>('VETNOT_CAT_01');
  const [view, setView] = useState<CharacterView>('frontThreeQuarter');
  const [expression, setExpression] = useState<string>('happiness');
  const [animation, setAnimation] = useState<string>('idle');
  const [quality, setQuality] = useState<CharacterQuality>('cinematic');
  const [dogMode, setDogMode] = useState<DogAppearanceMode>('naturalQuadruped');
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [showReference, setShowReference] = useState<boolean>(true);
  const [manualTime, setManualTime] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<number>(0);

  const identity = getCharacterIdentity(selectedId);

  // Reset expression & animation safely when switching character
  const handleSelectCharacter = (id: VetNotCharacterId) => {
    const next = getCharacterIdentity(id);
    setSelectedId(id);
    if (!next.expressionSet.includes(expression)) {
      setExpression(next.expressionSet[0] ?? 'neutral');
    }
    if (!next.animationSet.includes(animation)) {
      setAnimation(next.animationSet[0] ?? 'idle');
    }
    setView('frontThreeQuarter');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const renderFrame = (t: number) => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Soft warm cream studio backdrop matching reference sheets
      const bg = ctx.createRadialGradient(w * 0.5, h * 0.36, 30, w * 0.5, h * 0.5, w * 0.72);
      bg.addColorStop(0, '#FFFDF9');
      bg.addColorStop(1, '#F3EDE2');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle studio floor gradient
      const floorY = h * 0.84;
      const floorGrad = ctx.createLinearGradient(0, floorY - 8, 0, h);
      floorGrad.addColorStop(0, '#EAE2D3');
      floorGrad.addColorStop(1, '#DFD5C3');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, floorY, w, h - floorY);

      ctx.strokeStyle = 'rgba(11, 47, 58, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, floorY);
      ctx.lineTo(w - 24, floorY);
      ctx.stroke();

      // Character framing scale by species/mode
      let scale = 1.08;
      if (selectedId === 'VETNOT_CAT_01') {
        scale = 1.65;
      } else if (selectedId === 'VETNOT_DOG_01') {
        scale = dogMode === 'anthropomorphicMascot' ? 1.25 : 1.48;
      } else {
        scale = 1.05;
      }

      drawVetNotCharacter(ctx, {
        id: selectedId,
        x: w * 0.5,
        groundY: floorY - 4,
        scale,
        view,
        animation,
        expression,
        t,
        quality,
        dogMode,
      });

      // Subtle technical tag bottom-left
      ctx.fillStyle = 'rgba(11, 47, 58, 0.55)';
      ctx.font = '600 12px Inter, system-ui, sans-serif';
      ctx.fillText(
        `${identity.id}  •  ${CHARACTER_VIEW_LABELS_TR[view]}  •  ${animation}`,
        18,
        h - 14
      );
    };

    if (!isPlaying) {
      renderFrame(manualTime);
      return;
    }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timeRef.current += dt;
      renderFrame(timeRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [selectedId, view, expression, animation, quality, dogMode, isPlaying, manualTime, identity.id]);

  const paletteEntries = Object.entries(identity.colorPalette)
    .filter(([, val]) => val.startsWith('#'))
    .slice(0, 10);

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-white">
              Vet Not V3.6.2 Karakter Kütüphanesi (Organik Anatomi)
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold bg-teal-900/70 text-teal-200 border border-teal-700/60 rounded">
              <Lock className="w-3 h-3" />
              Kimlik Kilitli
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Canvas 2D organik Bézier gövde, konik uzuvlar, 9 pozlu el ve digitigrad hayvan anatomisi (gerçek 3D mesh değildir).
          </p>
        </div>

        <div className="flex items-center gap-2">
          {onToggleV361Preview && (
            <button
              type="button"
              onClick={() => onToggleV361Preview(!useV361Preview)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                useV361Preview
                  ? 'bg-teal-700 text-white border-teal-500'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              {useV361Preview ? 'Banyo Önizleme: V3.6.1 Açık' : 'Banyo Önizleme: Klasik'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowReference((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              showReference
                ? 'bg-slate-800 text-amber-200 border-amber-600/50'
                : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            {showReference ? 'Referansı Gizle' : 'Referansı Göster'}
          </button>
        </div>
      </div>

      {/* Character selector strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {ALL_CHARACTER_IDS.map((id) => {
          const item = getCharacterIdentity(id);
          const active = id === selectedId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelectCharacter(id)}
              className={`text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                active
                  ? 'bg-teal-900/50 border-teal-500 text-white'
                  : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <div className="text-xs font-bold truncate">{item.displayNameTr}</div>
              <div className="text-[11px] text-slate-400 truncate mt-0.5">{item.roleTr}</div>
            </button>
          );
        })}
      </div>

      {/* Live Canvas Stage + Reference Sheet */}
      <div className={`grid gap-4 ${showReference ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'}`}>
        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 bg-slate-900/70">
            <span className="text-xs font-semibold text-slate-200">
              Canlı Canvas 2D Render ({identity.rigId})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  if (isPlaying) {
                    setManualTime(timeRef.current);
                    setIsPlaying(false);
                  } else {
                    setIsPlaying(true);
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-white rounded cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                {isPlaying ? 'Duraklat' : 'Oynat'}
              </button>
              <button
                type="button"
                onClick={() => {
                  timeRef.current = 0;
                  setManualTime(0);
                }}
                className="p-1 text-slate-400 hover:text-white bg-slate-800 rounded cursor-pointer"
                title="Zamanı sıfırla"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="flex items-center justify-center p-2 bg-[#EDE6D8]">
            <canvas
              ref={canvasRef}
              width={520}
              height={460}
              className="w-full max-w-[520px] h-auto rounded-lg"
            />
          </div>
        </div>

        {showReference && (
          <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 bg-slate-900/70">
              <span className="text-xs font-semibold text-amber-200">
                Kilitli Referans Sayfası
              </span>
              <span className="text-[11px] text-slate-400 truncate max-w-[200px]">
                {identity.referenceAsset}
              </span>
            </div>
            <div className="flex-1 flex items-center justify-center p-2 bg-[#FFFDF9] min-h-[260px]">
              <img
                src={identity.referencePublicUrl}
                alt={`${identity.displayNameTr} referans sayfası`}
                className="max-h-[430px] w-auto object-contain rounded"
              />
            </div>
          </div>
        )}
      </div>

      {/* Controls Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 bg-slate-950/70 border border-slate-800 rounded-xl p-4">
        {/* View angle */}
        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
            Görünüm Açısı (6 Açı)
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {ALL_CHARACTER_VIEWS.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-2 py-1.5 text-[11px] font-semibold rounded border transition-colors cursor-pointer ${
                  view === v
                    ? 'bg-teal-700 border-teal-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {CHARACTER_VIEW_LABELS_TR[v]}
              </button>
            ))}
          </div>
        </div>

        {/* Expression */}
        <div>
          <label
            htmlFor="char-expr-select"
            className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5"
          >
            Yüz İfadesi ({identity.expressionSet.length})
          </label>
          <select
            id="char-expr-select"
            value={expression}
            onChange={(e) => setExpression(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded text-white focus:outline-none focus:border-teal-500"
          >
            {identity.expressionSet.map((expr) => (
              <option key={expr} value={expr}>
                {EXPRESSION_LABELS_TR[expr] ? `${EXPRESSION_LABELS_TR[expr]} (${expr})` : expr}
              </option>
            ))}
          </select>
        </div>

        {/* Animation */}
        <div>
          <label
            htmlFor="char-anim-select"
            className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5"
          >
            Animasyon ({identity.animationSet.length})
          </label>
          <select
            id="char-anim-select"
            value={animation}
            onChange={(e) => setAnimation(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded text-white focus:outline-none focus:border-teal-500"
          >
            {identity.animationSet.map((anim) => (
              <option key={anim} value={anim}>
                {anim}
              </option>
            ))}
          </select>
        </div>

        {/* Quality */}
        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
            Render Kalite Modu
          </label>
          <div className="flex gap-1.5">
            {(['preview', 'standard', 'cinematic'] as const).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuality(q)}
                className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded border transition-colors cursor-pointer ${
                  quality === q
                    ? 'bg-slate-800 border-teal-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {QUALITY_LABELS_TR[q]}
              </button>
            ))}
          </div>
        </div>

        {/* Dog appearance mode toggle */}
        {selectedId === 'VETNOT_DOG_01' && (
          <div className="md:col-span-2">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1.5">
              Köpek Görünüm Modu
            </label>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDogMode('naturalQuadruped')}
                className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                  dogMode === 'naturalQuadruped'
                    ? 'bg-teal-700 border-teal-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Doğal Dört Ayaklı (Varsayılan)
              </button>
              <button
                type="button"
                onClick={() => setDogMode('anthropomorphicMascot')}
                className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded border cursor-pointer ${
                  dogMode === 'anthropomorphicMascot'
                    ? 'bg-amber-700 border-amber-500 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                Maskot Modu (Kazaklı)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Metadata & Palette Swatches */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 bg-slate-950/50 border border-slate-800 rounded-xl p-4 text-xs">
        <div className="lg:col-span-2 space-y-1.5 text-slate-300">
          <div>
            <span className="font-semibold text-white">Yüz & Kafa: </span>
            {identity.faceGeometry}
          </div>
          <div>
            <span className="font-semibold text-white">Vücut Oranları: </span>
            {identity.bodyGeometry}
          </div>
          {identity.clothingGeometry && (
            <div>
              <span className="font-semibold text-white">Kıyafet & Aksesuar: </span>
              {identity.clothingGeometry}
            </div>
          )}
          <div className="text-[11px] text-slate-400 pt-1">
            Etkileşim Noktaları ({identity.interactionAnchors.length}):{' '}
            {identity.interactionAnchors.join(', ')}
          </div>
        </div>

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
            Kilitli Renk Paleti
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {paletteEntries.map(([name, hex]) => (
              <div
                key={name}
                className="flex items-center gap-2 px-2 py-1 rounded bg-slate-900 border border-slate-800"
              >
                <span
                  className="w-3.5 h-3.5 rounded-sm border border-white/20 shrink-0"
                  style={{ backgroundColor: hex }}
                />
                <span className="text-[10px] text-slate-300 truncate">{name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
