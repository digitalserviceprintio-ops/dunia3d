import React, { useState } from 'react';
import { Check, Volume2 } from 'lucide-react';
import { soundEngine } from '../../lib/audio/soundEngine';

interface AnimalsModuleProps {
  onCompleteActivity: (activityId: string, stars: number) => void;
}

const ANIMALS_AND_NATURE = [
  { name: 'Gajah', category: 'Hewan Darat', sound: 'Preeeet! Gajah memiliki belalai panjang.', color: '#60A5FA' },
  { name: 'Kucing', category: 'Hewan Darat', sound: 'Meong! Kucing suka bermain bola benang.', color: '#FB923C' },
  { name: 'Ikan Paus', category: 'Hewan Laut', sound: 'Byuuur! Ikan paus berenang di lautan luas.', color: '#0EA5E9' },
  { name: 'Penyu', category: 'Hewan Laut', sound: 'Penyu berenang pelan dengan siripnya.', color: '#14B8A6' },
  { name: 'Kupu-kupu', category: 'Hewan Udara', sound: 'Kupu-kupu terbang hinggap di bunga.', color: '#EC4899' },
  { name: 'Burung Hantu', category: 'Hewan Udara', sound: 'Huuu! Burung terbang tinggi di langit.', color: '#A855F7' },
  { name: 'Apel Merah', category: 'Buah', sound: 'Apel segar kaya vitamin untuk tubuh.', color: '#EF4444' },
  { name: 'Wortel', category: 'Sayuran', sound: 'Wortel jingga membuat mata sehat.', color: '#F97316' },
];

const PLANT_PARTS = [
  { name: 'Bunga', desc: 'Bagian tanaman yang berwarna indah dan harum.' },
  { name: 'Daun', desc: 'Tempat tanaman memasak makanan dengan sinar matahari.' },
  { name: 'Buah', desc: 'Bagian lezat yang melindungi biji tanaman.' },
  { name: 'Batang', desc: 'Menopang tanaman agar berdiri tegak dan mengalirkan air.' },
  { name: 'Akar', desc: 'Menyerap air dan nutrisi dari dalam tanah.' },
];

