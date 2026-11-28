import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import type { ChildProfile, Profile } from '../../types';
import {
  ensureAdminRegistration,
  loadCurrentProfileState,
  loginWithEmailPassword,
  registerUserInFirestore,
  registerWithEmailPassword,
  reloadCurrentAuthUser,
  resendVerificationEmail,
  resetPasswordByEmail,
  signInWithGooglePopup,
  signOutFirebase,
} from '../../lib/firebase/firestoreService';
import { formatFirestoreUserError } from '../../lib/firebase/errors';

interface LoginPageProps {
  initialMode?: 'register' | 'login' | 'admin';
  notice?: string;
  firebaseUser?: User | null;
  needsEmailVerification?: boolean;
  needsRegistration?: boolean;
  onSuccess: (user: Profile, createdChild?: ChildProfile) => void;
  onRefreshAuthState?: (fbUser: User) => Promise<void>;
  onBackHome: () => void;
}

interface PendingRegDraft {
  full_name: string;
  role: 'parent' | 'teacher';
  child_name?: string;
  child_avatar: string;
  child_birth_year: number;
}

const AVATAR_OPTIONS = [
  { id: 'ceri', label: 'Ceri' },
  { id: 'kucing', label: 'Kucing' },
  { id: 'kelinci', label: 'Kelinci' },
  { id: 'singa', label: 'Singa' },
  { id: 'astronot', label: 'Astronot' },
];

const DRAFT_PREFIX = 'duniaceria_reg_draft_';

