import React, { useState } from 'react';
import { Check, Minus, Plus, Volume2 } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface CountingModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const OBJECT_THEMES = [
  { id: 'apple', label: 'Apel', color: '#EF4444' },
  { id: 'ball', label: 'Bola', color: '#38BDF8' },
  { id: 'duck', label: 'Bebek', color: '#FACC15' },
  { id: 'bear', label: 'Mainan', color: '#A855F7' },
];

export const CountingModule: React.FC<CountingModuleProps> = ({ onCompleteActivity }) => {
  const [tab, setTab] = useState<'1to10' | '11to20' | 'countObjects' | 'math'>('1to10');
  const [selectedNum, setSelectedNum] = useState(1);
  const [themeIdx, setThemeIdx] = useState(0);
  const [targetCount, setTargetCount] = useState(4);
  const [mathA, setMathA] = useState(3);
  const [mathB, setMathB] = useState(2);
  const [mathOp, setMathOp] = useState<'+' | '-'>('+');
  const [feedback, setFeedback] = useState('');

  const numbers = tab === '11to20'
    ? Array.from({ length: 10 }, (_, i) => i + 11)
    : Array.from({ length: 10 }, (_, i) => i + 1);

  const expectedMath = mathOp === '+' ? mathA + mathB : mathA - mathB;

  const renderToySphere = (idx: number, color: string) => (
    <div
      key={idx}
      className="flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-white shadow-md font-display text-base font-bold text-white"
      style={{
        background: `radial-gradient(circle at 30% 30%, #ffffff88, ${color})`,
      }}
    >
      {idx + 1}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: '1to10', label: 'Angka 1–10' },
          { id: '11to20', label: 'Angka 11–20' },
          { id: 'countObjects', label: 'Hitung Objek' },
          { id: 'math', label: 'Tambah & Kurang' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              soundEngine.playPop();
              setFeedback('');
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

      {(tab === '1to10' || tab === '11to20') && (
        <div className="space-y-5">
          <div className="grid grid-cols-5 gap-3">
            {numbers.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setSelectedNum(n);
                  soundEngine.playPop();
                  soundEngine.speak(`Angka ${n}`);
                }}
                className={`tactile-btn rounded-3xl border-2 py-5 font-display text-3xl font-bold transition ${
                  selectedNum === n
                    ? 'border-sky-500 bg-sky-50 text-sky-700 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-sky-300'
                }`}
              >
                {n}
              </button>
            ))}
          </div>

          <div className="rounded-3xl border border-sky-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-display text-xl font-bold text-slate-900">
                Ada {selectedNum} {OBJECT_THEMES[themeIdx].label} Ceria
              </div>
              <div className="flex gap-2">
                {OBJECT_THEMES.map((th, idx) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setThemeIdx(idx)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-bold ${
                      themeIdx === idx ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {th.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {Array.from({ length: selectedNum }).map((_, i) =>
                renderToySphere(i, OBJECT_THEMES[themeIdx].color)
              )}
            </div>

            <button
              type="button"
              onClick={() => onCompleteActivity('act-counting-1', 3)}
              className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
            >
              <Check className="h-4 w-4" /> Selesai Berhitung!
            </button>
          </div>
        </div>
      )}

      {tab === 'countObjects' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-2xl font-bold text-slate-900">
              Ada berapa {OBJECT_THEMES[themeIdx].label} di bawah ini?
            </h3>
            <button
              type="button"
              onClick={() => soundEngine.speak(`Hitung ada berapa ${OBJECT_THEMES[themeIdx].label} di layar!`)}
              className="rounded-2xl bg-sky-100 p-3 text-sky-700"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-3 rounded-3xl bg-sky-50 p-6 border border-sky-100">
            {Array.from({ length: targetCount }).map((_, i) =>
              renderToySphere(i, OBJECT_THEMES[themeIdx].color)
            )}
          </div>

          <div className="grid grid-cols-4 gap-3">
            {[targetCount - 1, targetCount, targetCount + 1, targetCount + 2].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (opt === targetCount) {
                    soundEngine.playSuccess();
                    setFeedback('Tepat sekali! Kamu pintar berhitung!');
                    onCompleteActivity('act-counting-1', 3);
                    setTargetCount((prev) => (prev >= 8 ? 3 : prev + 2));
                    setThemeIdx((i) => (i + 1) % OBJECT_THEMES.length);
                  } else {
                    soundEngine.playEncourage();
                    setFeedback('Ayo kita hitung pelan-pelan bersama Ceri!');
                    soundEngine.speak('Ayo kita hitung pelan-pelan lagi!');
                  }
                }}
                className="tactile-btn rounded-2xl border-2 border-slate-200 bg-white py-4 font-display text-2xl font-bold text-slate-900 hover:border-sky-400"
              >
                {opt}
              </button>
            ))}
          </div>

          {feedback && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-bold text-amber-900">
              {feedback}
            </div>
          )}
        </div>
      )}

      {tab === 'math' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-2xl font-bold text-slate-900">
              Berapa hasil dari {mathA} {mathOp} {mathB}?
            </h3>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setMathOp('+');
                  setMathA(3);
                  setMathB(2);
                  setFeedback('');
                }}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ${
                  mathOp === '+' ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Plus className="h-3.5 w-3.5" /> Penjumlahan
              </button>
              <button
                type="button"
                onClick={() => {
                  setMathOp('-');
                  setMathA(5);
                  setMathB(2);
                  setFeedback('');
                }}
                className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold ${
                  mathOp === '-' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                <Minus className="h-3.5 w-3.5" /> Pengurangan
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 rounded-3xl bg-sky-50 p-5 border border-sky-100">
            <div className="flex gap-2">
              {Array.from({ length: mathA }).map((_, i) => renderToySphere(i, '#38BDF8'))}
            </div>
            <span className="font-display text-3xl font-bold text-slate-800">{mathOp}</span>
            <div className="flex gap-2">
              {Array.from({ length: mathB }).map((_, i) => renderToySphere(i, '#F97316'))}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {[expectedMath, expectedMath + 1, Math.max(1, expectedMath - 1), expectedMath + 2].map((opt, idx) => (
              <button
                key={`${opt}-${idx}`}
                type="button"
                onClick={() => {
                  if (opt === expectedMath) {
                    soundEngine.playSuccess();
                    setFeedback(`Hebat! ${mathA} ${mathOp} ${mathB} = ${expectedMath}`);
                    onCompleteActivity('act-counting-2', 3);
                  } else {
                    soundEngine.playEncourage();
                    setFeedback('Hampir tepat! Coba hitung bola warnanya lagi ya.');
                  }
                }}
                className="tactile-btn rounded-2xl border-2 border-slate-200 bg-white py-4 font-display text-2xl font-bold text-slate-900 hover:border-sky-400"
              >
                {opt}
              </button>
            ))}
          </div>

          {feedback && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900">
              {feedback}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
