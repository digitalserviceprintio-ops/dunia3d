import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { ADMIN_BOOTSTRAP_EMAIL, auth, db, googleProvider } from './config';
import { handleFirestoreError, OperationType } from './errors';
import type {
  Achievement,
  Activity,
  AdminStats,
  AssetRecord,
  ChildProfile,
  ChildSummary,
  CurriculumBundle,
  DrawingRecord,
  LearningCategory,
  Lesson,
  ParentAnalytics,
  Profile,
  ProgressRecord,
  Question,
  UserRole,
  UserSettings,
} from '../../types';
import {
  SEED_ACTIVITIES,
  SEED_ASSETS,
  SEED_CATEGORIES,
  SEED_LESSONS,
  SEED_QUESTIONS,
} from '../../config/curriculum';

const VALID_AVATARS = new Set(['ceri', 'kucing', 'kelinci', 'singa', 'astronot']);
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

function sanitizeId(raw: string, prefix: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  if (cleaned && ID_REGEX.test(cleaned)) return cleaned;
  return `${prefix}-${crypto.randomUUID()}`;
}

function clampString(val: string | undefined | null, min: number, max: number, fallback = ''): string {
  const trimmed = (val ?? '').trim();
  if (trimmed.length < min) return fallback;
  return trimmed.slice(0, max);
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function computeLevel(stars: number): { level: number; levelTitle: string; nextLevelStars: number } {
  if (stars >= 40) return { level: 4, levelTitle: 'Juara Dunia Ceria', nextLevelStars: 60 };
  if (stars >= 24) return { level: 3, levelTitle: 'Bintang Pintar', nextLevelStars: 40 };
  if (stars >= 10) return { level: 2, levelTitle: 'Penjelajah Ceria', nextLevelStars: 24 };
  return { level: 1, levelTitle: 'Petualang Pemula', nextLevelStars: 10 };
}

function requireAuthUser(): User {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Silakan daftar atau masuk terlebih dahulu.');
  }
  return user;
}

