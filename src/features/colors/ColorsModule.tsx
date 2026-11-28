import React, { useState } from 'react';
import { Check, FlaskConical, Palette, Sparkles, Volume2 } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface ColorsModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const COLORS = [
  { name: 'Merah', hex: '#EF4444', item: 'Apel Segar' },
  { name: 'Kuning', hex: '#FACC15', item: 'Matahari Cerah' },
  { name: 'Biru', hex: '#3B82F6', item: 'Langit Luas' },
  { name: 'Hijau', hex: '#22C55E', item: 'Daun Pohon' },
  { name: 'Ungu', hex: '#A855F7', item: 'Buah Anggur' },
  { name: 'Jingga', hex: '#F97316', item: 'Buah Jeruk' },
  { name: 'Merah Muda', hex: '#EC4899', item: 'Bunga Mawar' },
  { name: 'Cokelat', hex: '#8B4513', item: 'Batang Kayu' },
  { name: 'Hitam', hex: '#1E293B', item: 'Malam Berbintang' },
  { name: 'Putih', hex: '#F8FAFC', item: 'Awan Lembut' },
];

const MIX_RECIPES: Record<string, { name: string; hex: string }> = {
  'Merah+Kuning': { name: 'Jingga', hex: '#F97316' },
  'Kuning+Merah': { name: 'Jingga', hex: '#F97316' },
  'Biru+Kuning': { name: 'Hijau', hex: '#22C55E' },
  'Kuning+Biru': { name: 'Hijau', hex: '#22C55E' },
  'Merah+Biru': { name: 'Ungu', hex: '#A855F7' },
  'Biru+Merah': { name: 'Ungu', hex: '#A855F7' },
  'Merah+Putih': { name: 'Merah Muda', hex: '#F472B6' },
  'Putih+Merah': { name: 'Merah Muda', hex: '#F472B6' },
};

