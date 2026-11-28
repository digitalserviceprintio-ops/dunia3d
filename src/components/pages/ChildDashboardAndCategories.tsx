import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Clock,
  Compass,
  Download,
  Palette,
  Puzzle,
  Settings,
  Star,
  User,
} from 'lucide-react';
import type { AppRoute, ChildProfile, CurriculumBundle, LearningCategory } from '../../types';
import { CeriMascot2D } from '../mascot/CeriMascot2D';
import { api, getDownloadedOfflineSlugs, saveOfflineCategoryPack } from '../../lib/api/client';
import { soundEngine } from '../../lib/audio/soundEngine';

const CATEGORY_ART: Record<string, string> = {
  animals: '/src/assets/images/category_animals_nature_1795874998545.jpg',
  vehicles: '/src/assets/images/category_vehicles_jobs_1795874998957.jpg',
};

interface ChildDashboardProps {
  childrenList: ChildProfile[];
  activeChild: ChildProfile | null;
  categories: LearningCategory[];
  dailyLimitMinutes: number;
  minutesUsed: number;
  onSelectChild: (child: ChildProfile) => void;
  onChildCreated: (child: ChildProfile) => void;
  onNavigate: (route: AppRoute) => void;
}

export const ChildDashboard: React.FC<ChildDashboardProps> = ({
  childrenList,
  activeChild,
  categories,
  dailyLimitMinutes,
  minutesUsed,
  onSelectChild,
  onChildCreated,
  onNavigate,
}) => {
  const timeExceeded = minutesUsed >= dailyLimitMinutes;
  const [newChildName, setNewChildName] = useState('');
  const [newChildYear, setNewChildYear] = useState(2021);
  const [creatingChild, setCreatingChild] = useState(false);
  const [childError, setChildError] = useState('');

  const handleQuickCreateChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChildName.trim()) return;
    setCreatingChild(true);
    setChildError('');
    try {
      const res = await api.createChild({
        name: newChildName.trim(),
        avatar: 'ceri',
        birth_year: newChildYear,
      });
      setNewChildName('');
      soundEngine.playSuccess();
      onChildCreated(res.child);
    } catch (err) {
      setChildError(err instanceof Error ? err.message : 'Gagal membuat profil anak.');
    } finally {
      setCreatingChild(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 p-4 sm:p-6">
      {/* Child Profile Switcher & Daily Limit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-sky-200 bg-white p-5 storybook-shadow">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold text-slate-500">Profil Anak:</span>
          {childrenList.length === 0 ? (
            <span className="text-xs font-bold text-amber-700">Belum ada profil anak</span>
          ) : (
            childrenList.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(`Halo ${c.name}! Ayo belajar bersama Ceri!`);
                  onSelectChild(c);
                }}
                className={`tactile-btn inline-flex items-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-bold ${
                  activeChild?.id === c.id
                    ? 'border-sky-500 bg-sky-50 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-sky-300'
                }`}
              >
                <span>{c.name}</span>
                <span className="text-xs text-amber-600 tabular-nums">{c.total_stars || 0} ★</span>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-600 tabular-nums">
            <Clock className="h-4 w-4 text-sky-500" />
            <span>Waktu Bermain: {minutesUsed}/{dailyLimitMinutes} menit</span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/profile')}
            className="rounded-2xl bg-slate-100 p-2.5 text-slate-700 hover:bg-slate-200"
            aria-label="Profil Anak"
          >
            <User className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/settings')}
            className="rounded-2xl bg-slate-100 p-2.5 text-slate-700 hover:bg-slate-200"
            aria-label="Pengaturan"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </div>

      {childrenList.length === 0 && (
        <form
          onSubmit={handleQuickCreateChild}
          className="rounded-3xl border-2 border-amber-300 bg-amber-50 p-6 space-y-4"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">Buat Profil Anak Pertama</h2>
            <p className="text-sm text-slate-700">
              Tambahkan profil anak untuk menyimpan bintang, lencana, dan karya gambar.
            </p>
          </div>
          {childError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-800">
              {childError}
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <input
              required
              value={newChildName}
              onChange={(e) => setNewChildName(e.target.value)}
              placeholder="Nama Panggilan Anak (misal: Bintang)"
              className="flex-1 min-w-[200px] rounded-2xl border border-amber-200 bg-white px-4 py-2.5 text-sm font-semibold focus:border-sky-400 focus:outline-none"
            />
            <input
              type="number"
              min={2016}
              max={2025}
              value={newChildYear}
              onChange={(e) => setNewChildYear(Number(e.target.value))}
              className="w-28 rounded-2xl border border-amber-200 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums"
            />
            <button
              type="submit"
              disabled={creatingChild}
              className="tactile-btn rounded-2xl bg-emerald-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              {creatingChild ? 'Menyimpan...' : 'Simpan & Mulai'}
            </button>
          </div>
        </form>
      )}

      {timeExceeded && (
        <div className="rounded-3xl border border-amber-300 bg-amber-50 p-5 text-sm font-bold text-amber-900">
          Waktunya istirahat sejenak! Batas bermain harian ({dailyLimitMinutes} menit) sudah tercapai. Orang tua dapat menyesuaikan batas waktu di Portal Orang Tua.
        </div>
      )}

      {/* Hero Split: Ceri Greeting + 3D World Entry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-[2rem] bg-gradient-to-br from-sky-500 to-sky-600 p-6 sm:p-8 text-white shadow-xl">
          <div className="space-y-3">
            <div className="text-xs font-bold text-sky-100">
              Selamat Datang, {activeChild?.name || 'Teman Kecil'}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight [text-wrap:balance]">
              Masuk ke Pulau Dunia Ceria 3D 2R!
            </h1>
            <p className="text-sm sm:text-base text-sky-50 max-w-xl">
              Ketuk Rumah Warna, Taman Angka, Studio Seni, atau Panggung Musik langsung di dalam dunia taman bermain 3D interaktif.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccess();
                onNavigate('/world');
              }}
              className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-6 py-3.5 font-display text-lg font-bold text-slate-900 shadow-md hover:bg-amber-300"
            >
              <Compass className="h-5 w-5" /> Buka Dunia 3D
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onNavigate('/drawing');
              }}
              className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-white/15 border border-white/30 px-5 py-3.5 font-display text-base font-bold text-white hover:bg-white/25"
            >
              <Palette className="h-5 w-5" /> Studio Menggambar
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col justify-between gap-4 rounded-[2rem] border border-sky-200 bg-white p-6 storybook-shadow">
          <CeriMascot2D
            mood="happy"
            size="md"
            message={`Halo ${activeChild?.name || 'Teman'}! Hari ini kita mau belajar apa bersama Ceri?`}
          />

          <div className="grid grid-cols-3 gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/puzzle')}
              className="tactile-btn flex flex-col items-center gap-1.5 rounded-2xl bg-pink-50 border border-pink-100 p-3 text-center hover:bg-pink-100"
            >
              <Puzzle className="h-6 w-6 text-pink-600" />
              <span className="text-xs font-bold text-slate-800">Puzzle</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/rewards')}
              className="tactile-btn flex flex-col items-center gap-1.5 rounded-2xl bg-amber-50 border border-amber-100 p-3 text-center hover:bg-amber-100"
            >
              <Award className="h-6 w-6 text-amber-600" />
              <span className="text-xs font-bold text-slate-800">Reward</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/learning')}
              className="tactile-btn flex flex-col items-center gap-1.5 rounded-2xl bg-emerald-50 border border-emerald-100 p-3 text-center hover:bg-emerald-100"
            >
              <BookOpen className="h-6 w-6 text-emerald-600" />
              <span className="text-xs font-bold text-slate-800">10 Modul</span>
            </button>
          </div>
        </div>
      </div>

      {/* 10 Learning Modules Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-slate-900">10 Dunia Belajar Anak</h2>
          <span className="text-xs font-bold text-slate-500 tabular-nums">{categories.length} Kategori Aktif</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {categories.map((cat) => {
            const art = CATEGORY_ART[cat.slug];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  soundEngine.playPop();
                  soundEngine.speak(`Ayo belajar ${cat.name} di ${cat.building_name}!`);
                  if (cat.slug === 'drawing') onNavigate('/drawing');
                  else if (cat.slug === 'puzzle') onNavigate('/puzzle');
                  else onNavigate(`/learning/${cat.slug}`);
                }}
                className="tactile-btn group flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white text-left hover:border-sky-400 storybook-shadow"
              >
                {art ? (
                  <img
                    src={art}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="h-28 w-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-28 w-full items-center justify-center font-display text-3xl font-bold text-white"
                    style={{ backgroundColor: cat.color_hex }}
                  >
                    {cat.building_name.split(' ')[0]}
                  </div>
                )}

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="text-xs font-bold text-slate-500">{cat.building_name}</div>
                    <h3 className="font-display text-lg font-bold text-slate-900 group-hover:text-sky-600">
                      {cat.name}
                    </h3>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs font-bold text-sky-600">
                    <span>Main Sekarang</span>
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface CategoriesPageProps {
  curriculum: CurriculumBundle;
  onSelectCategory: (slug: string) => void;
}

export const CategoriesPage: React.FC<CategoriesPageProps> = ({ curriculum, onSelectCategory }) => {
  const [downloaded, setDownloaded] = useState<string[]>(getDownloadedOfflineSlugs());

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-slate-900">Semua Kategori Pembelajaran</h1>
        <p className="text-sm text-slate-600">
          Pilih tema belajar atau simpan materi agar tetap bisa dimainkan secara offline.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {curriculum.categories.map((cat) => {
          const catLessons = curriculum.lessons.filter((l) => l.category_id === cat.id);
          const isOffline = downloaded.includes(cat.slug);
          return (
            <div
              key={cat.id}
              className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 storybook-shadow"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold" style={{ color: cat.color_hex }}>
                    {cat.building_name}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      saveOfflineCategoryPack(cat.slug, curriculum);
                      setDownloaded(getDownloadedOfflineSlugs());
                      soundEngine.playPop();
                    }}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1 text-xs font-bold ${
                      isOffline ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isOffline ? 'Tersedia Offline' : 'Simpan Offline'}
                  </button>
                </div>

                <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">{cat.name}</h2>
                <p className="mt-1 text-sm text-slate-600">{cat.description}</p>

                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                  {catLessons.map((l) => (
                    <span key={l.id}>· {l.title}</span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectCategory(cat.slug)}
                className="tactile-btn mt-5 w-full rounded-2xl py-3 font-display text-base font-bold text-white"
                style={{ backgroundColor: cat.color_hex }}
              >
                Buka Aktivitas {cat.name}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