async function checkIsAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) {
    return false;
  }
  if (user.email === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function signInWithGooglePopup(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function registerWithEmailPassword(
  email: string,
  password: string,
  fullName: string
): Promise<User> {
  const cleanEmail = email.trim();
  const cleanName = clampString(fullName, 2, 100);
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Masukkan alamat email yang valid.');
  }
  if (password.length < 6) {
    throw new Error('Kata sandi minimal 6 karakter.');
  }
  if (cleanName.length < 2) {
    throw new Error('Nama lengkap pendamping minimal 2 karakter.');
  }

  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  await updateProfile(cred.user, { displayName: cleanName });
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function loginWithEmailPassword(email: string, password: string): Promise<User> {
  const cleanEmail = email.trim();
  if (!cleanEmail) {
    throw new Error('Masukkan alamat email Anda.');
  }
  if (!password) {
    throw new Error('Masukkan kata sandi Anda.');
  }
  const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
  return cred.user;
}

export async function resendVerificationEmail(): Promise<void> {
  const user = requireAuthUser();
  if (user.emailVerified) return;
  await sendEmailVerification(user);
}

export async function reloadCurrentAuthUser(): Promise<User | null> {
  const user = auth.currentUser;
  if (!user) return null;
  await user.reload();
  await user.getIdToken(true);
  return auth.currentUser;
}

export async function resetPasswordByEmail(email: string): Promise<void> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('Masukkan alamat email yang terdaftar untuk mengatur ulang kata sandi.');
  }
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export async function loadCurrentProfileState(fbUser: User): Promise<{
  needsEmailVerification: boolean;
  needsRegistration: boolean;
  profile: Profile | null;
  isAdmin: boolean;
}> {
  if (!fbUser.emailVerified) {
    let hasProfileDoc = false;
    try {
      const snap = await getDoc(doc(db, 'users', fbUser.uid));
      hasProfileDoc = snap.exists();
    } catch {
      hasProfileDoc = false;
    }
    return {
      needsEmailVerification: true,
      needsRegistration: !hasProfileDoc,
      profile: null,
      isAdmin: false,
    };
  }

  const isAdmin = await checkIsAdmin(fbUser);
  const userPath = `users/${fbUser.uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', fbUser.uid));
    if (!snap.exists()) {
      return { needsEmailVerification: false, needsRegistration: true, profile: null, isAdmin };
    }
    const data = snap.data();
    const role: UserRole = isAdmin ? 'admin' : data.role === 'teacher' ? 'teacher' : 'parent';
    return {
      needsEmailVerification: false,
      needsRegistration: false,
      isAdmin,
      profile: {
        id: fbUser.uid,
        full_name: String(data.fullName || fbUser.displayName || 'Pengguna'),
        email: String(data.email || fbUser.email || ''),
        role,
        created_at: tsToIso(data.createdAt),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }
}

export async function registerUserInFirestore(payload: {
  full_name: string;
  role: 'parent' | 'teacher';
  child_name?: string;
  child_avatar?: string;
  child_birth_year?: number;
}): Promise<{ user: Profile; child?: ChildProfile }> {
  const fbUser = requireAuthUser();
  if (!fbUser.emailVerified) {
    throw new Error('Silakan verifikasi email Anda terlebih dahulu melalui tautan yang dikirim ke kotak masuk email.');
  }
  const fullName = clampString(payload.full_name, 2, 100);
  if (fullName.length < 2) {
    throw new Error('Nama lengkap pendamping minimal 2 karakter.');
  }
  const email = clampString(fbUser.email || '', 5, 150);
  if (!email) {
    throw new Error('Akun Anda tidak memiliki alamat email yang valid.');
  }
  const role: 'parent' | 'teacher' = payload.role === 'teacher' ? 'teacher' : 'parent';
  const childName = payload.child_name ? clampString(payload.child_name, 1, 60) : '';
  if (role === 'parent' && !childName) {
    throw new Error('Masukkan nama panggilan anak pertama untuk mulai bermain.');
  }
  const avatar = payload.child_avatar && VALID_AVATARS.has(payload.child_avatar) ? payload.child_avatar : 'ceri';
  const birthYear = Math.min(2025, Math.max(2016, Math.round(Number(payload.child_birth_year) || 2021)));

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', fbUser.uid);
  batch.set(userRef, {
    uid: fbUser.uid,
    fullName,
    email,
    role,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  const settingsRef = doc(db, 'userSettings', fbUser.uid);
  batch.set(settingsRef, {
    userId: fbUser.uid,
    soundEnabled: true,
    musicEnabled: true,
    voiceEnabled: true,
    dailyLimitMinutes: 45,
    disabledCategories: [],
    updatedAt: serverTimestamp(),
  });

  let childId: string | null = null;
  if (childName) {
    childId = `child-${crypto.randomUUID()}`;
    batch.set(doc(db, 'children', childId), {
      parentId: fbUser.uid,
      name: childName,
      avatar,
      birthYear,
      totalStars: 0,
      completedCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
  }

  const isAdmin = await checkIsAdmin(fbUser);
  const nowIso = new Date().toISOString();
  const user: Profile = {
    id: fbUser.uid,
    full_name: fullName,
    email,
    role: isAdmin ? 'admin' : role,
    created_at: nowIso,
  };

  const child: ChildProfile | undefined = childId
    ? {
        id: childId,
        parent_id: fbUser.uid,
        name: childName,
        avatar,
        birth_year: birthYear,
        created_at: nowIso,
        total_stars: 0,
        completed_count: 0,
        level: 1,
      }
    : undefined;

  return { user, child };
}

export async function ensureAdminRegistration(fbUser: User): Promise<Profile> {
  if (!fbUser.emailVerified) {
    throw new Error('Silakan verifikasi email Administrator Anda terlebih dahulu.');
  }
  const isAdmin = await checkIsAdmin(fbUser);
  if (!isAdmin) {
    throw new Error('Akun ini belum terdaftar sebagai Administrator.');
  }
  const userRef = doc(db, 'users', fbUser.uid);
  const userSnap = await getDoc(userRef);
  if (!userSnap.exists()) {
    const fullName = clampString(fbUser.displayName || 'Administrator', 2, 100, 'Administrator');
    const email = clampString(fbUser.email || ADMIN_BOOTSTRAP_EMAIL, 5, 150);
    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: fbUser.uid,
      fullName,
      email,
      role: 'teacher',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'userSettings', fbUser.uid), {
      userId: fbUser.uid,
      soundEnabled: true,
      musicEnabled: true,
      voiceEnabled: true,
      dailyLimitMinutes: 45,
      disabledCategories: [],
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${fbUser.uid}`);
    }
  }
  return {
    id: fbUser.uid,
    full_name: String(fbUser.displayName || 'Administrator'),
    email: String(fbUser.email || ADMIN_BOOTSTRAP_EMAIL),
    role: 'admin',
    created_at: new Date().toISOString(),
  };
}

function mapChildDoc(id: string, data: Record<string, unknown>): ChildProfile {
  const totalStars = Number(data.totalStars) || 0;
  return {
    id,
    parent_id: String(data.parentId || ''),
    name: String(data.name || ''),
    avatar: String(data.avatar || 'ceri'),
    birth_year: Number(data.birthYear) || 2021,
    created_at: tsToIso(data.createdAt),
    total_stars: totalStars,
    completed_count: Number(data.completedCount) || 0,
    level: computeLevel(totalStars).level,
  };
}

