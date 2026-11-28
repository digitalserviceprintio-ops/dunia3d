import React, { useState } from 'react';
import { Check, Droplets, HeartPulse, Sparkles } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface HealthModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const SENSES = [
  { organ: 'Mata', sense: 'Melihat', desc: 'Melihat warna pelangi dan membaca buku.', color: '#38BDF8' },
  { organ: 'Telinga', sense: 'Mendengar', desc: 'Mendengarkan suara musik dan sapaan Ceri.', color: '#F59E0B' },
  { organ: 'Hidung', sense: 'Mencium Bau', desc: 'Mencium harumnya bunga di taman.', color: '#EC4899' },
  { organ: 'Lidah', sense: 'Mengecap Rasa', desc: 'Merasakan manisnya buah apel dan jeruk.', color: '#EF4444' },
  { organ: 'Kulit', sense: 'Meraba', desc: 'Merasakan lembutnya bulu kucing.', color: '#10B981' },
];

const WASH_STEPS = [
  '1. Basahi kedua tangan dengan air bersih yang mengalir.',
  '2. Tuangkan sabun secukupnya ke telapak tangan.',
  '3. Gosok telapak tangan dan punggung tangan dengan lembut.',
  '4. Bersihkan sela-sela jari dan ujung kuku.',
  '5. Bilas seluruh busa sabun dengan air mengalir.',
  '6. Keringkan tangan dengan handuk bersih!',
];

const FOODS = [
  { name: 'Brokoli Hijau', healthy: true, tip: 'Sayuran bergizi membuat tubuh kuat!' },
  { name: 'Buah Pisang', healthy: true, tip: 'Buah segar memberi energi untuk bermain!' },
  { name: 'Susu Segar', healthy: true, tip: 'Kalsium membuat tulang dan gigi kuat!' },
  { name: 'Permen Berlebih', healthy: false, tip: 'Boleh sesekali saja, jangan lupa gosok gigi ya!' },
];

export const HealthModule: React.FC<HealthModuleProps> = ({ onCompleteActivity }) => {
  const [tab, setTab] = useState<'senses' | 'wash' | 'brush' | 'food'>('senses');
  const [washStep, setWashStep] = useState(0);
  const [brushCount, setBrushCount] = useState(0);
  const [foodMsg, setFoodMsg] = useState('');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: 'senses', label: 'Pancaindra & Tubuh' },
          { id: 'wash', label: 'Cuci Tangan' },
          { id: 'brush', label: 'Gosok Gigi' },
          { id: 'food', label: 'Makanan Sehat' },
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

      {tab === 'senses' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {SENSES.map((s) => (
              <button
                key={s.organ}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(`${s.organ} untuk ${s.sense}. ${s.desc}`);
                }}
                className="tactile-btn rounded-3xl border border-slate-200 bg-white p-5 text-left hover:border-teal-400"
              >
                <div
                  className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl text-white font-display font-bold"
                  style={{ backgroundColor: s.color }}
                >
                  {s.organ[0]}
                </div>
                <div className="font-display text-lg font-bold text-slate-900">{s.organ}</div>
                <div className="text-xs font-bold text-teal-700">{s.sense}</div>
                <p className="mt-1 text-xs text-slate-600">{s.desc}</p>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onCompleteActivity('act-health-body', 3)}
            className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Check className="h-4 w-4" /> Aku Kenal Pancaindra!
          </button>
        </div>
      )}

      {tab === 'wash' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
            <Droplets className="h-6 w-6 text-sky-500" />
            <span>6 Langkah Cuci Tangan Pakai Sabun</span>
          </div>
          <div className="rounded-3xl bg-sky-50 border border-sky-200 p-6">
            <div className="text-xs font-bold text-sky-700">Langkah {washStep + 1} dari {WASH_STEPS.length}</div>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900">{WASH_STEPS[washStep]}</p>
          </div>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                if (washStep + 1 < WASH_STEPS.length) {
                  const next = washStep + 1;
                  setWashStep(next);
                  soundEngine.speak(WASH_STEPS[next]);
                } else {
                  onCompleteActivity('act-health-body', 3);
                }
              }}
              className="tactile-btn rounded-2xl bg-sky-500 px-6 py-3 text-base font-bold text-white hover:bg-sky-600"
            >
              {washStep + 1 < WASH_STEPS.length ? 'Langkah Berikutnya' : 'Tangan Sudah Bersih!'}
            </button>
          </div>
        </div>
      )}

      {tab === 'brush' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center space-y-5">
          <Sparkles className="mx-auto h-12 w-12 text-teal-500" />
          <h3 className="font-display text-2xl font-bold text-slate-900">
            Ayo Gosok Gigi Sampai Bersih Berkilau!
          </h3>
          <p className="text-sm text-slate-600">Ketuk tombol di bawah 5 kali untuk menyikat gigi atas, bawah, kiri, dan kanan.</p>
          <div className="mx-auto h-4 w-full max-w-md overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-teal-500 transition-all duration-200"
              style={{ width: `${(brushCount / 5) * 100}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const next = Math.min(5, brushCount + 1);
              setBrushCount(next);
              soundEngine.playPop();
              if (next === 5) {
                onCompleteActivity('act-health-body', 3);
              }
            }}
            className="tactile-btn rounded-2xl bg-teal-500 px-8 py-4 text-lg font-bold text-white hover:bg-teal-600"
          >
            Sikat Gigi ({brushCount}/5)
          </button>
        </div>
      )}

      {tab === 'food' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
            <HeartPulse className="h-6 w-6 text-rose-500" />
            <span>Pilih Makanan Sehat untuk Tubuhmu!</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {FOODS.map((f) => (
              <button
                key={f.name}
                type="button"
                onClick={() => {
                  setFoodMsg(`${f.name}: ${f.tip}`);
                  soundEngine.speak(`${f.name}. ${f.tip}`);
                  if (f.healthy) soundEngine.playSuccess();
                  else soundEngine.playEncourage();
                }}
                className="tactile-btn rounded-3xl border border-slate-200 bg-slate-50 p-5 text-left hover:border-emerald-400"
              >
                <div className="font-display text-lg font-bold text-slate-900">{f.name}</div>
                <div className="mt-1 text-xs font-bold text-slate-500">Ketuk untuk periksa gizi</div>
              </button>
            ))}
          </div>
          {foodMsg && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900">
              {foodMsg}
            </div>
          )}
          <button
            type="button"
            onClick={() => onCompleteActivity('act-health-body', 3)}
            className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Check className="h-4 w-4" /> Aku Suka Makanan Sehat!
          </button>
        </div>
      )}
    </div>
  );
};
