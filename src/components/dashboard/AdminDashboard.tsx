import React, { useEffect, useState } from 'react';
import { LogOut, Plus, Trash2 } from 'lucide-react';
import type {
  AdminStats,
  AssetRecord,
  LearningCategory,
  Lesson,
  Profile,
  Question,
} from '../../types';
import { api } from '../../lib/api/client';

interface AdminDashboardProps {
  user: Profile;
  onLogout: () => void;
  onCurriculumChanged: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  user,
  onLogout,
  onCurriculumChanged,
}) => {
  const [tab, setTab] = useState<'categories' | 'lessons' | 'questions' | 'assets' | 'users'>('categories');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [categories, setCategories] = useState<LearningCategory[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [activities, setActivities] = useState<Array<{ id: string; title: string }>>([]);
  const [error, setError] = useState('');

  // Form states
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catBuilding, setCatBuilding] = useState('');

  const [lesTitle, setLesTitle] = useState('');
  const [lesCatId, setLesCatId] = useState('');

  const [qText, setQText] = useState('');
  const [qActId, setQActId] = useState('');
  const [qOpts, setQOpts] = useState('Merah,Biru,Kuning,Hijau');
  const [qAns, setQAns] = useState('Merah');

  const [astName, setAstName] = useState('');
  const [astUrl, setAstUrl] = useState('');
  const [astBucket, setAstBucket] = useState<AssetRecord['bucket']>('learning-images');

  const loadOverview = async () => {
    setError('');
    try {
      const data = await api.getAdminOverview();
      setStats(data.stats);
      setCategories(data.categories);
      setLessons(data.lessons);
      setQuestions(data.questions);
      setAssets(data.assets);
      setUsers(data.users);
      setActivities(data.activities);
      if (!lesCatId && data.categories[0]) setLesCatId(data.categories[0].id);
      if (!qActId && data.activities[0]) setQActId(data.activities[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data admin.');
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs font-semibold text-purple-600">Dashboard Administrator · {user.email}</p>
          <h1 className="font-display text-3xl font-bold text-slate-900">Manajemen Kurikulum & Aset</h1>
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

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Pengguna', val: stats.totalUsers },
            { label: 'Anak', val: stats.totalChildren },
            { label: 'Kategori', val: stats.totalCategories },
            { label: 'Materi', val: stats.totalLessons },
            { label: 'Progres Tersimpan', val: stats.totalProgress },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-bold text-slate-500">{s.label}</div>
              <div className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{s.val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2 rounded-2xl bg-slate-100 p-1.5">
        {[
          { id: 'categories', label: 'Kategori' },
          { id: 'lessons', label: 'Materi' },
          { id: 'questions', label: 'Soal & Jawaban' },
          { id: 'assets', label: 'Aset & Bucket' },
          { id: 'users', label: 'Pengguna' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`flex-1 rounded-xl px-4 py-2 text-sm font-bold whitespace-nowrap ${
              tab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'categories' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              try {
                await api.adminCreateCategory({ name: catName, slug: catSlug, building_name: catBuilding || catName });
                setCatName('');
                setCatSlug('');
                setCatBuilding('');
                await loadOverview();
                onCurriculumChanged();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Gagal menambah kategori.');
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-3xl border border-slate-200 bg-white p-4"
          >
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nama Kategori"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              value={catSlug}
              onChange={(e) => setCatSlug(e.target.value)}
              placeholder="Slug (mis. sains)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              value={catBuilding}
              onChange={(e) => setCatBuilding(e.target.value)}
              placeholder="Nama Bangunan 3D"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-white hover:bg-sky-600"
            >
              <Plus className="h-4 w-4" /> Tambah Kategori
            </button>
          </form>

          <div className="space-y-2">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div>
                  <div className="font-bold text-slate-900">{c.name} · <span className="text-sky-600">{c.building_name}</span></div>
                  <div className="text-xs text-slate-500">/{c.slug}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.adminDeleteCategory(c.id);
                      await loadOverview();
                      onCurriculumChanged();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal menghapus kategori.');
                    }
                  }}
                  className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                  aria-label={`Hapus ${c.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'lessons' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              try {
                await api.adminCreateLesson({ category_id: lesCatId, title: lesTitle, difficulty: 'mudah' });
                setLesTitle('');
                await loadOverview();
                onCurriculumChanged();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Gagal menambah materi.');
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-3xl border border-slate-200 bg-white p-4"
          >
            <select
              value={lesCatId}
              onChange={(e) => setLesCatId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <input
              required
              value={lesTitle}
              onChange={(e) => setLesTitle(e.target.value)}
              placeholder="Judul Materi Baru"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-white hover:bg-sky-600"
            >
              <Plus className="h-4 w-4" /> Tambah Materi
            </button>
          </form>

          <div className="space-y-2">
            {lessons.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div>
                  <div className="font-bold text-slate-900">{l.title}</div>
                  <div className="text-xs text-slate-500">Tingkat: {l.difficulty}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.adminDeleteLesson(l.id);
                      await loadOverview();
                      onCurriculumChanged();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal menghapus materi.');
                    }
                  }}
                  className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'questions' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              try {
                await api.adminCreateQuestion({
                  activity_id: qActId,
                  question: qText,
                  options: qOpts.split(',').map((s) => s.trim()).filter(Boolean),
                  correct_answer: qAns,
                });
                setQText('');
                await loadOverview();
                onCurriculumChanged();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Gagal menambah soal.');
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-3xl border border-slate-200 bg-white p-4"
          >
            <select
              value={qActId}
              onChange={(e) => setQActId(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {activities.map((a) => (
                <option key={a.id} value={a.id}>{a.title}</option>
              ))}
            </select>
            <input
              required
              value={qText}
              onChange={(e) => setQText(e.target.value)}
              placeholder="Teks Pertanyaan"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              value={qOpts}
              onChange={(e) => setQOpts(e.target.value)}
              placeholder="Opsi dipisah koma"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                required
                value={qAns}
                onChange={(e) => setQAns(e.target.value)}
                placeholder="Jawaban Benar"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-white hover:bg-sky-600"
              >
                Tambah
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {questions.map((q) => (
              <div key={q.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div>
                  <div className="font-bold text-slate-900">{q.question}</div>
                  <div className="text-xs text-slate-500">Jawaban: {q.correct_answer} · Opsi: {q.options.join(', ')}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.adminDeleteQuestion(q.id);
                      await loadOverview();
                      onCurriculumChanged();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal menghapus soal.');
                    }
                  }}
                  className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'assets' && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              try {
                await api.adminCreateAsset({
                  name: astName,
                  file_url: astUrl,
                  bucket: astBucket,
                  asset_type: astBucket === '3d-models' ? '3d-model' : astBucket === 'learning-audio' ? 'audio' : 'image',
                });
                setAstName('');
                setAstUrl('');
                await loadOverview();
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Gagal menambah aset.');
              }
            }}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-3xl border border-slate-200 bg-white p-4"
          >
            <input
              required
              value={astName}
              onChange={(e) => setAstName(e.target.value)}
              placeholder="Nama Aset (GLB/PNG/MP3)"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={astBucket}
              onChange={(e) => setAstBucket(e.target.value as AssetRecord['bucket'])}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="learning-images">learning-images</option>
              <option value="3d-models">3d-models</option>
              <option value="learning-audio">learning-audio</option>
              <option value="avatars">avatars</option>
            </select>
            <input
              required
              value={astUrl}
              onChange={(e) => setAstUrl(e.target.value)}
              placeholder="URL / Jalur Aset"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-xl bg-sky-500 px-4 py-2 text-sm font-bold text-white hover:bg-sky-600"
            >
              Simpan Aset
            </button>
          </form>

          <div className="space-y-2">
            {assets.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <div>
                  <div className="font-bold text-slate-900">{a.name}</div>
                  <div className="text-xs text-slate-500">Bucket: {a.bucket} · {a.file_url}</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await api.adminDeleteAsset(a.id);
                      await loadOverview();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal menghapus aset.');
                    }
                  }}
                  className="rounded-xl p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="space-y-2">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
              <div>
                <div className="font-bold text-slate-900">{u.full_name}</div>
                <div className="text-xs text-slate-500">{u.email}</div>
              </div>
              <select
                value={u.role}
                onChange={async (e) => {
                  try {
                    await api.adminUpdateUserRole(u.id, e.target.value as Profile['role']);
                    await loadOverview();
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'Gagal mengubah peran pengguna.');
                  }
                }}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold"
              >
                <option value="parent">Orang Tua</option>
                <option value="teacher">Guru</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
