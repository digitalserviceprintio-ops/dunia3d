import { auth, FIRESTORE_DATABASE_ID, FIREBASE_PROJECT_ID } from './config';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFirestoreUserError(err: unknown, fallback = 'Terjadi kesalahan saat memproses data.'): string {
  const errCode =
    typeof err === 'object' && err !== null && 'code' in err && typeof (err as { code?: unknown }).code === 'string'
      ? (err as { code: string }).code
      : '';
  const raw = err instanceof Error ? err.message : String(err);
  let msg = raw;
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      msg = parsed.error;
    }
  } catch {
    // not JSON
  }

  if (errCode === 'auth/operation-not-allowed' || msg.includes('auth/operation-not-allowed')) {
    return 'Metode daftar Email & Kata Sandi belum diaktifkan di Firebase Console. Aktifkan penyedia Email/Password di Authentication > Sign-in method.';
  }
  if (errCode === 'auth/email-already-in-use' || msg.includes('auth/email-already-in-use')) {
    return 'Email ini sudah terdaftar. Silakan pindah ke tab Masuk untuk login dengan email dan kata sandi Anda.';
  }
  if (errCode === 'auth/invalid-email' || msg.includes('auth/invalid-email')) {
    return 'Format alamat email tidak valid. Periksa kembali penulisan email Anda.';
  }
  if (errCode === 'auth/weak-password' || msg.includes('auth/weak-password')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter kombinasi huruf dan angka.';
  }
  if (
    errCode === 'auth/invalid-credential' ||
    errCode === 'auth/wrong-password' ||
    errCode === 'auth/user-not-found' ||
    msg.includes('auth/invalid-credential') ||
    msg.includes('auth/wrong-password') ||
    msg.includes('auth/user-not-found')
  ) {
    return 'Email atau kata sandi salah. Periksa kembali atau gunakan fitur Lupa Kata Sandi.';
  }
  if (errCode === 'auth/too-many-requests' || msg.includes('auth/too-many-requests')) {
    return 'Terlalu banyak percobaan dalam waktu singkat. Silakan tunggu sebentar lalu coba lagi.';
  }
  if (errCode === 'auth/popup-closed-by-user' || msg.includes('auth/popup-closed-by-user')) {
    return 'Jendela masuk Google ditutup sebelum proses selesai.';
  }
  if (errCode === 'auth/network-request-failed' || msg.includes('auth/network-request-failed')) {
    return 'Koneksi internet bermasalah. Pastikan perangkat terhubung ke internet.';
  }

  if (msg.includes('Quota exceeded') || msg.includes('Free daily read units')) {
    return `Kuota harian gratis Firestore tercapai dan akan direset besok. Cek detail atau upgrade di: https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/firestore/databases/${FIRESTORE_DATABASE_ID}/data?openUpgradeDialog=true`;
  }
  if (msg.includes('Missing or insufficient permissions') || msg.includes('permission-denied')) {
    return 'Akses ditolak oleh aturan keamanan data. Pastikan email Anda sudah terverifikasi dan akun sesuai.';
  }
  if (msg.includes('the client is offline') || msg.includes('offline')) {
    return 'Perangkat sedang offline atau konfigurasi koneksi belum siap.';
  }
  return msg || fallback;
}
