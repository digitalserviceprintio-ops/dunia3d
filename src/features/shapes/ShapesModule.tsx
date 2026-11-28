import React, { useState } from 'react';
import { Check, RotateCw, Volume2 } from 'lucide-react';
import { Shape3DViewer, type ShapeKey } from '../../components/3d/Shape3DViewer';
import { soundEngine } from '../../lib/audio/soundEngine';

interface ShapesModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const SHAPES: Array<{ key: ShapeKey; name: string; colorHex: string; example: string }> = [
  { key: 'lingkaran', name: 'Lingkaran', colorHex: '#38BDF8', example: 'Seperti bola dan roda' },
  { key: 'segitiga', name: 'Segitiga', colorHex: '#F59E0B', example: 'Seperti atap rumah dan piramida' },
  { key: 'persegi', name: 'Persegi', colorHex: '#22C55E', example: 'Seperti dadu dan bantal kotak' },
  { key: 'persegi_panjang', name: 'Persegi Panjang', colorHex: '#A855F7', example: 'Seperti pintu dan buku tulis' },
  { key: 'oval', name: 'Oval', colorHex: '#FB7185', example: 'Seperti telur yang bulat lonjong' },
  { key: 'bintang', name: 'Bintang', colorHex: '#FACC15', example: 'Seperti bintang bersinar di malam hari' },
  { key: 'hati', name: 'Hati', colorHex: '#EC4899', example: 'Melambangkan kasih sayang' },
];

export const ShapesModule: React.FC<ShapesModuleProps> = ({ onCompleteActivity }) => {
  const [active, setActive] = useState(SHAPES[0]);
  const [quizMode, setQuizMode] = useState(false);
  const [quizTargetIdx, setQuizTargetIdx] = useState(0);
  const [feedback, setFeedback] = useState('');

  const quizTarget = SHAPES[quizTargetIdx];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 rounded-2xl bg-slate-100 p-1.5">
          <button
            type="button"
            onClick={() => {
              setQuizMode(false);
              soundEngine.playPop();
            }}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${!quizMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
          >
            Putar Bentuk 3D
          </button>
          <button
            type="button"
            onClick={() => {
              setQuizMode(true);
              setFeedback('');
              soundEngine.playPop();
              soundEngine.speak(`Mana yang berbentuk ${quizTarget.name}?`);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${quizMode ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
          >
            Tebak Bentuk
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
          <RotateCw className="h-4 w-4 text-sky-500" />
          Geser model 3D untuk memutarnya 360 derajat
        </span>
      </div>

      {!quizMode ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 space-y-4">
            <Shape3DViewer shape={active.key} colorHex={active.colorHex} />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-bold text-slate-900">{active.name}</h3>
                <p className="text-sm text-slate-600">{active.example}</p>
              </div>
              <button
                type="button"
                onClick={() => soundEngine.speak(`${active.name}. ${active.example}`)}
                className="rounded-2xl bg-sky-100 p-3 text-sky-700 hover:bg-sky-200"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {SHAPES.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => {
                    setActive(s);
                    soundEngine.playPop();
                    soundEngine.speak(`Ini bentuk ${s.name}`);
                  }}
                  className={`tactile-btn rounded-3xl border-2 p-4 text-left transition ${
                    active.key === s.key
                      ? 'border-purple-500 bg-purple-50'
                      : 'border-slate-200 bg-white hover:border-purple-300'
                  }`}
                >
                  <div
                    className="mb-2 h-8 w-8 rounded-xl"
                    style={{ backgroundColor: s.colorHex }}
                  />
                  <div className="font-display text-base font-bold text-slate-900">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.example}</div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => onCompleteActivity('act-shapes-3d', 3)}
              className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
            >
              <Check className="h-4 w-4" /> Aku Kenal Semua Bentuk!
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <Shape3DViewer shape={quizTarget.key} colorHex={quizTarget.colorHex} />
            <div className="space-y-4">
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Apa nama bentuk 3D yang sedang berputar ini?
              </h3>
              <div className="grid grid-cols-2 gap-3">
                {SHAPES.slice(0, 6).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      if (opt.key === quizTarget.key) {
                        soundEngine.playSuccess();
                        setFeedback(`Benar! Itu bentuk ${quizTarget.name}!`);
                        if (quizTargetIdx + 1 < 4) {
                          setTimeout(() => {
                            setQuizTargetIdx((i) => i + 1);
                            setFeedback('');
                          }, 850);
                        } else {
                          onCompleteActivity('act-shapes-3d', 3);
                        }
                      } else {
                        soundEngine.playEncourage();
                        setFeedback(`Itu ${opt.name}. Yuk amati sudut bentuk 3D-nya!`);
                      }
                    }}
                    className="tactile-btn rounded-2xl border-2 border-slate-200 bg-slate-50 py-3 px-4 font-display text-base font-bold text-slate-900 hover:border-purple-400"
                  >
                    {opt.name}
                  </button>
                ))}
              </div>
              {feedback && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm font-bold text-amber-900">
                  {feedback}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