export const AnimalsModule: React.FC<AnimalsModuleProps> = ({ onCompleteActivity }) => {
  const [filter, setFilter] = useState<string>('Semua');
  const [activePlantPart, setActivePlantPart] = useState(PLANT_PARTS[0]);
  const [tab, setTab] = useState<'explore' | 'plant'>('explore');

  const filtered = filter === 'Semua'
    ? ANIMALS_AND_NATURE
    : ANIMALS_AND_NATURE.filter((item) => item.category === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        <button
          type="button"
          onClick={() => {
            setTab('explore');
            soundEngine.playPop();
          }}
          className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold ${tab === 'explore' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
        >
          Hewan, Buah & Sayuran
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('plant');
            soundEngine.playPop();
          }}
          className={`flex-1 rounded-xl px-4 py-2.5 text-sm font-bold ${tab === 'plant' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
        >
          Bagian Tumbuhan
        </button>
      </div>

      {tab === 'explore' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['Semua', 'Hewan Darat', 'Hewan Laut', 'Hewan Udara', 'Buah', 'Sayuran'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setFilter(cat);
                  soundEngine.playPop();
                }}
                className={`rounded-2xl px-4 py-2 text-xs font-bold transition ${
                  filter === cat ? 'bg-emerald-500 text-white' : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(`${item.name}, ${item.category}. ${item.sound}`);
                }}
                className="tactile-btn flex flex-col items-start rounded-3xl border border-slate-200 bg-white p-5 text-left hover:border-emerald-400"
              >
                <div
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl text-white font-display text-xl font-bold"
                  style={{ backgroundColor: item.color }}
                >
                  {item.name[0]}
                </div>
                <div className="text-xs font-bold text-slate-500">{item.category}</div>
                <div className="font-display text-xl font-bold text-slate-900">{item.name}</div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.sound}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-emerald-600">
                  <Volume2 className="h-3.5 w-3.5" /> Dengarkan
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onCompleteActivity('act-animals-world', 3)}
            className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
          >
            <Check className="h-4 w-4" /> Aku Kenal Hewan & Alam!
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 rounded-3xl border border-slate-200 bg-white p-6 items-center">
          <div className="flex justify-center rounded-3xl bg-emerald-50 p-6 border border-emerald-100">
            <svg viewBox="0 0 240 280" className="h-64 w-56">
              {/* Tanah */}
              <rect x="0" y="210" width="240" height="70" rx="12" fill="#A16207" />
              {/* Akar */}
              <path
                d="M120 210 L100 245 M120 210 L120 255 M120 210 L142 245"
                stroke="#FDE68A"
                strokeWidth="7"
                strokeLinecap="round"
                className="cursor-pointer"
                onClick={() => {
                  setActivePlantPart(PLANT_PARTS[4]);
                  soundEngine.speak(PLANT_PARTS[4].name + '. ' + PLANT_PARTS[4].desc);
                }}
              />
              {/* Batang */}
              <rect
                x="113"
                y="90"
                width="14"
                height="120"
                rx="6"
                fill="#16A34A"
                className="cursor-pointer"
                onClick={() => {
                  setActivePlantPart(PLANT_PARTS[3]);
                  soundEngine.speak(PLANT_PARTS[3].name + '. ' + PLANT_PARTS[3].desc);
                }}
              />
              {/* Daun */}
              <ellipse
                cx="82"
                cy="140"
                rx="32"
                ry="14"
                transform="rotate(-20 82 140)"
                fill="#4ADE80"
                className="cursor-pointer"
                onClick={() => {
                  setActivePlantPart(PLANT_PARTS[1]);
                  soundEngine.speak(PLANT_PARTS[1].name + '. ' + PLANT_PARTS[1].desc);
                }}
              />
              {/* Buah */}
              <circle
                cx="148"
                cy="145"
                r="16"
                fill="#EF4444"
                className="cursor-pointer"
                onClick={() => {
                  setActivePlantPart(PLANT_PARTS[2]);
                  soundEngine.speak(PLANT_PARTS[2].name + '. ' + PLANT_PARTS[2].desc);
                }}
              />
              {/* Bunga */}
              <g
                className="cursor-pointer"
                onClick={() => {
                  setActivePlantPart(PLANT_PARTS[0]);
                  soundEngine.speak(PLANT_PARTS[0].name + '. ' + PLANT_PARTS[0].desc);
                }}
              >
                <circle cx="120" cy="60" r="18" fill="#FB7185" />
                <circle cx="100" cy="75" r="16" fill="#FB7185" />
                <circle cx="140" cy="75" r="16" fill="#FB7185" />
                <circle cx="120" cy="75" r="14" fill="#FACC15" />
              </g>
            </svg>
          </div>

          <div className="space-y-4">
            <h3 className="font-display text-2xl font-bold text-slate-900">Ketuk bagian tumbuhan pada gambar!</h3>
            <div className="flex flex-wrap gap-2">
              {PLANT_PARTS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => {
                    setActivePlantPart(p);
                    soundEngine.playPop();
                    soundEngine.speak(`${p.name}. ${p.desc}`);
                  }}
                  className={`rounded-2xl px-4 py-2 text-sm font-bold ${
                    activePlantPart.name === p.name ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
              <div className="font-display text-xl font-bold text-emerald-900">{activePlantPart.name}</div>
              <p className="mt-1 text-sm text-emerald-800">{activePlantPart.desc}</p>
            </div>
            <button
              type="button"
              onClick={() => onCompleteActivity('act-animals-world', 3)}
              className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-600"
            >
              <Check className="h-4 w-4" /> Aku Paham Bagian Tumbuhan!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