function savePendingDraft(uid: string, draft: PendingRegDraft): void {
  try {
    sessionStorage.setItem(`${DRAFT_PREFIX}${uid}`, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

function loadPendingDraft(uid: string): PendingRegDraft | null {
  try {
    const raw = sessionStorage.getItem(`${DRAFT_PREFIX}${uid}`);
    if (!raw) return null;
    return JSON.parse(raw) as PendingRegDraft;
  } catch {
    return null;
  }
}

function clearPendingDraft(uid: string): void {
  try {
    sessionStorage.removeItem(`${DRAFT_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialMode = 'register',
  notice,
  firebaseUser = null,
  needsEmailVerification = false,
  needsRegistration = false,
  onSuccess,
  onRefreshAuthState,
  onBackHome,
}) => {
  const [mode, setMode] = useState<'register' | 'login' | 'admin'>(initialMode);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'parent' | 'teacher'>('parent');
  const [childName, setChildName] = useState('');
  const [childAvatar, setChildAvatar] = useState('ceri');
  const [childBirthYear, setChildBirthYear] = useState(2021);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (firebaseUser) {
      if (firebaseUser.displayName && !fullName) {
        setFullName(firebaseUser.displayName);
      }
      const draft = loadPendingDraft(firebaseUser.uid);
      if (draft) {
        if (!fullName && draft.full_name) setFullName(draft.full_name);
        setRole(draft.role);
        if (!childName && draft.child_name) setChildName(draft.child_name);
        if (draft.child_avatar) setChildAvatar(draft.child_avatar);
        if (draft.child_birth_year) setChildBirthYear(draft.child_birth_year);
      }
    }
  }, [firebaseUser, fullName, childName]);

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim();
    const cleanChild = childName.trim();

    if (cleanName.length < 2) {
      setError('Nama lengkap pendamping minimal 2 karakter.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    if (role === 'parent' && cleanChild.length < 1) {
      setError('Masukkan nama panggilan anak pertama untuk mulai bermain.');
      return;
    }

    setLoading(true);
    try {
      const fbUser = await registerWithEmailPassword(cleanEmail, password, cleanName);
      savePendingDraft(fbUser.uid, {
        full_name: cleanName,
        role,
        child_name: cleanChild || undefined,
        child_avatar: childAvatar,
        child_birth_year: childBirthYear,
      });
      setInfoMessage(
        'Akun berhasil dibuat! Tautan verifikasi sudah dikirim ke email Anda. Klik tautan tersebut lalu tekan tombol "Saya Sudah Verifikasi Email".'
      );
      if (onRefreshAuthState) {
        await onRefreshAuthState(fbUser);
      }
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal mendaftarkan akun baru.'));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!email.trim() || !password) {
      setError('Masukkan email dan kata sandi Anda.');
      return;
    }

    setLoading(true);
    try {
      const fbUser = await loginWithEmailPassword(email, password);
      if (mode === 'admin') {
        if (!fbUser.emailVerified) {
          if (onRefreshAuthState) await onRefreshAuthState(fbUser);
          setInfoMessage('Silakan verifikasi email Anda terlebih dahulu.');
          return;
        }
        const adminProfile = await ensureAdminRegistration(fbUser);
        onSuccess(adminProfile);
        return;
      }

      const state = await loadCurrentProfileState(fbUser);
      if (state.needsEmailVerification) {
        if (onRefreshAuthState) await onRefreshAuthState(fbUser);
        setInfoMessage('Email Anda belum terverifikasi. Silakan periksa kotak masuk email Anda.');
        return;
      }
      if (!state.needsRegistration && state.profile) {
        onSuccess(state.profile);
      } else if (onRefreshAuthState) {
        await onRefreshAuthState(fbUser);
      }
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal masuk dengan email dan kata sandi.'));
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfoMessage('');
    if (!email.trim()) {
      setError('Isi alamat email Anda di atas terlebih dahulu, lalu tekan Lupa Kata Sandi.');
      return;
    }
    setLoading(true);
    try {
      await resetPasswordByEmail(email);
      setInfoMessage(`Tautan atur ulang kata sandi telah dikirim ke ${email.trim()}. Periksa kotak masuk atau folder Spam.`);
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal mengirim email atur ulang kata sandi.'));
    } finally {
      setLoading(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const updated = await reloadCurrentAuthUser();
      if (!updated) {
        setError('Sesi akun tidak ditemukan. Silakan masuk kembali.');
        return;
      }
      if (!updated.emailVerified) {
        setError(
          'Email Anda belum terverifikasi. Silakan buka email verifikasi dari Firebase (cek juga folder Spam), klik tautannya, lalu tekan tombol ini lagi.'
        );
        return;
      }

      if (mode === 'admin') {
        const adminProfile = await ensureAdminRegistration(updated);
        onSuccess(adminProfile);
        return;
      }

      const state = await loadCurrentProfileState(updated);
      if (!state.needsRegistration && state.profile) {
        clearPendingDraft(updated.uid);
        onSuccess(state.profile);
        return;
      }

      const draft = loadPendingDraft(updated.uid);
      if (draft && draft.full_name.trim().length >= 2 && (draft.role === 'teacher' || (draft.child_name && draft.child_name.trim().length >= 1))) {
        const res = await registerUserInFirestore({
          full_name: draft.full_name,
          role: draft.role,
          child_name: draft.child_name,
          child_avatar: draft.child_avatar,
          child_birth_year: draft.child_birth_year,
        });
        clearPendingDraft(updated.uid);
        onSuccess(res.user, res.child);
        return;
      }

      if (onRefreshAuthState) {
        await onRefreshAuthState(updated);
      }
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal memeriksa status verifikasi email.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      await resendVerificationEmail();
      setInfoMessage(`Email verifikasi baru telah dikirim ke ${firebaseUser?.email}. Periksa kotak masuk atau folder Spam.`);
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal mengirim ulang email verifikasi.'));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async (targetMode: 'register' | 'login' | 'admin') => {
    setLoading(true);
    setError('');
    setInfoMessage('');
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
      } else if (onRefreshAuthState) {
        await onRefreshAuthState(fbUser);
      }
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
      if (firebaseUser) clearPendingDraft(firebaseUser.uid);
      onSuccess(res.user, res.child);
    } catch (err) {
      setError(formatFirestoreUserError(err, 'Gagal menyelesaikan pendaftaran.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSwitchAccount = async () => {
    setError('');
    setInfoMessage('');
    if (firebaseUser) clearPendingDraft(firebaseUser.uid);
    await signOutFirebase();
  };

  // Step 1b: Email/Password created or logged in, waiting for email verification
  if (firebaseUser && needsEmailVerification) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8 sm:py-10">
        <div className="rounded-3xl border border-sky-200 bg-white p-6 sm:p-8 storybook-shadow space-y-6">
          <div className="text-center space-y-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
              <Mail className="h-7 w-7" />
            </div>
            <h1 className="font-display text-3xl font-bold text-slate-900">Verifikasi Email Anda</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Kami telah mengirim tautan verifikasi ke <strong>{firebaseUser.email}</strong>. Buka email tersebut dan klik tautan verifikasi sebelum mulai menggunakan <strong>Dunia Ceria 3D 2R</strong>.
            </p>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
              {error}
            </div>
          )}

          {infoMessage && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
              {infoMessage}
            </div>
          )}

          <div className="rounded-2xl border border-sky-100 bg-sky-50/70 p-4 text-xs text-sky-900 space-y-1.5">
            <div className="font-bold">Langkah cepat:</div>
            <p>1. Cek kotak masuk (atau folder Spam / Promosi) pada email <strong>{firebaseUser.email}</strong>.</p>
            <p>2. Klik tautan konfirmasi dari aplikasi.</p>
            <p>3. Kembali ke halaman ini dan tekan tombol di bawah.</p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={handleCheckEmailVerified}
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-3.5 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {loading ? 'Memeriksa Status...' : 'Saya Sudah Verifikasi Email'}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleResendVerification}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-sky-200 bg-sky-50 py-3 text-xs font-bold text-sky-800 hover:bg-sky-100 disabled:opacity-60"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Kirim Ulang Email Verifikasi
            </button>
          </div>

          <button
            type="button"
            onClick={handleSwitchAccount}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" /> Gunakan Email / Akun Lain
          </button>
        </div>
      </div>
    );
  }

  // Step 2: Verified user, complete mandatory profile & first child profile in Firestore
  if (firebaseUser && needsRegistration) {
    return (
      <div className="mx-auto max-w-lg px-4 py-8 sm:py-10">
        <div className="rounded-3xl border border-sky-200 bg-white p-6 sm:p-8 storybook-shadow space-y-6">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" /> Email Terverifikasi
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
            onClick={handleSwitchAccount}
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800"
          >
            <LogOut className="h-3.5 w-3.5" /> Gunakan Akun Lain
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
              ? 'Daftar Akun Baru'
              : mode === 'login'
                ? 'Masuk ke Dunia Ceria 3D 2R'
                : 'Portal Administrator'}
          </h1>
          <p className="text-sm text-slate-600">
            {notice ||
              'Untuk menggunakan aplikasi belajar, silakan mendaftar terlebih dahulu dengan mengisi email dan kata sandi.'}
          </p>
        </div>

        <div className="flex gap-1.5 rounded-2xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
              setInfoMessage('');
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
              setInfoMessage('');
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
              setInfoMessage('');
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

        {infoMessage && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
            {infoMessage}
          </div>
        )}

        {mode === 'register' && (
          <form onSubmit={handleEmailRegister} className="space-y-4">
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

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Alamat Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-2xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Kata Sandi</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    minLength={6}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-2xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Konfirmasi Sandi</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    required
                    minLength={6}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="w-full rounded-2xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-sky-400 focus:outline-none"
                  />
                </div>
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
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-sky-600 disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? 'Mendaftarkan Akun...' : 'Daftar dengan Email & Kata Sandi'}
            </button>
          </form>
        )}

        {mode === 'login' && (
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Alamat Email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full rounded-2xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-600">Kata Sandi</label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={loading}
                  className="text-xs font-bold text-sky-600 hover:text-sky-700"
                >
                  Lupa kata sandi?
                </button>
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  className="w-full rounded-2xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-sky-600 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" />
              {loading ? 'Memeriksa Akun...' : 'Masuk dengan Email'}
            </button>
          </form>
        )}

        {mode === 'admin' && (
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="rounded-2xl bg-purple-50 border border-purple-200 p-4 text-xs text-purple-900 leading-relaxed">
              Masuk dengan email dan kata sandi Administrator (atau Google) untuk mengelola kurikulum, materi, soal kuis, aset, dan peran pengguna.
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Email Administrator</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@email.com"
                  className="w-full rounded-2xl border border-slate-200 pl-10 pr-4 py-2.5 text-sm focus:border-purple-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Kata Sandi</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi admin"
                  className="w-full rounded-2xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:border-purple-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="tactile-btn flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-600 py-3.5 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4" />
              {loading ? 'Memeriksa Akses Admin...' : 'Masuk Dashboard Admin'}
            </button>
          </form>
        )}

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-slate-200" />
          <span className="mx-3 shrink-0 text-[11px] font-bold uppercase tracking-wider text-slate-400">atau</span>
          <div className="flex-grow border-t border-slate-200" />
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => handleGoogleAuth(mode)}
          className="flex w-full items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-3 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" />
            <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.44c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-2 3.75-4.94 3.75-8.69Z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84Z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.7-2.87c-.98.66-2.23 1.06-3.58 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" />
          </svg>
          {mode === 'admin'
            ? 'Masuk Admin dengan Google'
            : mode === 'register'
              ? 'Daftar Cepat dengan Google'
              : 'Masuk dengan Google'}
        </button>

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
