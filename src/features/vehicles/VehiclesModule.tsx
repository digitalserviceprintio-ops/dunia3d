import React, { useState } from 'react';
import { Check, Volume2 } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface VehiclesModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const VEHICLES = [
  { name: 'Mobil', route: 'Jalan Raya', desc: 'Memiliki empat roda untuk mengantar keluarga.', color: '#EF4444' },
  { name: 'Motor', route: 'Jalan Raya', desc: 'Beroda dua yang gesit dan lincah.', color: '#F59E0B' },
  { name: 'Kereta', route: 'Rel Kereta', desc: 'Berjalan panjang di atas rel besi. Tut tut gujes!', color: '#0EA5E9' },
  { name: 'Pesawat', route: 'Udara', desc: 'Terbang tinggi menembus awan di langit.', color: '#8B5CF6' },
  { name: 'Kapal', route: 'Lautan', desc: 'Berlayar mengarungi ombak lautan biru.', color: '#14B8A6' },
];

const PROFESSIONS = [
  { name: 'Dokter', place: 'Klinik & Rumah Sakit', desc: 'Memeriksa kesehatan dan merawat orang sakit.', color: '#10B981' },
  { name: 'Guru', place: 'Sekolah TK', desc: 'Membimbing anak-anak membaca, berhitung, dan bermain.', color: '#3B82F6' },
  { name: 'Polisi', place: 'Jalan & Pos Polisi', desc: 'Mengatur lalu lintas dan menjaga keamanan bersama.', color: '#1E40AF' },
  { name: 'Petani', place: 'Sawah & Kebun', desc: 'Menanam padi, buah, dan sayuran segar untuk kita.', color: '#65A30D' },
];

export const VehiclesModule: React.FC<VehiclesModuleProps> = ({ onCompleteActivity }) => {
  const [tab, setTab] = useState<'vehicles' | 'professions' | 'quiz'>('vehicles');
  const [quizIdx, setQuizIdx] = useState(0);
  const [feedback, setFeedback] = useState('');

  const quizList = [
    { q: 'Kendaraan apa yang berjalan di atas rel besi?', ans: 'Kereta', opts: ['Mobil', 'Kereta', 'Kapal', 'Pesawat'] },
    { q: 'Siapa yang menanam padi dan sayuran di sawah?', ans: 'Petani', opts: ['Dokter', 'Guru', 'Polisi', 'Petani'] },
    { q: 'Kendaraan apa yang terbang di langit tinggi?', ans: 'Pesawat', opts: ['Pesawat', 'Motor', 'Kapal', 'Mobil'] },
  ];

  const currentQuiz = quizList[quizIdx];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: 'vehicles', label: '5 Kendaraan' },
          { id: 'professions', label: '4 Profesi Hebat' },
          { id: 'quiz', label: 'Tebak Pasangan' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id as typeof tab);
              setFeedback('');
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

      {tab === 'vehicles' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {VEHICLES.map((v) => (
              <button
                key={v.name}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(`${v.name}, berjalan di ${v.route}. ${v.desc}`);
                }}
                className="tactile-btn flex flex-col items-start rounded-3xl border border-slate-200 bg-white p-5 text-left hover:border-sky-400"
              >
                <div
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl font-display text-xl font-bold text-white"
                  style={{ backgroundColor: v.color }}
                >
                  {v.name[0]}
                </div>
                <div className="text-xs font-bold text-sky-700">{v.route}</div>
                <div className="font-display text-xl font-bold text-slate-900">{v.name}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{v.desc}</p>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onCompleteActivity('act-vehicles-jobs', 3)}
            className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Check className="h-4 w-4" /> Aku Kenal Semua Kendaraan!
          </button>
        </div>
      )}

      {tab === 'professions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {PROFESSIONS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(`${p.name}, bertugas di ${p.place}. ${p.desc}`);
                }}
                className="tactile-btn flex flex-col items-start rounded-3xl border border-slate-200 bg-white p-5 text-left hover:border-emerald-400"
              >
                <div
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl font-display text-xl font-bold text-white"
                  style={{ backgroundColor: p.color }}
                >
                  {p.name[0]}
                </div>
                <div className="text-xs font-bold text-emerald-700">{p.place}</div>
                <div className="font-display text-xl font-bold text-slate-900">{p.name}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{p.desc}</p>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onCompleteActivity('act-vehicles-jobs', 3)}
            className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Check className="h-4 w-4" /> Aku Kenal Semua Profesi!
          </button>
        </div>
      )}

      {tab === 'quiz' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-sky-600">Soal {quizIdx + 1} dari {quizList.length}</div>
              <h3 className="font-display text-2xl font-bold text-slate-900">{currentQuiz.q}</h3>
            </div>
            <button
              type="button"
              onClick={() => soundEngine.speak(currentQuiz.q)}
              className="rounded-2xl bg-sky-100 p-3 text-sky-700"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {currentQuiz.opts.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  if (opt === currentQuiz.ans) {
                    soundEngine.playSuccess();
                    setFeedback(`Betul! Jawabannya adalah ${currentQuiz.ans}!`);
                    if (quizIdx + 1 < quizList.length) {
                      setTimeout(() => {
                        setQuizIdx((i) => i + 1);
                        setFeedback('');
                      }, 850);
                    } else {
                      onCompleteActivity('act-vehicles-jobs', 3);
                    }
                  } else {
                    soundEngine.playEncourage();
                    setFeedback(`Belum tepat, ayo coba pilih yang lain ya!`);
                  }
                }}
                className="tactile-btn rounded-2xl border-2 border-slate-200 bg-slate-50 py-4 font-display text-lg font-bold text-slate-900 hover:border-sky-400"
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
    </div>
  );
};
