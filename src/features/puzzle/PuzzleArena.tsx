import React, { useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface PuzzleArenaProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const SLIDE_TARGET = [1, 2, 3, 4];

const MEMORY_CARDS = [
  { id: 'm1', pair: 'Apel', color: '#EF4444' },
  { id: 'm2', pair: 'Apel', color: '#EF4444' },
  { id: 'm3', pair: 'Bintang', color: '#FACC15' },
  { id: 'm4', pair: 'Bintang', color: '#FACC15' },
  { id: 'm5', pair: 'Laut', color: '#38BDF8' },
  { id: 'm6', pair: 'Laut', color: '#38BDF8' },
];

export const PuzzleArena: React.FC<PuzzleArenaProps> = ({ onCompleteActivity }) => {
  const [tab, setTab] = useState<'picture' | 'memory' | 'pattern' | 'size'>('picture');

  // Picture Swap Puzzle (2x2)
  const [tiles, setTiles] = useState<number[]>([3, 1, 4, 2]);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);

  // Memory Match
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);

  // Pattern
  const [patternMsg, setPatternMsg] = useState('');

  // Size Order
  const [sizesPicked, setSizesPicked] = useState<number[]>([]);
  const sizeItems = [
    { size: 1, label: 'Kecil', px: 36 },
    { size: 2, label: 'Sedang', px: 54 },
    { size: 3, label: 'Besar', px: 74 },
  ];

  const handleTileTap = (idx: number) => {
    soundEngine.playPop();
    if (pickedIdx === null) {
      setPickedIdx(idx);
      return;
    }
    const next = [...tiles];
    [next[pickedIdx], next[idx]] = [next[idx], next[pickedIdx]];
    setTiles(next);
    setPickedIdx(null);

    if (next.every((val, i) => val === SLIDE_TARGET[i])) {
      onCompleteActivity('act-puzzle-logic', 3);
    }
  };

  const handleCardFlip = (idx: number) => {
    if (matched.includes(idx) || flipped.includes(idx) || flipped.length >= 2) return;
    soundEngine.playPop();
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const [a, b] = nextFlipped;
      if (MEMORY_CARDS[a].pair === MEMORY_CARDS[b].pair) {
        const nextMatched = [...matched, a, b];
        setMatched(nextMatched);
        setFlipped([]);
        soundEngine.playSuccess();
        if (nextMatched.length === MEMORY_CARDS.length) {
          onCompleteActivity('act-puzzle-logic', 3);
        }
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: 'picture', label: 'Puzzle Gambar' },
          { id: 'memory', label: 'Cocokkan Pasangan' },
          { id: 'pattern', label: 'Pola & Perbedaan' },
          { id: 'size', label: 'Susun Ukuran' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id as typeof tab);
              soundEngine.playPop();
            }}
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold whitespace-nowrap ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'picture' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Susun Urutan Angka Puzzle 1 - 2 - 3 - 4!
              </h3>
              <p className="text-sm text-slate-600">Ketuk dua kotak untuk menukar posisinya sampai urut.</p>
            </div>
            <button
              type="button"
              onClick={() => setTiles([3, 1, 4, 2])}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Acak Ulang
            </button>
          </div>

          <div className="mx-auto grid max-w-sm grid-cols-2 gap-3">
            {tiles.map((num, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleTileTap(idx)}
                className={`tactile-btn flex h-32 flex-col items-center justify-center rounded-3xl border-4 font-display text-4xl font-bold text-white shadow-md ${
                  pickedIdx === idx ? 'border-slate-900 scale-95' : 'border-white'
                }`}
                style={{
                  backgroundColor: ['#FF6B6B', '#38BDF8', '#22C55E', '#A855F7'][num - 1],
                }}
              >
                {num}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === 'memory' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-bold text-slate-900">Cari 3 Pasang Kartu Kembar!</h3>
            <button
              type="button"
              onClick={() => {
                setMatched([]);
                setFlipped([]);
              }}
              className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700"
            >
              Main Lagi
            </button>
          </div>

          <div className="mx-auto grid max-w-md grid-cols-3 gap-3">
            {MEMORY_CARDS.map((card, idx) => {
              const isOpen = flipped.includes(idx) || matched.includes(idx);
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => handleCardFlip(idx)}
                  className="tactile-btn flex h-28 items-center justify-center rounded-3xl border-2 border-slate-200 font-display text-lg font-bold transition"
                  style={{
                    backgroundColor: isOpen ? card.color : '#E0F2FE',
                    color: isOpen ? '#FFFFFF' : '#0284C7',
                  }}
                >
                  {isOpen ? card.pair : '?'}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'pattern' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <h3 className="font-display text-2xl font-bold text-slate-900">
            Lanjutkan Pola Warna Ini: Merah - Biru - Merah - Biru - ...?
          </h3>
          <div className="flex items-center gap-3">
            {['#EF4444', '#3B82F6', '#EF4444', '#3B82F6'].map((c, i) => (
              <div key={i} className="h-14 w-14 rounded-2xl shadow-sm" style={{ backgroundColor: c }} />
            ))}
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-dashed border-slate-400 font-display text-2xl font-bold text-slate-500">
              ?
            </div>
          </div>

          <div className="flex gap-3">
            {[
              { name: 'Merah', hex: '#EF4444', ok: true },
              { name: 'Biru', hex: '#3B82F6', ok: false },
              { name: 'Kuning', hex: '#FACC15', ok: false },
            ].map((opt) => (
              <button
                key={opt.name}
                type="button"
                onClick={() => {
                  if (opt.ok) {
                    setPatternMsg('Tepat sekali! Setelah Biru adalah Merah!');
                    onCompleteActivity('act-puzzle-logic', 3);
                  } else {
                    soundEngine.playEncourage();
                    setPatternMsg('Coba perhatikan lagi selang-selingnya: Merah, Biru, Merah, Biru...');
                  }
                }}
                className="tactile-btn flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-3 font-bold text-slate-800 hover:border-pink-400"
              >
                <span className="h-6 w-6 rounded-full" style={{ backgroundColor: opt.hex }} />
                {opt.name}
              </button>
            ))}
          </div>
          {patternMsg && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-bold text-amber-900">
              {patternMsg}
            </div>
          )}
        </div>
      )}

      {tab === 'size' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <h3 className="font-display text-2xl font-bold text-slate-900">
            Ketuk Lingkaran dari yang Paling Kecil ke Paling Besar!
          </h3>
          <div className="flex items-end gap-6 rounded-3xl bg-pink-50 p-6 border border-pink-100">
            {[sizeItems[2], sizeItems[0], sizeItems[1]].map((item) => {
              const picked = sizesPicked.includes(item.size);
              return (
                <button
                  key={item.size}
                  type="button"
                  onClick={() => {
                    const expected = sizesPicked.length + 1;
                    if (item.size === expected) {
                      const next = [...sizesPicked, item.size];
                      setSizesPicked(next);
                      soundEngine.playPop();
                      if (next.length === 3) {
                        onCompleteActivity('act-puzzle-logic', 3);
                      }
                    } else {
                      soundEngine.playEncourage();
                      soundEngine.speak('Yuk pilih ukuran yang paling kecil terlebih dahulu!');
                    }
                  }}
                  className={`flex flex-col items-center gap-2 rounded-2xl p-3 ${picked ? 'opacity-40' : 'hover:bg-white'}`}
                >
                  <div
                    className="rounded-full bg-pink-500 shadow-md"
                    style={{ width: item.px, height: item.px }}
                  />
                  <span className="text-xs font-bold text-slate-800">{item.label}</span>
                </button>
              );
            })}
          </div>
          {sizesPicked.length === 3 && (
            <div className="inline-flex items-center gap-2 text-sm font-bold text-emerald-700">
              <Check className="h-4 w-4" /> Urutan ukuran benar!
            </div>
          )}
        </div>
      )}
    </div>
  );
};