export function subscribeToChildren(
  uid: string,
  isAdmin: boolean,
  onData: (children: ChildProfile[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = isAdmin
    ? query(collection(db, 'children'))
    : query(collection(db, 'children'), where('parentId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => mapChildDoc(d.id, d.data()))
        .sort((a, b) => a.created_at.localeCompare(b.created_at));
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'children');
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function getChildrenFs(): Promise<{ children: ChildProfile[] }> {
  const fbUser = requireAuthUser();
  const isAdmin = await checkIsAdmin(fbUser);
  try {
    const q = isAdmin
      ? query(collection(db, 'children'))
      : query(collection(db, 'children'), where('parentId', '==', fbUser.uid));
    const snap = await getDocs(q);
    return {
      children: snap.docs
        .map((d) => mapChildDoc(d.id, d.data()))
        .sort((a, b) => a.created_at.localeCompare(b.created_at)),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'children');
  }
}

export async function createChildFs(payload: {
  name: string;
  avatar: string;
  birth_year: number;
}): Promise<{ child: ChildProfile }> {
  const fbUser = requireAuthUser();
  const name = clampString(payload.name, 1, 60);
  if (!name) throw new Error('Nama anak wajib diisi.');
  const avatar = VALID_AVATARS.has(payload.avatar) ? payload.avatar : 'ceri';
  const birthYear = Math.min(2025, Math.max(2016, Math.round(Number(payload.birth_year) || 2021)));
  const childId = `child-${crypto.randomUUID()}`;
  const path = `children/${childId}`;

  try {
    await setDoc(doc(db, 'children', childId), {
      parentId: fbUser.uid,
      name,
      avatar,
      birthYear,
      totalStars: 0,
      completedCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    child: {
      id: childId,
      parent_id: fbUser.uid,
      name,
      avatar,
      birth_year: birthYear,
      created_at: new Date().toISOString(),
      total_stars: 0,
      completed_count: 0,
      level: 1,
    },
  };
}

export async function updateChildFs(
  childId: string,
  payload: { name: string; avatar: string; birth_year: number }
): Promise<{ child: ChildProfile }> {
  requireAuthUser();
  const name = clampString(payload.name, 1, 60);
  if (!name) throw new Error('Nama anak wajib diisi.');
  const avatar = VALID_AVATARS.has(payload.avatar) ? payload.avatar : 'ceri';
  const birthYear = Math.min(2025, Math.max(2016, Math.round(Number(payload.birth_year) || 2021)));
  const path = `children/${childId}`;

  try {
    await updateDoc(doc(db, 'children', childId), {
      name,
      avatar,
      birthYear,
      updatedAt: serverTimestamp(),
    });
    const updated = await getDoc(doc(db, 'children', childId));
    return { child: mapChildDoc(childId, updated.data() || {}) };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateChildAvatarFs(childId: string, avatarRaw: string): Promise<{ child: ChildProfile }> {
  requireAuthUser();
  const avatar = VALID_AVATARS.has(avatarRaw) ? avatarRaw : 'ceri';
  const path = `children/${childId}`;
  try {
    await updateDoc(doc(db, 'children', childId), {
      avatar,
      updatedAt: serverTimestamp(),
    });
    const updated = await getDoc(doc(db, 'children', childId));
    return { child: mapChildDoc(childId, updated.data() || {}) };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteChildFs(childId: string): Promise<{ deleted: boolean }> {
  const fbUser = requireAuthUser();
  const isAdmin = await checkIsAdmin(fbUser);
  const path = `children/${childId}`;
  try {
    for (const sub of ['progress', 'achievements', 'drawings'] as const) {
      const q = isAdmin
        ? query(collection(db, 'children', childId, sub))
        : query(collection(db, 'children', childId, sub), where('parentId', '==', fbUser.uid));
      const snap = await getDocs(q);
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      if (!snap.empty) await batch.commit();
    }
    await deleteDoc(doc(db, 'children', childId));
    return { deleted: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function getChildSummaryFs(childId: string): Promise<ChildSummary> {
  const fbUser = requireAuthUser();
  const isAdmin = await checkIsAdmin(fbUser);
  const childPath = `children/${childId}`;
  try {
    const childSnap = await getDoc(doc(db, 'children', childId));
    if (!childSnap.exists()) {
      throw new Error('Profil anak tidak ditemukan.');
    }
    const child = mapChildDoc(childSnap.id, childSnap.data());

    const progQuery = isAdmin
      ? query(collection(db, 'children', childId, 'progress'))
      : query(collection(db, 'children', childId, 'progress'), where('parentId', '==', fbUser.uid));
    const achQuery = isAdmin
      ? query(collection(db, 'children', childId, 'achievements'))
      : query(collection(db, 'children', childId, 'achievements'), where('parentId', '==', fbUser.uid));
    const drawQuery = isAdmin
      ? query(collection(db, 'children', childId, 'drawings'))
      : query(collection(db, 'children', childId, 'drawings'), where('parentId', '==', fbUser.uid));

    const [progSnap, achSnap, drawSnap] = await Promise.all([
      getDocs(progQuery),
      getDocs(achQuery),
      getDocs(drawQuery),
    ]);

    const progress: ProgressRecord[] = progSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          child_id: childId,
          activity_id: String(x.activityId || ''),
          category_slug: String(x.categorySlug || ''),
          score: Number(x.score) || 100,
          stars: Number(x.stars) || 3,
          completed: true,
          duration_seconds: Number(x.durationSeconds) || 45,
          completed_at: tsToIso(x.completedAt),
        };
      })
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at));

    const achievements: Achievement[] = achSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          child_id: childId,
          badge_name: String(x.badgeName || ''),
          description: String(x.description || ''),
          earned_at: tsToIso(x.earnedAt),
        };
      })
      .sort((a, b) => a.earned_at.localeCompare(b.earned_at));

    const drawings: DrawingRecord[] = drawSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          child_id: childId,
          title: String(x.title || 'Karya Anak'),
          image_url: String(x.imageData || ''),
          created_at: tsToIso(x.createdAt),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));

    const totalStars = progress.reduce((s, p) => s + p.stars, 0) || child.total_stars || 0;
    const levelMeta = computeLevel(totalStars);

    return {
      child: { ...child, total_stars: totalStars, completed_count: progress.length, level: levelMeta.level },
      progress,
      achievements,
      drawings,
      totalStars,
      ...levelMeta,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, childPath);
  }
}

export async function saveProgressFs(payload: {
  child_id: string;
  activity_id: string;
  category_slug: string;
  score?: number;
  stars?: number;
  duration_seconds?: number;
}): Promise<{ totalStars: number; newBadges: Array<{ badge_name: string; description: string }> }> {
  const fbUser = requireAuthUser();
  const isAdmin = await checkIsAdmin(fbUser);
  const childId = payload.child_id;
  const childRef = doc(db, 'children', childId);
  const path = `children/${childId}/progress`;

  const activityId = clampString(payload.activity_id, 1, 80, 'activity');
  const categorySlug = clampString(payload.category_slug, 1, 40, 'general');
  const score = Math.min(100, Math.max(0, Math.round(Number(payload.score) || 100)));
  const stars = Math.min(5, Math.max(1, Math.round(Number(payload.stars) || 3)));
  const durationSeconds = Math.min(3600, Math.max(5, Math.round(Number(payload.duration_seconds) || 45)));

  try {
    const childSnap = await getDoc(childRef);
    if (!childSnap.exists()) {
      throw new Error('Profil anak tidak ditemukan.');
    }
    const childData = childSnap.data();
    const ownerParentId = String(childData.parentId || fbUser.uid);
    const prevStars = Number(childData.totalStars) || 0;
    const prevCount = Number(childData.completedCount) || 0;
    const totalStars = prevStars + stars;
    const totalCount = prevCount + 1;

    const achQuery = isAdmin
      ? query(collection(db, 'children', childId, 'achievements'))
      : query(collection(db, 'children', childId, 'achievements'), where('parentId', '==', fbUser.uid));
    const existingAchSnap = await getDocs(achQuery);
    const existingBadges = new Set(existingAchSnap.docs.map((d) => String(d.data().badgeName || '')));

    const candidateBadges: Array<{ badge_name: string; description: string }> = [];
    if (totalCount >= 1) {
      candidateBadges.push({ badge_name: 'Bintang Pertama', description: 'Berhasil menyelesaikan aktivitas belajar pertama!' });
    }
    if (totalStars >= 10) {
      candidateBadges.push({ badge_name: 'Penjelajah Ceria', description: 'Mengumpulkan 10 bintang emas di Dunia Ceria 3D 2R!' });
    }
    if (totalStars >= 25) {
      candidateBadges.push({ badge_name: 'Juara Taman Bermain', description: 'Mengumpulkan 25 bintang emas bersama Ceri!' });
    }
    if (categorySlug === 'colors') {
      candidateBadges.push({ badge_name: 'Penjelajah Warna', description: 'Menyelesaikan tantangan di Rumah Warna!' });
    }
    if (categorySlug === 'counting') {
      candidateBadges.push({ badge_name: 'Jagoan Angka', description: 'Berhasil berhitung di Taman Angka!' });
    }
    if (categorySlug === 'music') {
      candidateBadges.push({ badge_name: 'Bintang Musik', description: 'Bermain nada ceria di Panggung Musik!' });
    }

    const newBadges = candidateBadges.filter((b) => !existingBadges.has(b.badge_name));

    const batch = writeBatch(db);
    batch.update(childRef, {
      totalStars,
      completedCount: totalCount,
      updatedAt: serverTimestamp(),
    });

    const progId = `prog-${crypto.randomUUID()}`;
    batch.set(doc(db, 'children', childId, 'progress', progId), {
      parentId: ownerParentId,
      childId,
      activityId,
      categorySlug,
      score,
      stars,
      completed: true,
      durationSeconds,
      completedAt: serverTimestamp(),
    });

    for (const badge of newBadges) {
      const achId = `ach-${crypto.randomUUID()}`;
      batch.set(doc(db, 'children', childId, 'achievements', achId), {
        parentId: ownerParentId,
        childId,
        badgeName: clampString(badge.badge_name, 1, 80),
        description: clampString(badge.description, 1, 240),
        earnedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { totalStars, newBadges };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function getDrawingsFs(childId: string): Promise<{ drawings: DrawingRecord[] }> {
  const fbUser = requireAuthUser();
  const isAdmin = await checkIsAdmin(fbUser);
  const path = `children/${childId}/drawings`;
  try {
    const q = isAdmin
      ? query(collection(db, 'children', childId, 'drawings'))
      : query(collection(db, 'children', childId, 'drawings'), where('parentId', '==', fbUser.uid));
    const snap = await getDocs(q);
    const drawings: DrawingRecord[] = snap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          child_id: childId,
          title: String(x.title || 'Karya Anak'),
          image_url: String(x.imageData || ''),
          created_at: tsToIso(x.createdAt),
        };
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { drawings };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveDrawingFs(payload: {
  child_id: string;
  title: string;
  image_data: string;
}): Promise<{ drawing: DrawingRecord }> {
  const fbUser = requireAuthUser();
  const childId = payload.child_id;
  const title = clampString(payload.title, 1, 80, 'Karya Anak');
  const imageData = payload.image_data;
  if (!/^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(imageData) || imageData.length > 800000) {
    throw new Error('Format atau ukuran gambar tidak didukung (maksimal 800KB PNG/WebP).');
  }
  const drawingId = `draw-${crypto.randomUUID()}`;
  const path = `children/${childId}/drawings/${drawingId}`;
  try {
    const childSnap = await getDoc(doc(db, 'children', childId));
    if (!childSnap.exists()) throw new Error('Profil anak tidak ditemukan.');
    const ownerParentId = String(childSnap.data().parentId || fbUser.uid);

    await setDoc(doc(db, 'children', childId, 'drawings', drawingId), {
      parentId: ownerParentId,
      childId,
      title,
      imageData,
      createdAt: serverTimestamp(),
    });
    return {
      drawing: {
        id: drawingId,
        child_id: childId,
        title,
        image_url: imageData,
        created_at: new Date().toISOString(),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function deleteDrawingFs(childId: string, drawingId: string): Promise<{ deleted: boolean }> {
  requireAuthUser();
  const path = `children/${childId}/drawings/${drawingId}`;
  try {
    await deleteDoc(doc(db, 'children', childId, 'drawings', drawingId));
    return { deleted: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function getSettingsFs(): Promise<{ settings: UserSettings }> {
  const fbUser = requireAuthUser();
  const path = `userSettings/${fbUser.uid}`;
  try {
    const snap = await getDoc(doc(db, 'userSettings', fbUser.uid));
    if (!snap.exists()) {
      const defaults = {
        userId: fbUser.uid,
        soundEnabled: true,
        musicEnabled: true,
        voiceEnabled: true,
        dailyLimitMinutes: 45,
        disabledCategories: [] as string[],
        updatedAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'userSettings', fbUser.uid), defaults);
      return {
        settings: {
          id: fbUser.uid,
          user_id: fbUser.uid,
          sound_enabled: true,
          music_enabled: true,
          voice_enabled: true,
          daily_limit_minutes: 45,
          disabled_categories: [],
        },
      };
    }
    const d = snap.data();
    return {
      settings: {
        id: snap.id,
        user_id: String(d.userId || fbUser.uid),
        sound_enabled: d.soundEnabled !== false,
        music_enabled: d.musicEnabled !== false,
        voice_enabled: d.voiceEnabled !== false,
        daily_limit_minutes: Number(d.dailyLimitMinutes) || 45,
        disabled_categories: Array.isArray(d.disabledCategories) ? d.disabledCategories.map(String) : [],
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function updateSettingsFs(patch: Partial<UserSettings>): Promise<{ settings: UserSettings }> {
  const fbUser = requireAuthUser();
  const path = `userSettings/${fbUser.uid}`;
  try {
    const current = (await getSettingsFs()).settings;
    const next = {
      soundEnabled: typeof patch.sound_enabled === 'boolean' ? patch.sound_enabled : current.sound_enabled,
      musicEnabled: typeof patch.music_enabled === 'boolean' ? patch.music_enabled : current.music_enabled,
      voiceEnabled: typeof patch.voice_enabled === 'boolean' ? patch.voice_enabled : current.voice_enabled,
      dailyLimitMinutes:
        typeof patch.daily_limit_minutes === 'number'
          ? Math.min(180, Math.max(10, Math.round(patch.daily_limit_minutes)))
          : current.daily_limit_minutes,
      disabledCategories: Array.isArray(patch.disabled_categories)
        ? patch.disabled_categories.filter((s) => typeof s === 'string').slice(0, 30)
        : current.disabled_categories,
      updatedAt: serverTimestamp(),
    };
    await updateDoc(doc(db, 'userSettings', fbUser.uid), next);
    return {
      settings: {
        id: fbUser.uid,
        user_id: fbUser.uid,
        sound_enabled: next.soundEnabled,
        music_enabled: next.musicEnabled,
        voice_enabled: next.voiceEnabled,
        daily_limit_minutes: next.dailyLimitMinutes,
        disabled_categories: next.disabledCategories,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

async function seedFirestoreCurriculumIfAdmin(): Promise<void> {
  const fbUser = auth.currentUser;
  if (!fbUser || !(await checkIsAdmin(fbUser))) return;

  const catSnap = await getDocs(collection(db, 'categories'));
  if (!catSnap.empty) return;

  const batch = writeBatch(db);
  for (const c of SEED_CATEGORIES) {
    batch.set(doc(db, 'categories', sanitizeId(c.id, 'cat')), {
      name: clampString(c.name, 2, 80),
      slug: c.slug,
      description: clampString(c.description, 0, 300),
      thumbnail: clampString(c.thumbnail, 0, 100),
      sortOrder: c.sort_order,
      isActive: c.is_active,
      colorHex: clampString(c.color_hex, 4, 20),
      buildingName: clampString(c.building_name, 2, 80),
    });
  }
  for (const l of SEED_LESSONS) {
    batch.set(doc(db, 'lessons', sanitizeId(l.id, 'les')), {
      categoryId: l.category_id,
      title: clampString(l.title, 2, 100),
      description: clampString(l.description, 0, 300),
      difficulty: l.difficulty,
      thumbnail: clampString(l.thumbnail, 0, 100),
      audioUrl: clampString(l.audio_url, 0, 250),
      isActive: l.is_active,
    });
  }
  for (const a of SEED_ACTIVITIES) {
    batch.set(doc(db, 'activities', sanitizeId(a.id, 'act')), {
      lessonId: a.lesson_id,
      title: clampString(a.title, 2, 100),
      activityType: clampString(a.activity_type, 2, 50),
      sortOrder: a.sort_order,
      isActive: true,
    });
  }
  for (const q of SEED_QUESTIONS) {
    batch.set(doc(db, 'questions', sanitizeId(q.id, 'q')), {
      activityId: q.activity_id,
      question: clampString(q.question, 3, 240),
      options: q.options.slice(0, 6),
      correctAnswer: clampString(q.correct_answer, 1, 100),
      explanation: clampString(q.explanation, 0, 300),
      isActive: true,
    });
  }
  for (const ast of SEED_ASSETS) {
    batch.set(doc(db, 'assets', sanitizeId(ast.id, 'ast')), {
      name: clampString(ast.name, 2, 100),
      assetType: ast.asset_type,
      bucket: ast.bucket,
      fileUrl: clampString(ast.file_url, 3, 250),
      categoryId: ast.category_id,
      isActive: true,
      createdAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export async function getCurriculumFs(): Promise<CurriculumBundle> {
  const fbUser = requireAuthUser();
  const isAdmin = await checkIsAdmin(fbUser);
  try {
    if (isAdmin) {
      await seedFirestoreCurriculumIfAdmin();
    }
    const { settings } = await getSettingsFs();
    const disabled = new Set(settings.disabled_categories);

    const activeOrAll = (colName: string) =>
      isAdmin ? query(collection(db, colName)) : query(collection(db, colName), where('isActive', '==', true));

    const [catSnap, lesSnap, actSnap, qSnap, astSnap] = await Promise.all([
      getDocs(activeOrAll('categories')),
      getDocs(activeOrAll('lessons')),
      getDocs(activeOrAll('activities')),
      getDocs(activeOrAll('questions')),
      getDocs(activeOrAll('assets')),
    ]);

    if (catSnap.empty) {
      return {
        categories: SEED_CATEGORIES.filter((c) => c.is_active && !disabled.has(c.slug)),
        lessons: SEED_LESSONS,
        activities: SEED_ACTIVITIES,
        questions: SEED_QUESTIONS,
        assets: SEED_ASSETS,
      };
    }

    const categories: LearningCategory[] = catSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          name: String(x.name || ''),
          slug: String(x.slug || ''),
          description: String(x.description || ''),
          thumbnail: String(x.thumbnail || ''),
          sort_order: Number(x.sortOrder) || 0,
          is_active: x.isActive !== false,
          color_hex: String(x.colorHex || '#38BDF8'),
          building_name: String(x.buildingName || ''),
        };
      })
      .filter((c) => c.is_active && !disabled.has(c.slug))
      .sort((a, b) => a.sort_order - b.sort_order);

    const lessons: Lesson[] = lesSnap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        category_id: String(x.categoryId || ''),
        title: String(x.title || ''),
        description: String(x.description || ''),
        difficulty: (x.difficulty as Lesson['difficulty']) || 'mudah',
        thumbnail: String(x.thumbnail || ''),
        audio_url: String(x.audioUrl || ''),
        is_active: x.isActive !== false,
      };
    });

    const activities: Activity[] = actSnap.docs
      .map((d) => {
        const x = d.data();
        return {
          id: d.id,
          lesson_id: String(x.lessonId || ''),
          title: String(x.title || ''),
          activity_type: String(x.activityType || 'quiz'),
          content: {},
          sort_order: Number(x.sortOrder) || 0,
        };
      })
      .sort((a, b) => a.sort_order - b.sort_order);

    const questions: Question[] = qSnap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        activity_id: String(x.activityId || ''),
        question: String(x.question || ''),
        options: Array.isArray(x.options) ? x.options.map(String) : [],
        correct_answer: String(x.correctAnswer || ''),
        explanation: String(x.explanation || ''),
      };
    });

    const assets: AssetRecord[] = astSnap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        name: String(x.name || ''),
        asset_type: (x.assetType as AssetRecord['asset_type']) || 'image',
        bucket: (x.bucket as AssetRecord['bucket']) || 'learning-images',
        file_url: String(x.fileUrl || ''),
        category_id: x.categoryId ? String(x.categoryId) : null,
        created_at: tsToIso(x.createdAt),
      };
    });

    return { categories, lessons, activities, questions, assets };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'categories');
  }
}

export async function getParentAnalyticsFs(): Promise<ParentAnalytics> {
  const { children } = await getChildrenFs();
  const { settings } = await getSettingsFs();
  const curriculum = await getCurriculumFs();

  const summaries = await Promise.all(children.map((c) => getChildSummaryFs(c.id)));
  const allProgress = summaries.flatMap((s) => s.progress);
  const allDrawings = summaries.flatMap((s) => s.drawings);

  const categoryBreakdown = curriculum.categories.map((cat) => {
    const catLessonIds = new Set(curriculum.lessons.filter((l) => l.category_id === cat.id).map((l) => l.id));
    const catActIds = new Set(curriculum.activities.filter((a) => catLessonIds.has(a.lesson_id)).map((a) => a.id));
    const catProg = allProgress.filter((p) => p.category_slug === cat.slug || catActIds.has(p.activity_id));
    return {
      slug: cat.slug,
      name: cat.name,
      completedCount: catProg.length,
      starsEarned: catProg.reduce((s, p) => s + p.stars, 0),
      colorHex: cat.color_hex,
    };
  });

  return {
    children: summaries.map((s) => s.child),
    totalActivities: allProgress.length,
    completedLessons: new Set(allProgress.map((p) => p.activity_id)).size,
    totalStars: allProgress.reduce((s, p) => s + p.stars, 0),
    categoryBreakdown,
    drawings: allDrawings,
    recentProgress: allProgress.slice(-20).reverse(),
    settings,
  };
}

export async function getAdminOverviewFs(): Promise<{
  stats: AdminStats;
  categories: LearningCategory[];
  lessons: Lesson[];
  activities: Activity[];
  questions: Question[];
  assets: AssetRecord[];
  users: Profile[];
}> {
  const fbUser = requireAuthUser();
  const isAdmin = await checkIsAdmin(fbUser);
  if (!isAdmin) {
    throw new Error('Hanya Administrator yang dapat mengakses panel ini.');
  }
  try {
    await seedFirestoreCurriculumIfAdmin();
    const [curriculum, childrenRes, usersSnap, adminsSnap] = await Promise.all([
      getCurriculumFs(),
      getChildrenFs(),
      getDocs(collection(db, 'users')),
      getDocs(collection(db, 'admins')),
    ]);

    const adminIds = new Set(adminsSnap.docs.map((d) => d.id));
    const users: Profile[] = usersSnap.docs.map((d) => {
      const x = d.data();
      const email = String(x.email || '');
      const role: UserRole =
        adminIds.has(d.id) || email === ADMIN_BOOTSTRAP_EMAIL
          ? 'admin'
          : x.role === 'teacher'
            ? 'teacher'
            : 'parent';
      return {
        id: d.id,
        full_name: String(x.fullName || ''),
        email,
        role,
        created_at: tsToIso(x.createdAt),
      };
    });

    const totalProgress = childrenRes.children.reduce((s, c) => s + (c.completed_count || 0), 0);

    return {
      stats: {
        totalUsers: users.length,
        totalChildren: childrenRes.children.length,
        totalCategories: curriculum.categories.length,
        totalLessons: curriculum.lessons.length,
        totalActivities: curriculum.activities.length,
        totalQuestions: curriculum.questions.length,
        totalProgress,
        totalDrawings: 0,
        totalAssets: curriculum.assets.length,
      },
      categories: curriculum.categories,
      lessons: curriculum.lessons,
      activities: curriculum.activities,
      questions: curriculum.questions,
      assets: curriculum.assets,
      users,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'admin/overview');
  }
}

export async function adminCreateCategoryFs(payload: Partial<LearningCategory>): Promise<{ category: LearningCategory }> {
  requireAuthUser();
  const name = clampString(payload.name, 2, 80);
  const slug = clampString(payload.slug, 2, 40)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-');
  if (!name || !slug) throw new Error('Nama dan slug kategori wajib diisi.');
  const id = `cat-${crypto.randomUUID()}`;
  const docData = {
    name,
    slug,
    description: clampString(payload.description, 0, 300),
    thumbnail: clampString(payload.thumbnail || 'colors', 0, 100),
    sortOrder: Number(payload.sort_order) || 11,
    isActive: payload.is_active !== false,
    colorHex: clampString(payload.color_hex || '#38BDF8', 4, 20),
    buildingName: clampString(payload.building_name || name, 2, 80),
  };
  try {
    await setDoc(doc(db, 'categories', id), docData);
    return {
      category: {
        id,
        name: docData.name,
        slug: docData.slug,
        description: docData.description,
        thumbnail: docData.thumbnail,
        sort_order: docData.sortOrder,
        is_active: docData.isActive,
        color_hex: docData.colorHex,
        building_name: docData.buildingName,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `categories/${id}`);
  }
}

export async function adminDeleteDocFs(col: 'categories' | 'lessons' | 'questions' | 'assets', id: string): Promise<{ deleted: boolean }> {
  requireAuthUser();
  try {
    await deleteDoc(doc(db, col, id));
    return { deleted: true };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${col}/${id}`);
  }
}

export async function adminCreateLessonFs(payload: Partial<Lesson>): Promise<{ lesson: Lesson }> {
  requireAuthUser();
  const categoryId = clampString(payload.category_id, 1, 128);
  const title = clampString(payload.title, 2, 100);
  if (!categoryId || !title) throw new Error('Kategori dan judul materi wajib diisi.');
  const id = `les-${crypto.randomUUID()}`;
  const difficulty: Lesson['difficulty'] =
    payload.difficulty === 'sedang' || payload.difficulty === 'tantangan' ? payload.difficulty : 'mudah';
  const docData = {
    categoryId,
    title,
    description: clampString(payload.description, 0, 300),
    difficulty,
    thumbnail: clampString(payload.thumbnail || 'colors', 0, 100),
    audioUrl: clampString(payload.audio_url, 0, 250),
    isActive: payload.is_active !== false,
  };
  try {
    await setDoc(doc(db, 'lessons', id), docData);
    return {
      lesson: {
        id,
        category_id: docData.categoryId,
        title: docData.title,
        description: docData.description,
        difficulty: docData.difficulty,
        thumbnail: docData.thumbnail,
        audio_url: docData.audioUrl,
        is_active: docData.isActive,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `lessons/${id}`);
  }
}

export async function adminCreateQuestionFs(payload: Partial<Question>): Promise<{ question: Question }> {
  requireAuthUser();
  const activityId = clampString(payload.activity_id, 1, 128);
  const question = clampString(payload.question, 3, 240);
  const correctAnswer = clampString(payload.correct_answer, 1, 100);
  const options = Array.isArray(payload.options)
    ? payload.options.map((o) => clampString(String(o), 1, 100)).filter(Boolean).slice(0, 6)
    : [];
  if (!activityId || !question || !correctAnswer || options.length < 2) {
    throw new Error('Aktivitas, pertanyaan, minimal 2 opsi, dan jawaban benar wajib diisi.');
  }
  const id = `q-${crypto.randomUUID()}`;
  const docData = {
    activityId,
    question,
    options,
    correctAnswer,
    explanation: clampString(payload.explanation || 'Hebat sekali!', 0, 300),
    isActive: true,
  };
  try {
    await setDoc(doc(db, 'questions', id), docData);
    return {
      question: {
        id,
        activity_id: activityId,
        question,
        options,
        correct_answer: correctAnswer,
        explanation: docData.explanation,
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `questions/${id}`);
  }
}

export async function adminCreateAssetFs(payload: Partial<AssetRecord>): Promise<{ asset: AssetRecord }> {
  requireAuthUser();
  const name = clampString(payload.name, 2, 100);
  const fileUrl = clampString(payload.file_url, 3, 250);
  if (!name || !fileUrl || !/^(https?:\/\/|\/[a-zA-Z0-9_./-]+$)/.test(fileUrl)) {
    throw new Error('Nama aset dan URL yang valid (https:// atau /...) wajib diisi.');
  }
  const assetType =
    payload.asset_type && ['3d-model', 'image', 'audio', 'avatar'].includes(payload.asset_type)
      ? payload.asset_type
      : 'image';
  const bucket =
    payload.bucket && ['avatars', '3d-models', 'learning-images', 'learning-audio', 'drawings'].includes(payload.bucket)
      ? payload.bucket
      : 'learning-images';
  const id = `ast-${crypto.randomUUID()}`;
  try {
    await setDoc(doc(db, 'assets', id), {
      name,
      assetType,
      bucket,
      fileUrl,
      categoryId: payload.category_id || null,
      isActive: true,
      createdAt: serverTimestamp(),
    });
    return {
      asset: {
        id,
        name,
        asset_type: assetType,
        bucket,
        file_url: fileUrl,
        category_id: payload.category_id || null,
        created_at: new Date().toISOString(),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `assets/${id}`);
  }
}

export async function adminUpdateUserRoleFs(userId: string, role: UserRole): Promise<{ user: Profile }> {
  requireAuthUser();
  if (role !== 'parent' && role !== 'teacher' && role !== 'admin') {
    throw new Error('Role tidak valid.');
  }
  try {
    if (role === 'admin') {
      const targetSnap = await getDoc(doc(db, 'users', userId));
      const targetEmail = String(targetSnap.data()?.email || 'admin@duniaceria.id');
      await setDoc(doc(db, 'admins', userId), {
        uid: userId,
        email: targetEmail,
        createdAt: serverTimestamp(),
      });
    } else {
      const targetSnap = await getDoc(doc(db, 'users', userId));
      const existing = targetSnap.data() || {};
      await updateDoc(doc(db, 'users', userId), {
        uid: userId,
        fullName: existing.fullName || 'Pengguna',
        email: existing.email || 'user@duniaceria.id',
        role,
        createdAt: existing.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await deleteDoc(doc(db, 'admins', userId)).catch(() => {});
    }
    const updated = await getDoc(doc(db, 'users', userId));
    const d = updated.data() || {};
    return {
      user: {
        id: userId,
        full_name: String(d.fullName || ''),
        email: String(d.email || ''),
        role,
        created_at: tsToIso(d.createdAt),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
  }
}
