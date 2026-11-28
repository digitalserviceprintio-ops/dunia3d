import React, { useState } from 'react';
import { Check, Delete, Volume2 } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface AlphabetModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const VOWELS = new Set(['A', 'I', 'U', 'E', 'O']);

const WORD_HINTS: Record<string, string> = {
  A: 'Apel', B: 'Bola', C: 'Ceri', D: 'Domba', E: 'Elang', F: 'Foto', G: 'Gajah',
  H: 'Harimau', I: 'Ikan', J: 'Jeruk', K: 'Kucing', L: 'Lampu', M: 'Mangga',
  N: 'Nanas', O: 'Obat', P: 'Pesawat', Q: 'Quran', R: 'Rumah', S: 'Singa',
  T: 'Topi', U: 'Ular', V: 'Vas', W: 'Wortel', X: 'Xilofon', Y: 'Yoyo', Z: 'Zebra',
};

const SPELL_WORDS = [
  { word: 'APEL', clue: 'Buah merah manis renyah' },
  { word: 'BUKU', clue: 'Tempat membaca cerita seru' },
  { word: 'BOLA', clue: 'Mainan bulat yang dipantulkan' },
  { word: 'IKAN', clue: 'Hewan yang berenang di air' },
];

export const AlphabetModule: React.FC<AlphabetModuleProps> = ({ onCompleteActivity }) => {
  const [tab, setTab] = useState<'az' | 'vowels' | 'spell'>('az');
  const [activeLetter, setActiveLetter] = useState('A');
  const [spellIdx, setSpellIdx] = useState(0);
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState('');

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const currentSpell = SPELL_WORDS[spellIdx];

  const handleAddLetter = (ch: string) => {
    soundEngine.playPop();
    soundEngine.speak(ch);
    const next = typed + ch;
    setTyped(next);
    if (next === currentSpell.word) {
      soundEngine.playSuccess();
      soundEngine.speak(`Hebat! Kamu berhasil mengeja ${currentSpell.word}!`);
      setFeedback(`Pintar! Kata ${currentSpell.word} berhasil dieja!`);
      if (spellIdx + 1 < SPELL_WORDS.length) {
        setTimeout(() => {
          setSpellIdx((i) => i + 1);
          setTyped('');
          setFeedback('');
        }, 1000);
      } else {
        onCompleteActivity('act-alphabet-az', 3);
      }
    } else if (next.length >= currentSpell.word.length) {
      soundEngine.playEncourage();
      setFeedback(`Hampir tepat! Yuk susun huruf menjadi ${currentSpell.word}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: 'az', label: 'Huruf A–Z' },
          { id: 'vowels', label: 'Huruf Vokal' },
          { id: 'spell', label: 'Mengeja Kata' },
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

      {tab === 'az' && (
        <div className="space-y-5">
          <div className="grid grid-cols-5 sm:grid-cols-9 gap-2.5">
            {letters.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => {
                  setActiveLetter(ch);
                  soundEngine.playPop();
                  soundEngine.speak(`Huruf ${ch}, untuk ${WORD_HINTS[ch]}`);
                }}
                className={`tactile-btn rounded-2xl border-2 py-3.5 font-display text-2xl font-bold transition ${
                  activeLetter === ch
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : VOWELS.has(ch)
                      ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                      : 'border-slate-200 bg-white text-slate-900'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-white p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500 font-display text-4xl font-bold text-white">
                {activeLetter}
              </div>
              <div>
                <div className="font-display text-2xl font-bold text-slate-900">
                  {activeLetter} untuk {WORD_HINTS[activeLetter]}
                </div>
                <div className="text-sm text-slate-600">
                  {VOWELS.has(activeLetter) ? 'Termasuk Huruf Vokal' : 'Termasuk Huruf Konsonan'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCompleteActivity('act-alphabet-az', 3)}
              className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
            >
              <Check className="h-4 w-4" /> Selesai Membaca A–Z
            </button>
          </div>
        </div>
      )}

      {tab === 'vowels' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <h3 className="font-display text-2xl font-bold text-slate-900">5 Huruf Vokal Utama</h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {['A', 'I', 'U', 'E', 'O'].map((v, idx) => (
              <button
                key={v}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(`Huruf vokal ${v}, seperti ${WORD_HINTS[v]}`);
                }}
                className="tactile-btn rounded-3xl border-2 border-amber-300 bg-amber-50 p-6 text-center hover:bg-amber-100"
              >
                <div className="font-display text-5xl font-bold text-amber-700">{v}</div>
                <div className="mt-2 text-sm font-bold text-slate-800">{WORD_HINTS[v]}</div>
                <div className="text-xs text-slate-500">Vokal #{idx + 1}</div>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onCompleteActivity('act-alphabet-az', 3)}
            className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Check className="h-4 w-4" /> Aku Hafal Huruf Vokal!
          </button>
        </div>
      )}

      {tab === 'spell' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-emerald-600">
                Eja Kata {spellIdx + 1} dari {SPELL_WORDS.length}
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Susun huruf menjadi kata: {currentSpell.word}
              </h3>
              <p className="text-sm text-slate-600">Petunjuk: {currentSpell.clue}</p>
            </div>
            <button
              type="button"
              onClick={() => soundEngine.speak(`Ayo eja kata ${currentSpell.word}. ${currentSpell.clue}`)}
              className="rounded-2xl bg-sky-100 p-3 text-sky-700"
            >
              <Volume2 className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-3 rounded-3xl bg-sky-50 p-5 border border-sky-100">
            {currentSpell.word.split('').map((_, idx) => (
              <div
                key={idx}
                className="flex h-16 w-14 items-center justify-center rounded-2xl border-2 border-sky-300 bg-white font-display text-3xl font-bold text-slate-900"
              >
                {typed[idx] || '_'}
              </div>
            ))}
            <button
              type="button"
              onClick={() => setTyped((t) => t.slice(0, -1))}
              className="rounded-2xl bg-slate-200 p-3 text-slate-700 hover:bg-slate-300"
              aria-label="Hapus satu huruf"
            >
              <Delete className="h-5 w-5" />
            </button>
          </div>

          <div className="flex flex-wrap justify-center gap-2.5">
            {Array.from(new Set([...currentSpell.word.split(''), 'M', 'S', 'T'])).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => handleAddLetter(ch)}
                className="tactile-btn h-14 w-14 rounded-2xl border-2 border-slate-200 bg-white font-display text-2xl font-bold text-slate-900 hover:border-emerald-400"
              >
                {ch}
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
