import React, { useState } from 'react';
import { Check, Drum, Music, Volume2 } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface MusicModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const PIANO_KEYS = [
  { note: 'Do', freq: 261.63, color: '#EF4444' },
  { note: 'Re', freq: 293.66, color: '#F97316' },
  { note: 'Mi', freq: 329.63, color: '#FACC15' },
  { note: 'Fa', freq: 349.23, color: '#22C55E' },
  { note: 'Sol', freq: 392.0, color: '#38BDF8' },
  { note: 'La', freq: 440.0, color: '#6366F1' },
  { note: 'Si', freq: 493.88, color: '#A855F7' },
  { note: 'Do+', freq: 523.25, color: '#EC4899' },
];

const INSTRUMENTS = [
  { name: 'Piano', how: 'Ditekan tutsnya untuk menghasilkan nada merdu.', freq: 523.25, type: 'triangle' as const },
  { name: 'Drum', how: 'Dipukul dengan stik untuk menjaga ketukan irama.', freq: 140, type: 'drum' as const },
  { name: 'Seruling', how: 'Ditiup lembut menghasilkan suara angin yang merdu.', freq: 659.25, type: 'sine' as const },
  { name: 'Xilofon', how: 'Dipukul bilah kayunya menghasilkan nada ceria.', freq: 783.99, type: 'sine' as const },
];

export const MusicModule: React.FC<MusicModuleProps> = ({ onCompleteActivity }) => {
  const [playedNotes, setPlayedNotes] = useState<string[]>([]);
  const [rhythmBeats, setRhythmBeats] = useState(0);
  const [guessTarget, setGuessTarget] = useState(INSTRUMENTS[0]);
  const [guessMsg, setGuessMsg] = useState('');

  const playInstrumentSound = (inst: (typeof INSTRUMENTS)[number]) => {
    if (inst.type === 'drum') {
      soundEngine.playDrum();
    } else {
      soundEngine.playTone(inst.freq, 0.45, inst.type, 0.22);
    }
  };

  return (
    <div className="space-y-6">
      {/* Rainbow Piano */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
            <Music className="h-6 w-6 text-orange-500" />
            <span>Piano Pelangi Ceria</span>
          </div>
          <button
            type="button"
            onClick={() => {
              [0, 2, 4, 7].forEach((kIdx, i) => {
                setTimeout(() => soundEngine.playNote(PIANO_KEYS[kIdx].freq), i * 220);
              });
            }}
            className="rounded-2xl bg-orange-100 px-4 py-2 text-xs font-bold text-orange-800 hover:bg-orange-200"
          >
            Putar Melodi Contoh
          </button>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5">
          {PIANO_KEYS.map((k) => (
            <button
              key={k.note}
              type="button"
              onClick={() => {
                soundEngine.playNote(k.freq);
                setPlayedNotes((prev) => [...prev.slice(-7), k.note]);
              }}
              className="tactile-btn flex h-36 flex-col items-center justify-end rounded-3xl border-b-8 border-black/15 pb-4 font-display text-lg font-bold text-white shadow-md"
              style={{ backgroundColor: k.color }}
            >
              {k.note}
            </button>
          ))}
        </div>

        {playedNotes.length > 0 && (
          <div className="text-xs font-bold text-slate-500">
            Nada dimainkan: {playedNotes.join(' - ')}
          </div>
        )}
      </div>

      {/* Instruments & Rhythm */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
          <h3 className="font-display text-xl font-bold text-slate-900">Mengenal & Menebak Alat Musik</h3>
          <div className="grid grid-cols-2 gap-3">
            {INSTRUMENTS.map((inst) => (
              <button
                key={inst.name}
                type="button"
                onClick={() => {
                  playInstrumentSound(inst);
                  soundEngine.speak(`${inst.name}. ${inst.how}`);
                  if (inst.name === guessTarget.name) {
                    setGuessMsg(`Hebat! Itu memang suara ${inst.name}!`);
                  }
                }}
                className="tactile-btn rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left hover:border-orange-400"
              >
                <div className="font-display text-lg font-bold text-slate-900">{inst.name}</div>
                <p className="mt-1 text-xs text-slate-600">{inst.how}</p>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-amber-50 border border-amber-200 p-4">
            <button
              type="button"
              onClick={() => {
                const pick = INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
                setGuessTarget(pick);
                setGuessMsg('Ayo ketuk kartu alat musik yang suaranya baru saja berbunyi!');
                playInstrumentSound(pick);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
            >
              <Volume2 className="h-4 w-4" /> Bunyikan Tebakan Suara
            </button>
            {guessMsg && <span className="text-xs font-bold text-amber-900">{guessMsg}</span>}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-display text-xl font-bold text-slate-900">Musik & Gerak: Ketuk Irama</h3>
            <p className="mt-1 text-sm text-slate-600">
              Ajak anak bertepuk tangan atau melompat kecil mengikuti ketukan drum ceria!
            </p>
          </div>

          <div className="flex flex-col items-center justify-center rounded-3xl bg-orange-50 border border-orange-200 p-6">
            <button
              type="button"
              onClick={() => {
                soundEngine.playDrum();
                setRhythmBeats((b) => b + 1);
              }}
              className="tactile-btn flex h-24 w-24 items-center justify-center rounded-full bg-orange-500 text-white shadow-lg hover:bg-orange-600"
              aria-label="Ketuk Drum Irama"
            >
              <Drum className="h-10 w-10" />
            </button>
            <div className="mt-3 font-display text-lg font-bold text-orange-900 tabular-nums">
              Ketukan Irama: {rhythmBeats}x
            </div>
          </div>

          <button
            type="button"
            onClick={() => onCompleteActivity('act-music-piano', 3)}
            className="tactile-btn inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Check className="h-4 w-4" /> Selesai Bermain Musik!
          </button>
        </div>
      </div>
    </div>
  );
};
