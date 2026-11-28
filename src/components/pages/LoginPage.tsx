import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { LogOut, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import type { ChildProfile, Profile } from '../../types';
import {
  ensureAdminRegistration,
  loadCurrentProfileState,
  registerUserInFirestore,
  signInWithGooglePopup,
  signOutFirebase,
} from '../../lib/firebase/firestoreService';
import { formatFirestoreUserError } from '../../lib/firebase/errors';

interface LoginPageProps {
  initialMode?: 'register' | 'login' | 'admin';
  notice?: string;
  firebaseUser?: User | null;
  needsRegistration?: boolean;
  onSuccess: (user: Profile, createdChild?: ChildProfile) => void;
  onBackHome: () => void;
}

const AVATAR_OPTIONS = [
  { id: 'ceri', label: 'Ceri' },
  { id: 'kucing', label: 'Kucing' },
  { id: 'kelinci', label: 'Kelinci' },
  { id: 'singa', label: 'Singa' },
  { id: 'astronot', label: 'Astronot' },
];

export const LoginPage: React.FC<LoginPageProps> = ({
  initialMode = 'register',
  notice,
  firebaseUser = null,
  needsRegistration = false,
  onSuccess,
  onBackHome,
}) => {
  const [mode, setMode] = useState<'register' | 'login' | 'admin'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'parent' | 'teacher'>('parent');
  const [childName, setChildName] = useState('');
  const [childAvatar, setChildAvatar] = useState('ceri');
  const [childBirthYear, setChildBirthYear] = useState(2021);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (firebaseUser?.displayName && !fullName) {
      setFullName(firebaseUser.displayName);
    }
  }, [firebaseUser, fullName]);

  const handleGoogleAuth = async (targetMode: 'register' | 'login' | 'admin') => {
    setLoading(true);
    setError('');
    try {
      const fbUser = await signInWithGooglePopup();
      if (targetMode === 'admin') {
        const adminProfile = await ensureAdminRegistration(fbUser);
        onSuccess(adminProfile);
        return;
      }
      const state = await loadCurrentProfileState(fbUser);
      if (!state.needsRegistration && state.profile) {
        onSuccess(state.profile);
      }
      // If needsRegistration is true, App's onAuthStateChanged transitions to the registration form automatically.
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal masuk dengan akun Google.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Nama lengkap pendamping minimal 2 karakter.');
      return;
    }
    if (role === 'parent' && childName.trim().length < 1) {
      setError('Masukkan nama panggilan anak pertama untuk mulai bermain.');
      return;
    }

    setLoading(true);
    try {
      const res = await registerUserInFirestore({
        full_name: fullName.trim(),
        role,
        child_name: childName.trim() || undefined,
        child_avatar: childAvatar,
        child_birth_year: childBirthYear,
      });
      onSuccess(res.user, res.child);
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal menyelesaikan pendaftaran.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchGoogleAccount = async () => {
    setError('');
    await signOutFirebase();
  };

  // Step 2: Signed in via Google, complete mandatory registration & first child profile
  if (firebaseUser && needsRegistration) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8 sm:py-10">
        <div className="rounded-3xl border border-sky-200 bg-white p-6 sm:p-8 storybook-shadow space-y-6">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" /> Akun Google Terhubung
            </div>
            <h1 className="font-display text-3xl font-bold text-slate-900">
              Lengkapi Pendaftaran
            </h1>
            <p className="text-sm text-slate-600">
              Terhubung sebagai <strong>{firebaseUser.email}</strong>. Lengkapi profil pendamping dan anak pertama untuk masuk ke <strong>Dunia Ceria 3D 2R</strong>.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
              {error}
            </div>
          )}

          <form onSubmit={handleCompleteRegistration} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Nama Lengkap Pendamping</label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ibu / Bapak / Guru"
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Peran</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'parent' | 'teacher')}
                  className="w-full rounded-2xl border border-slate-200 px-4 py-2.5 text-sm bg-white focus:border-sky-400 focus:outline-none"
                >
                  <option value="parent">Orang Tua</option>
                  <option value="teacher">Guru TK / PAUD</option>
                </select>
              </div>
            </div>

            <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 space-y-3">
              <div className="text-xs font-bold text-sky-900">
                Profil Anak Pertama {role === 'teacher' ? '(Opsional)' : '(Wajib untuk mulai bermain)'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Nama Panggilan Anak</label>
                  <input
                    required={role === 'parent'}
                    maxLength={60}
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                    placeholder="Misal: Bintang"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Tahun Lahir</label>
                  <input
                    type="number"
                    min={2016}
                    max={2025}
                    value={childBirthYear}
                    onChange={(e) => setChildBirthYear(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1.5">Avatar Anak</label>
                <div className="flex flex-wrap gap-1.5">
                  {AVATAR_OPTIONS.map((av) => (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setChildAvatar(av.id)}
                      className={`rounded-xl px-3 py-1 text-xs font-bold transition ${
                        childAvatar === av.id
                          ? 'bg-sky-500 text-white shadow-sm'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {av.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 text-sm font-bold text-white hover:bg-sky-600 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? 'Menyimpan...' : 'Selesaikan Pendaftaran & Mulai Belajar'}
            </button>
          </form>

          <button
            type="button"
            onClick={handleSwitchGoogleAccount}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" /> Gunakan Akun Google Lain
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-8 sm:py-10">
      <div className="rounded-3xl border border-sky-200 bg-white p-6 sm:p-8 storybook-shadow space-y-6">
        <div className="text-center space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
            <Sparkles className="h-3.5 w-3.5" /> Akses Dunia Ceria 3D 2R
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {mode === 'register'
              ? 'Daftar Akun Dunia Ceria 3D 2R'
              : mode === 'login'
                ? 'Masuk ke Dunia Ceria 3D 2R'
                : 'Portal Administrator'}
          </h1>
          <p className="text-sm text-slate-600">
            {notice ||
              'Untuk menggunakan aplikasi belajar, silakan daftar atau masuk menggunakan akun Google orang tua atau guru terlebih dahulu.'}
          </p>
        </div>

        <div className="flex gap-1.5 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition ${
              mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Daftar Baru
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition ${
              mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError('');
            }}
            className={`flex-1 rounded-xl py-2.5 text-xs font-bold transition ${
              mode === 'admin' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Admin
          </button>
        </div>

        {error && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
            {error}
          </div>
        )}

        {mode !== 'admin' ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 text-xs leading-relaxed text-sky-900">
              {mode === 'register'
                ? 'Langkah pendaftaran: Masuk dengan akun Google orang tua atau guru, lalu buat profil anak pertama untuk menyimpan bintang, lencana, dan galeri gambar secara aman di cloud.'
                : 'Sudah mendaftar sebelumnya? Masuk kembali dengan akun Google Anda untuk melanjutkan progres belajar anak.'}
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={() => handleGoogleAuth(mode)}
              className="tactile-btn flex w-full items-center justify-center gap-3 rounded-2xl bg-sky-500 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-sky-600 disabled:opacity-60"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#FFFFFF" d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z" />
              </svg>
              {loading
                ? 'Menghubungkan ke Google...'
                : mode === 'register'
                  ? 'Daftar dengan Google'
                  : 'Masuk dengan Google'}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-2xl bg-purple-50 border border-purple-200 p-4 text-xs text-purple-900 leading-relaxed">
              Masuk dengan akun Google Administrator untuk mengelola kurikulum, materi, soal kuis, aset, dan peran pengguna.
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleGoogleAuth('admin')}
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-600 py-3.5 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {loading ? 'Memeriksa Akses Admin...' : 'Masuk Dashboard Admin dengan Google'}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onBackHome}
          className="w-full text-center text-xs font-bold text-slate-500 hover:text-slate-800"
        >
          Kembali ke Halaman Awal
        </button>
      </div>
    </div>
  );
};
