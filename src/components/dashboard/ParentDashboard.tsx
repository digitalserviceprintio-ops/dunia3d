import React, { useEffect, useState } from 'react';
import { Award, Clock, Edit3, LogOut, Plus, Star, Trash2, Users } from 'lucide-react';
import type { LearningCategory, ParentAnalytics, Profile } from '../../types';
import { api } from '../../lib/api/client';

interface ParentDashboardProps {
  user: Profile;
  categories: LearningCategory[];
  onLogout: () => void;
  onRefreshChildren: () => void;
}

const AVATAR_OPTIONS = ['ceri', 'kucing', 'kelinci', 'singa', 'astronot'];

export const ParentDashboard: React.FC<ParentDashboardProps> = ({
  user,
  categories,
  onLogout,
  onRefreshChildren,
}) => {
  const [analytics, setAnalytics] = useState<ParentAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Child form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [childName, setChildName] = useState('');
  const [childAvatar, setChildAvatar] = useState('ceri');
  const [birthYear, setBirthYear] = useState(2021);
  const [saving, setSaving] = useState(false);

  const loadAnalytics = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getParentAnalytics();
      setAnalytics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat analitik.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics();
  }, []);

  const handleSaveChild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childName.trim()) return;
    setSaving(true);
    try {
      if (editingId) {
        await api.updateChild(editingId, { name: childName.trim(), avatar: childAvatar, birth_year: birthYear });
      } else {
        await api.createChild({ name: childName.trim(), avatar: childAvatar, birth_year: birthYear });
      }
      setChildName('');
      setEditingId(null);
      await loadAnalytics();
      onRefreshChildren();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan profil anak.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteChild = async (id: string) => {
    try {
      await api.deleteChild(id);
      await loadAnalytics();
      onRefreshChildren();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus profil anak.');
    }
  };

  const toggleSetting = async (patch: Partial<ParentAnalytics['settings']>) => {
    if (!analytics) return;
    try {
      const res = await api.updateSettings(patch);
      setAnalytics({ ...analytics, settings: res.settings });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui pengaturan.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-6 text-center text-slate-600">
        Memuat Dashboard Guru & Orang Tua...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold text-sky-600">
            Dashboard {user.role === 'teacher' ? 'Guru TK' : 'Orang Tua'} · {user.email}
          </p>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Halo, {user.full_name}
          </h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <LogOut className="h-4 w-4" /> Keluar
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold text-rose-800">
          {error}
        </div>
      )}

      {analytics && (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Users className="h-4 w-4 text-sky-500" /> Profil Anak
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.children.length}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Award className="h-4 w-4 text-emerald-500" /> Total Aktivitas
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.totalActivities}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Clock className="h-4 w-4 text-purple-500" /> Materi Selesai
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.completedLessons}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                <Star className="h-4 w-4 text-amber-500" /> Total Bintang
              </div>
              <div className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
                {analytics.totalStars}
              </div>
            </div>
          </div>

          {/* Child Profile Manager */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveChild}
              className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 space-y-4"
            >
              <h2 className="font-display text-xl font-bold text-slate-900">
                {editingId ? 'Edit Profil Anak' : 'Tambah Profil Anak'}
              </h2>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Nama Panggilan Anak</label>
                <input
                  type="text"
                  required
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  placeholder="Misal: Kiki"
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Tahun Lahir</label>
                <input
                  type="number"
                  min={2016}
                  max={2025}
                  value={birthYear}
                  onChange={(e) => setBirthYear(Number(e.target.value))}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold focus:border-sky-400 focus:outline-none tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Pilih Avatar</label>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setChildAvatar(av)}
                      className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize ${
                        childAvatar === av ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-600"
                >
                  <Plus className="h-4 w-4" />
                  {editingId ? 'Simpan Perubahan' : 'Tambah Anak'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setChildName('');
                    }}
                    className="rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-700"
                  >
                    Batal
                  </button>
                )}
              </div>
            </form>

            <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Daftar Anak Terdaftar</h2>
              <div className="space-y-3">
                {analytics.children.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-4"
                  >
                    <div>
                      <div className="font-display text-lg font-bold text-slate-900">{c.name}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        Avatar: {c.avatar} · Lahir {c.birth_year} · {c.total_stars || 0} Bintang · {c.completed_count || 0} Aktivitas
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(c.id);
                          setChildName(c.name);
                          setChildAvatar(c.avatar);
                          setBirthYear(c.birth_year);
                        }}
                        className="rounded-xl bg-white border border-slate-200 p-2 text-slate-700 hover:bg-sky-50"
                        aria-label={`Edit ${c.name}`}
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChild(c.id)}
                        className="rounded-xl bg-white border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                        aria-label={`Hapus ${c.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Category Progress Chart */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Grafik Perkembangan per Kategori Pembelajaran
            </h2>
            <div className="space-y-3">
              {analytics.categoryBreakdown.map((item) => {
                const maxVal = Math.max(5, ...analytics.categoryBreakdown.map((x) => x.starsEarned));
                const widthPct = Math.min(100, Math.round((item.starsEarned / maxVal) * 100));
                return (
                  <div key={item.slug} className="grid grid-cols-12 items-center gap-3 text-sm">
                    <div className="col-span-5 sm:col-span-4 font-semibold text-slate-800 truncate">
                      {item.name}
                    </div>
                    <div className="col-span-5 sm:col-span-6 h-5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(4, widthPct)}%`,
                          backgroundColor: item.colorHex,
                        }}
                      />
                    </div>
                    <div className="col-span-2 text-right font-mono text-xs font-bold text-slate-600 tabular-nums">
                      {item.starsEarned} ★ ({item.completedCount})
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Parental Controls & Settings */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">Kontrol Orang Tua & Durasi</h2>
              <div>
                <div className="flex justify-between text-sm font-bold text-slate-700 mb-2">
                  <span>Batas Durasi Belajar Harian</span>
                  <span className="tabular-nums text-sky-600">{analytics.settings.daily_limit_minutes} Menit</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={120}
                  step={5}
                  value={analytics.settings.daily_limit_minutes}
                  onChange={(e) => toggleSetting({ daily_limit_minutes: Number(e.target.value) })}
                  className="w-full accent-sky-500"
                />
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => toggleSetting({ sound_enabled: !analytics.settings.sound_enabled })}
                  className={`rounded-2xl px-4 py-2.5 text-xs font-bold ${
                    analytics.settings.sound_enabled ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Efek Suara: {analytics.settings.sound_enabled ? 'Aktif' : 'Nonaktif'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleSetting({ music_enabled: !analytics.settings.music_enabled })}
                  className={`rounded-2xl px-4 py-2.5 text-xs font-bold ${
                    analytics.settings.music_enabled ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  Musik Latar: {analytics.settings.music_enabled ? 'Aktif' : 'Nonaktif'}
                </button>
              </div>

              <div>
                <div className="text-xs font-bold text-slate-500 mb-2">Aktifkan / Nonaktifkan Kategori untuk Anak:</div>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const isDisabled = analytics.settings.disabled_categories.includes(cat.slug);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          const next = isDisabled
                            ? analytics.settings.disabled_categories.filter((s) => s !== cat.slug)
                            : [...analytics.settings.disabled_categories, cat.slug];
                          toggleSetting({ disabled_categories: next });
                        }}
                        className={`rounded-xl px-3 py-1.5 text-xs font-bold border ${
                          !isDisabled
                            ? 'border-sky-300 bg-sky-50 text-sky-900'
                            : 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-900">
                Galeri Gambar Anak ({analytics.drawings.length})
              </h2>
              {analytics.drawings.length === 0 ? (
                <p className="text-sm text-slate-500">Belum ada gambar yang disimpan anak dari Studio Menggambar.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 max-h-72 overflow-y-auto">
                  {analytics.drawings.map((d) => (
                    <div key={d.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                      <img src={d.image_url} alt={d.title} referrerPolicy="no-referrer" className="h-28 w-full object-contain bg-white" />
                      <div className="p-2 text-xs font-bold text-slate-800 truncate">{d.title}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