export const ColorsModule: React.FC<ColorsModuleProps> = ({ onCompleteActivity }) => {
  const [tab, setTab] = useState<'explore' | 'mix' | 'paint' | 'quiz'>('explore');
  const [selectedColor, setSelectedColor] = useState(COLORS[0]);
  const [mixA, setMixA] = useState('Merah');
  const [mixB, setMixB] = useState('Kuning');
  const [quizIdx, setQuizIdx] = useState(0);
  const [hint, setHint] = useState<string>('');
  const [ballColor, setBallColor] = useState('#E2E8F0');
  const [roofColor, setRoofColor] = useState('#E2E8F0');
  const [sunColor, setSunColor] = useState('#E2E8F0');

  const quizTargets = [
    { target: 'Biru', clue: 'Cari warna Biru seperti langit cerah!' },
    { target: 'Hijau', clue: 'Cari warna Hijau seperti daun pohon!' },
    { target: 'Jingga', clue: 'Cari warna Jingga seperti buah jeruk!' },
  ];

  const currentMix = MIX_RECIPES[`${mixA}+${mixB}`] ?? {
    name: mixA === mixB ? mixA : 'Campuran Unik',
    hex: COLORS.find((c) => c.name === mixA)?.hex || '#94A3B8',
  };

  const handleQuizPick = (name: string) => {
    const q = quizTargets[quizIdx];
    if (name === q.target) {
      soundEngine.playSuccess();
      setHint('Benar sekali! Hebat!');
      if (quizIdx + 1 < quizTargets.length) {
        setTimeout(() => {
          setQuizIdx((i) => i + 1);
          setHint('');
        }, 900);
      } else {
        onCompleteActivity('act-colors-explore', 3);
      }
    } else {
      soundEngine.playEncourage();
      soundEngine.speak(`Itu warna ${name}. Yuk coba cari warna ${q.target}!`);
      setHint(`Itu warna ${name}. Yuk coba cari warna ${q.target}!`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: 'explore', label: '10 Warna Ceria' },
          { id: 'mix', label: 'Campur Warna' },
          { id: 'paint', label: 'Warnai Objek' },
          { id: 'quiz', label: 'Tebak Warna' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundEngine.playPop();
              setTab(t.id as typeof tab);
            }}
            className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold transition whitespace-nowrap ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'explore' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {COLORS.map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setSelectedColor(c);
                  soundEngine.playPop();
                  soundEngine.speak(`Ini warna ${c.name}, seperti ${c.item}`);
                }}
                className={`tactile-btn flex flex-col items-center gap-2 rounded-3xl border-2 p-4 transition ${
                  selectedColor.name === c.name
                    ? 'border-slate-900 bg-white shadow-md'
                    : 'border-slate-200 bg-white hover:border-sky-300'
                }`}
              >
                <div
                  className="h-16 w-16 rounded-2xl border border-slate-200 shadow-inner"
                  style={{ backgroundColor: c.hex }}
                />
                <span className="font-display text-base font-bold text-slate-900">{c.name}</span>
                <span className="text-xs text-slate-500">{c.item}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-sky-200 bg-white p-5">
            <div className="flex items-center gap-4">
              <div
                className="h-14 w-14 rounded-2xl border border-slate-200"
                style={{ backgroundColor: selectedColor.hex }}
              />
              <div>
                <div className="font-display text-xl font-bold text-slate-900">Warna {selectedColor.name}</div>
                <div className="text-sm text-slate-600">Contoh benda: {selectedColor.item}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCompleteActivity('act-colors-explore', 3)}
              className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
            >
              <Check className="h-4 w-4" /> Aku Sudah Hafal Warna!
            </button>
          </div>
        </div>
      )}

      {tab === 'mix' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex items-center gap-2 text-lg font-display font-bold text-slate-900">
            <FlaskConical className="h-5 w-5 text-amber-500" />
            <span>Laboratorium Campur Warna Ajaib</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="space-y-2">
              <div className="text-sm font-bold text-slate-700">Warna Pertama</div>
              <div className="flex flex-wrap gap-2">
                {['Merah', 'Kuning', 'Biru', 'Putih'].map((n) => {
                  const col = COLORS.find((c) => c.name === n)!;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setMixA(n);
                        soundEngine.playPop();
                      }}
                      className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-xs font-bold ${
                        mixA === n ? 'border-slate-900 bg-slate-50' : 'border-slate-200'
                      }`}
                    >
                      <span className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: col.hex }} />
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-sm font-bold text-slate-700">Warna Kedua</div>
              <div className="flex flex-wrap gap-2">
                {['Kuning', 'Biru', 'Merah', 'Putih'].map((n) => {
                  const col = COLORS.find((c) => c.name === n)!;
                  return (
                    <button
                      key={n}
                      type="button"
                      onClick={() => {
                        setMixB(n);
                        soundEngine.playPop();
                      }}
                      className={`flex items-center gap-2 rounded-2xl border-2 px-3 py-2 text-xs font-bold ${
                        mixB === n ? 'border-slate-900 bg-slate-50' : 'border-slate-200'
                      }`}
                    >
                      <span className="h-4 w-4 rounded-full border border-slate-300" style={{ backgroundColor: col.hex }} />
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col items-center rounded-3xl bg-sky-50 p-5 text-center border border-sky-200">
              <div
                className="h-20 w-20 rounded-full border-4 border-white shadow-md transition-colors"
                style={{ backgroundColor: currentMix.hex }}
              />
              <div className="mt-3 font-display text-xl font-bold text-slate-900">{currentMix.name}</div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.speak(`${mixA} dicampur ${mixB} menjadi ${currentMix.name}`);
                  onCompleteActivity('act-colors-mix', 3);
                }}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-white hover:bg-sky-600"
              >
                <Sparkles className="h-3.5 w-3.5" /> Simpan Hasil
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'paint' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-display text-lg font-bold text-slate-900">
              <Palette className="h-5 w-5 text-pink-500" />
              <span>Pilih warna di bawah lalu ketuk gambar untuk mewarnai!</span>
            </div>
            <button
              type="button"
              onClick={() => onCompleteActivity('act-colors-explore', 3)}
              className="rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-600"
            >
              Selesai Mewarnai
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {COLORS.slice(0, 8).map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => {
                  setSelectedColor(c);
                  soundEngine.playPop();
                }}
                className={`h-10 w-10 rounded-full border-4 transition ${
                  selectedColor.name === c.name ? 'border-slate-900 scale-110' : 'border-white shadow-sm'
                }`}
                style={{ backgroundColor: c.hex }}
                aria-label={c.name}
              />
            ))}
          </div>

          <div className="flex justify-center rounded-3xl bg-sky-50 p-6 border border-sky-100">
            <svg viewBox="0 0 360 220" className="w-full max-w-md">
              <circle
                cx="295"
                cy="55"
                r="34"
                fill={sunColor}
                stroke="#0F172A"
                strokeWidth="4"
                className="cursor-pointer"
                onClick={() => {
                  setSunColor(selectedColor.hex);
                  soundEngine.playPop();
                }}
              />
              <polygon
                points="60,110 140,45 220,110"
                fill={roofColor}
                stroke="#0F172A"
                strokeWidth="4"
                className="cursor-pointer"
                onClick={() => {
                  setRoofColor(selectedColor.hex);
                  soundEngine.playPop();
                }}
              />
              <rect
                x="78"
                y="110"
                width="124"
                height="85"
                rx="8"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="4"
              />
              <circle
                cx="275"
                cy="165"
                r="32"
                fill={ballColor}
                stroke="#0F172A"
                strokeWidth="4"
                className="cursor-pointer"
                onClick={() => {
                  setBallColor(selectedColor.hex);
                  soundEngine.playPop();
                }}
              />
            </svg>
          </div>
        </div>
      )}

      {tab === 'quiz' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-sky-600">
                Pertanyaan {quizIdx + 1} dari {quizTargets.length}
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                {quizTargets[quizIdx].clue}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => soundEngine.speak(quizTargets[quizIdx].clue)}
              className="rounded-2xl bg-sky-100 p-3 text-sky-700 hover:bg-sky-200"
              aria-label="Ulangi instruksi"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {COLORS.slice(0, 5).map((c) => (
              <button
                key={c.name}
                type="button"
                onClick={() => handleQuizPick(c.name)}
                className="tactile-btn flex flex-col items-center gap-2 rounded-3xl border border-slate-200 p-4 hover:border-sky-400"
              >
                <span className="h-14 w-14 rounded-2xl border border-slate-200" style={{ backgroundColor: c.hex }} />
                <span className="font-bold text-slate-800">{c.name}</span>
              </button>
            ))}
          </div>

          {hint && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-bold text-amber-900">
              {hint}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
