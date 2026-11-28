import React, { useState } from 'react';
import { Award, Check, Sparkles, Star } from 'lucide-react';
import type { ChildProfile, ChildSummary } from '../../types';
import { api } from '../../lib/api/client';
import { soundEngine } from '../../lib/audio/soundEngine';

const STICKER_COLLECTION = [
  { id: 'st-star', name: 'Bintang Emas', minStars: 0, color: '#FACC15' },
  { id: 'st-rainbow', name: 'Pelangi Ceria', minStars: 3, color: '#EC4899' },
  { id: 'st-rocket', name: 'Roket Pintar', minStars: 6, color: '#38BDF8' },
  { id: 'st-flower', name: 'Bunga Taman', minStars: 10, color: '#4ADE80' },
  { id: 'st-crown', name: 'Mahkota Juara', minStars: 15, color: '#A855F7' },
  { id: 'st-music', name: 'Nada Gembira', minStars: 20, color: '#F97316' },
];

export const RewardsPage: React.FC<{ summary: ChildSummary | null; onGoHome?: () => void }> = ({
  summary,
  onGoHome,
}) => {
  const [placedStickers, setPlacedStickers] = useState<string[]>(['st-star']);

  if (!summary) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center space-y-4">
        <p className="text-slate-600 font-semibold">
          Belum ada data bintang anak. Buat atau pilih profil anak di Beranda untuk mulai mengumpulkan bintang!
        </p>
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="tactile-btn rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-white"
          >
            Kembali ke Beranda
          </button>
        )}
      </div>
    );
  }

  const pct = Math.min(100, Math.round((summary.totalStars / summary.nextLevelStars) * 100));

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6">
      <div className="rounded-3xl border border-amber-200 bg-white p-6 sm:p-8 storybook-shadow">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-amber-600">Level {summary.level} · {summary.child.name}</div>
            <h1 className="font-display text-3xl font-bold text-slate-900">{summary.levelTitle}</h1>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200 px-5 py-3">
            <Star className="h-7 w-7 fill-amber-400 text-amber-500" />
            <span className="font-display text-3xl font-bold text-amber-900 tabular-nums">{summary.totalStars}</span>
            <span className="text-sm font-bold text-amber-700">Bintang</span>
          </div>
        </div>

        <div className="mt-5">
          <div className="flex justify-between text-xs font-bold text-slate-600 mb-2 tabular-nums">
            <span>Progres menuju level berikutnya</span>
            <span>{summary.totalStars} / {summary.nextLevelStars} Bintang</span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-full bg-amber-100">
            <div className="h-full bg-amber-400 transition-all" style={{ width: `${Math.max(8, pct)}%` }} />
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-slate-900">Koleksi Lencana ({summary.achievements.length})</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {summary.achievements.map((ach) => (
            <div key={ach.id} className="flex items-start gap-4 rounded-3xl border border-emerald-200 bg-white p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <Award className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-lg font-bold text-slate-900">{ach.badge_name}</div>
                <p className="text-xs text-slate-600 mt-0.5">{ach.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Sticker Book */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
          <Sparkles className="h-6 w-6 text-pink-500" />
          <span>Buku Stiker Ceria</span>
        </div>
        <p className="text-sm text-slate-600">Ketuk stiker yang sudah terbuka untuk menempelkannya ke papan stiker!</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {STICKER_COLLECTION.map((st) => {
            const unlocked = summary.totalStars >= st.minStars;
            const placed = placedStickers.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  soundEngine.playPop();
                  setPlacedStickers((prev) =>
                    prev.includes(st.id) ? prev.filter((x) => x !== st.id) : [...prev, st.id]
                  );
                }}
                className={`tactile-btn flex flex-col items-center gap-2 rounded-3xl border-2 p-4 text-center ${
                  !unlocked
                    ? 'border-slate-200 bg-slate-50 opacity-50'
                    : placed
                      ? 'border-pink-400 bg-pink-50'
                      : 'border-slate-200 bg-white'
                }`}
              >
                <div
                  className="flex h-14 w-14 items-center justify-center rounded-2xl text-white font-display text-xl font-bold"
                  style={{ backgroundColor: unlocked ? st.color : '#94A3B8' }}
                >
                  ★
                </div>
                <div className="font-display text-sm font-bold text-slate-900">{st.name}</div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {unlocked ? (placed ? 'Tertempel' : 'Ketuk tempel') : `Butuh ${st.minStars} ★`}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Activity History */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="font-display text-xl font-bold text-slate-900">Riwayat Aktivitas Terakhir</h2>
        {summary.progress.length === 0 ? (
          <p className="text-sm text-slate-500">Belum ada riwayat aktivitas. Yuk main di Dunia 3D!</p>
        ) : (
          <div className="space-y-2">
            {summary.progress.slice(-8).reverse().map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                <span className="font-semibold text-slate-800 capitalize">
                  Aktivitas {p.category_slug || p.activity_id}
                </span>
                <span className="font-bold text-amber-600 tabular-nums">+{p.stars} Bintang</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface ProfilePageProps {
  childrenList: ChildProfile[];
  activeChild: ChildProfile | null;
  summary: ChildSummary | null;
  onSelectChild: (child: ChildProfile) => void;
  onAvatarUpdated: () => void;
  onGoHome?: () => void;
}

const AVATARS = [
  { id: 'ceri', label: 'Ceri Penjelajah', color: '#38BDF8' },
  { id: 'kucing', label: 'Kucing Oranye', color: '#FB923C' },
  { id: 'kelinci', label: 'Kelinci Putih', color: '#EC4899' },
  { id: 'singa', label: 'Singa Ceria', color: '#FACC15' },
  { id: 'astronot', label: 'Astronot Bintang', color: '#A855F7' },
];

export const ChildProfilePage: React.FC<ProfilePageProps> = ({
  childrenList,
  activeChild,
  summary,
  onSelectChild,
  onAvatarUpdated,
  onGoHome,
}) => {
  const [saving, setSaving] = useState(false);

  if (!activeChild) {
    return (
      <div className="mx-auto max-w-lg p-8 text-center space-y-4">
        <p className="text-slate-600 font-semibold">Buat atau pilih profil anak terlebih dahulu.</p>
        {onGoHome && (
          <button
            type="button"
            onClick={onGoHome}
            className="tactile-btn rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-white"
          >
            Ke Beranda Anak
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="rounded-3xl border border-sky-200 bg-white p-6 sm:p-8 storybook-shadow flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-sky-500 font-display text-3xl font-bold text-white uppercase">
            {activeChild.name[0]}
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-slate-900">{activeChild.name}</h1>
            <p className="text-sm text-slate-600">
              {summary?.levelTitle || 'Petualang Pemula'} · Tahun Lahir {activeChild.birth_year}
            </p>
          </div>
        </div>
        <div className="text-right tabular-nums">
          <div className="font-display text-3xl font-bold text-amber-500">{summary?.totalStars ?? 0} ★</div>
          <div className="text-xs font-bold text-slate-500">{summary?.progress.length ?? 0} Aktivitas Selesai</div>
        </div>
      </div>

      {/* Choose Avatar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Pilih Karakter Avatar Favoritmu</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {AVATARS.map((av) => {
            const selected = activeChild.avatar === av.id;
            return (
              <button
                key={av.id}
                type="button"
                disabled={saving}
                onClick={async () => {
                  setSaving(true);
                  soundEngine.playPop();
                  try {
                    await api.updateChildAvatar(activeChild.id, av.id);
                    onAvatarUpdated();
                  } finally {
                    setSaving(false);
                  }
                }}
                className={`tactile-btn flex flex-col items-center gap-2 rounded-3xl border-2 p-4 ${
                  selected ? 'border-sky-500 bg-sky-50' : 'border-slate-200 bg-white'
                }`}
              >
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl text-white font-display font-bold"
                  style={{ backgroundColor: av.color }}
                >
                  {selected ? <Check className="h-5 w-5" /> : av.label[0]}
                </div>
                <span className="text-xs font-bold text-slate-800">{av.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Switch Child Profile */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Ganti Profil Anak</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {childrenList.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onSelectChild(c);
              }}
              className={`tactile-btn rounded-2xl border-2 p-4 text-left ${
                c.id === activeChild.id ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="font-display text-lg font-bold text-slate-900">{c.name}</div>
              <div className="text-xs text-slate-600 tabular-nums">{c.total_stars || 0} Bintang · Avatar {c.avatar}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
