import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  DRAWINGS_DIR,
  UPLOADS_DIR,
  getDb,
  hashSecret,
  saveDb,
  verifySecret,
} from './server/db.ts';
import {
  authenticate,
  requireRoles,
  signToken,
  type AuthenticatedRequest,
} from './server/auth.ts';
import type {
  Activity,
  AssetRecord,
  ChildProfile,
  LearningCategory,
  Lesson,
  Profile,
  Question,
  UserRole,
} from './src/types/index.ts';

function computeLevel(stars: number): { level: number; levelTitle: string; nextLevelStars: number } {
  if (stars >= 40) return { level: 4, levelTitle: 'Juara Dunia Ceria', nextLevelStars: 60 };
  if (stars >= 24) return { level: 3, levelTitle: 'Bintang Pintar', nextLevelStars: 40 };
  if (stars >= 10) return { level: 2, levelTitle: 'Penjelajah Ceria', nextLevelStars: 24 };
  return { level: 1, levelTitle: 'Petualang Pemula', nextLevelStars: 10 };
}

function validateNonEmptyString(value: unknown, min = 1, max = 120): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) return null;
  return trimmed;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Serve safe uploaded drawings with strict path confinement
  app.get('/uploads/drawings/:filename', (req: Request, res: Response) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!/^[a-zA-Z0-9_-]+\.(png|webp)$/.test(filename)) {
      res.status(400).json({ error: 'Nama file tidak valid.' });
      return;
    }
    const resolved = path.resolve(DRAWINGS_DIR, filename);
    if (!resolved.startsWith(DRAWINGS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Gambar tidak ditemukan.' });
      return;
    }
    res.sendFile(resolved);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', app: 'Dunia Ceria 3D 2R' });
  });

  // ============================================================================
  // AUTH ROUTES (Parent / Teacher / Admin)
  // ============================================================================
  app.get('/api/auth/admin-status', (_req: Request, res: Response) => {
    const db = getDb();
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const claimed = Boolean(db.adminCredentialHash && db.adminCredentialSalt);
    res.json({
      envConfigured,
      claimed,
      needsFirstRunSetup: !envConfigured && !claimed,
    });
  });

  app.post('/api/auth/claim-admin', (req: Request, res: Response) => {
    const db = getDb();
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      res.status(403).json({ error: 'Passcode admin sudah dikonfigurasi melalui environment variable.' });
      return;
    }
    if (db.adminCredentialHash) {
      res.status(409).json({ error: 'Akun admin sudah diklaim sebelumnya.' });
      return;
    }
    const passcode = validateNonEmptyString(req.body?.passcode, 6, 80);
    if (!passcode) {
      res.status(400).json({ error: 'Kata sandi admin minimal 6 karakter.' });
      return;
    }
    const { hash, salt } = hashSecret(passcode);
    db.adminCredentialHash = hash;
    db.adminCredentialSalt = salt;
    saveDb();

    const token = signToken({ userId: 'admin-root', email: 'admin@duniaceria.id', role: 'admin' });
    res.status(201).json({
      token,
      user: {
        id: 'admin-root',
        full_name: 'Administrator Dunia Ceria',
        email: 'admin@duniaceria.id',
        role: 'admin',
        created_at: new Date().toISOString(),
      },
    });
  });

  app.post('/api/auth/admin-login', (req: Request, res: Response) => {
    const passcode = validateNonEmptyString(req.body?.passcode, 1, 100);
    if (!passcode) {
      res.status(400).json({ error: 'Kata sandi admin wajib diisi.' });
      return;
    }
    const envPass = process.env.ADMIN_PASSCODE?.trim();
    if (envPass) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPass);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Kata sandi admin salah.' });
        return;
      }
    } else {
      const db = getDb();
      if (!db.adminCredentialHash || !db.adminCredentialSalt) {
        res.status(400).json({ error: 'Admin belum diklaim. Silakan buat kata sandi admin pertama kali.' });
        return;
      }
      if (!verifySecret(passcode, db.adminCredentialHash, db.adminCredentialSalt)) {
        res.status(401).json({ error: 'Kata sandi admin salah.' });
        return;
      }
    }

    const token = signToken({ userId: 'admin-root', email: 'admin@duniaceria.id', role: 'admin' });
    res.json({
      token,
      user: {
        id: 'admin-root',
        full_name: 'Administrator Dunia Ceria',
        email: 'admin@duniaceria.id',
        role: 'admin',
        created_at: new Date().toISOString(),
      },
    });
  });

  const canAccessChild = (user: Profile, child: ChildProfile): boolean => {
    return user.role === 'admin' || user.role === 'teacher' || child.parent_id === user.id;
  };

  app.post('/api/auth/register', (req: Request, res: Response) => {
    const fullName = validateNonEmptyString(req.body?.full_name, 2, 100);
    const emailRaw = validateNonEmptyString(req.body?.email, 5, 120);
    const password = validateNonEmptyString(req.body?.password, 6, 100);
    const roleRaw = req.body?.role;
    const role: UserRole = roleRaw === 'teacher' ? 'teacher' : 'parent';
    const childName = validateNonEmptyString(req.body?.child_name, 1, 60);
    const childAvatar = validateNonEmptyString(req.body?.child_avatar, 1, 30) ?? 'ceri';
    const childBirthYear = Math.min(2025, Math.max(2016, Number(req.body?.child_birth_year) || 2021));

    if (!fullName || !emailRaw || !password || !emailRaw.includes('@')) {
      res.status(400).json({ error: 'Nama, email valid, dan kata sandi (minimal 6 karakter) wajib diisi.' });
      return;
    }

    const email = emailRaw.toLowerCase();
    const db = getDb();
    if (db.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk menggunakan akun Anda.' });
      return;
    }

    const { hash, salt } = hashSecret(password);
    const id = `user-${crypto.randomUUID()}`;
    const now = new Date().toISOString();
    db.users.push({
      id,
      full_name: fullName,
      email,
      role,
      password_hash: hash,
      password_salt: salt,
      created_at: now,
    });
    db.settings.push({
      id: `set-${crypto.randomUUID()}`,
      user_id: id,
      sound_enabled: true,
      music_enabled: true,
      voice_enabled: true,
      daily_limit_minutes: 45,
      disabled_categories: [],
    });

    let firstChild: ChildProfile | undefined;
    if (childName) {
      firstChild = {
        id: `child-${crypto.randomUUID()}`,
        parent_id: id,
        name: childName,
        avatar: childAvatar,
        birth_year: childBirthYear,
        created_at: now,
      };
      db.children.push(firstChild);
    }

    saveDb();

    const token = signToken({ userId: id, email, role });
    res.status(201).json({
      token,
      user: { id, full_name: fullName, email, role, created_at: now },
      child: firstChild,
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const emailRaw = validateNonEmptyString(req.body?.email, 5, 120);
    const password = validateNonEmptyString(req.body?.password, 1, 100);
    if (!emailRaw || !password) {
      res.status(400).json({ error: 'Email dan kata sandi wajib diisi.' });
      return;
    }
    const email = emailRaw.toLowerCase();
    const db = getDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifySecret(password, user.password_hash, user.password_salt)) {
      res.status(401).json({ error: 'Email atau kata sandi tidak sesuai.' });
      return;
    }
    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
      },
    });
  });

  app.get('/api/auth/me', authenticate, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  // ============================================================================
  // AUTHENTICATED LEARNING & CHILD-MODE ENDPOINTS
  // ============================================================================
  const sendCurriculum = (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const userSettings = db.settings.find((s) => s.user_id === user.id);
    const disabled = new Set(userSettings?.disabled_categories ?? []);
    res.json({
      categories: db.categories
        .filter((c) => c.is_active && !disabled.has(c.slug))
        .sort((a, b) => a.sort_order - b.sort_order),
      lessons: db.lessons.filter((l) => l.is_active),
      activities: db.activities.slice().sort((a, b) => a.sort_order - b.sort_order),
      questions: db.questions,
      assets: db.assets,
    });
  };

  app.get('/api/curriculum', authenticate, sendCurriculum);
  app.get('/api/public/curriculum', authenticate, sendCurriculum);

  const sendChildrenList = (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const accessibleChildren =
      user.role === 'admin' || user.role === 'teacher'
        ? db.children
        : db.children.filter((c) => c.parent_id === user.id);

    const list = accessibleChildren.map((child) => {
      const childProg = db.progress.filter((p) => p.child_id === child.id);
      const totalStars = childProg.reduce((sum, p) => sum + p.stars, 0);
      const { level } = computeLevel(totalStars);
      return {
        id: child.id,
        parent_id: child.parent_id,
        name: child.name,
        avatar: child.avatar,
        birth_year: child.birth_year,
        created_at: child.created_at,
        total_stars: totalStars,
        completed_count: childProg.length,
        level,
      };
    });
    res.json({ children: list });
  };

  app.get('/api/children', authenticate, sendChildrenList);
  app.get('/api/public/children', authenticate, sendChildrenList);

  app.get('/api/child/:childId/summary', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const child = db.children.find((c) => c.id === req.params.childId);
    if (!child) {
      res.status(404).json({ error: 'Profil anak tidak ditemukan.' });
      return;
    }
    if (!canAccessChild(user, child)) {
      res.status(403).json({ error: 'Anda tidak memiliki akses ke profil anak ini.' });
      return;
    }
    const progress = db.progress.filter((p) => p.child_id === child.id);
    const achievements = db.achievements.filter((a) => a.child_id === child.id);
    const drawings = db.drawings.filter((d) => d.child_id === child.id);
    const totalStars = progress.reduce((sum, p) => sum + p.stars, 0);
    const levelMeta = computeLevel(totalStars);

    res.json({
      child: { ...child, total_stars: totalStars, completed_count: progress.length, level: levelMeta.level },
      progress,
      achievements,
      drawings,
      totalStars,
      ...levelMeta,
    });
  });

  app.patch('/api/child/:childId/avatar', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const child = db.children.find((c) => c.id === req.params.childId);
    if (!child) {
      res.status(404).json({ error: 'Profil anak tidak ditemukan.' });
      return;
    }
    if (!canAccessChild(user, child)) {
      res.status(403).json({ error: 'Anda tidak memiliki izin mengubah avatar anak ini.' });
      return;
    }
    const avatar = validateNonEmptyString(req.body?.avatar, 2, 30);
    if (!avatar) {
      res.status(400).json({ error: 'Avatar tidak valid.' });
      return;
    }
    child.avatar = avatar;
    saveDb();
    res.json({ child });
  });

  app.post('/api/progress', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const childId = validateNonEmptyString(req.body?.child_id, 2, 80);
    const activityId = validateNonEmptyString(req.body?.activity_id, 2, 80);
    const categorySlug = validateNonEmptyString(req.body?.category_slug, 2, 40) ?? undefined;
    const score = Math.min(100, Math.max(0, Number(req.body?.score) || 100));
    const stars = Math.min(5, Math.max(1, Math.round(Number(req.body?.stars) || 3)));
    const durationSeconds = Math.max(5, Math.min(3600, Number(req.body?.duration_seconds) || 45));

    if (!childId || !activityId) {
      res.status(400).json({ error: 'Data progres tidak lengkap.' });
      return;
    }
    const child = db.children.find((c) => c.id === childId);
    if (!child) {
      res.status(404).json({ error: 'Profil anak tidak ditemukan.' });
      return;
    }
    if (!canAccessChild(user, child)) {
      res.status(403).json({ error: 'Anda tidak memiliki akses untuk menyimpan progres anak ini.' });
      return;
    }

    const record = {
      id: `prog-${crypto.randomUUID()}`,
      child_id: childId,
      activity_id: activityId,
      category_slug: categorySlug,
      score,
      stars,
      completed: true,
      duration_seconds: durationSeconds,
      completed_at: new Date().toISOString(),
    };
    db.progress.push(record);

    // Auto-award badges based on milestones
    const totalCount = db.progress.filter((p) => p.child_id === childId).length;
    const totalStars = db.progress.filter((p) => p.child_id === childId).reduce((s, p) => s + p.stars, 0);
    const newBadges: Array<{ badge_name: string; description: string }> = [];

    const awardIfMissing = (badgeName: string, description: string) => {
      const exists = db.achievements.some((a) => a.child_id === childId && a.badge_name === badgeName);
      if (!exists) {
        db.achievements.push({
          id: `ach-${crypto.randomUUID()}`,
          child_id: childId,
          badge_name: badgeName,
          description,
          earned_at: new Date().toISOString(),
        });
        newBadges.push({ badge_name: badgeName, description });
      }
    };

    if (totalCount >= 1) awardIfMissing('Bintang Pertama', 'Berhasil menyelesaikan aktivitas belajar pertama!');
    if (totalStars >= 10) awardIfMissing('Penjelajah Ceria', 'Mengumpulkan 10 bintang emas di Dunia Ceria 3D 2R!');
    if (totalStars >= 25) awardIfMissing('Juara Taman Bermain', 'Mengumpulkan 25 bintang emas bersama Ceri!');
    if (categorySlug === 'colors') awardIfMissing('Penjelajah Warna', 'Menyelesaikan tantangan di Rumah Warna!');
    if (categorySlug === 'counting') awardIfMissing('Jagoan Angka', 'Berhasil berhitung di Taman Angka!');
    if (categorySlug === 'music') awardIfMissing('Bintang Musik', 'Bermain nada ceria di Panggung Musik!');

    saveDb();
    res.status(201).json({ record, totalStars, newBadges });
  });

  // Drawings Gallery & Upload
  app.get('/api/drawings/:childId', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const child = db.children.find((c) => c.id === req.params.childId);
    if (!child) {
      res.status(404).json({ error: 'Profil anak tidak ditemukan.' });
      return;
    }
    if (!canAccessChild(user, child)) {
      res.status(403).json({ error: 'Anda tidak memiliki akses ke galeri anak ini.' });
      return;
    }
    const drawings = db.drawings
      .filter((d) => d.child_id === req.params.childId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    res.json({ drawings });
  });

  app.post('/api/drawings', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const childId = validateNonEmptyString(req.body?.child_id, 2, 80);
    const title = validateNonEmptyString(req.body?.title, 1, 80);
    const dataUrl = typeof req.body?.image_data === 'string' ? req.body.image_data : '';

    if (!childId || !title || !dataUrl) {
      res.status(400).json({ error: 'Judul, profil anak, dan gambar wajib diisi.' });
      return;
    }
    const child = db.children.find((c) => c.id === childId);
    if (!child) {
      res.status(404).json({ error: 'Profil anak tidak ditemukan.' });
      return;
    }
    if (!canAccessChild(user, child)) {
      res.status(403).json({ error: 'Anda tidak memiliki izin menyimpan gambar untuk anak ini.' });
      return;
    }

    const match = /^data:image\/(png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Format gambar harus PNG atau WebP.' });
      return;
    }

    const ext = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 2.5 * 1024 * 1024) {
      res.status(413).json({ error: 'Ukuran gambar maksimal 2.5 MB.' });
      return;
    }

    fs.mkdirSync(DRAWINGS_DIR, { recursive: true });
    const filename = `drawing-${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(DRAWINGS_DIR, filename);
    if (!targetPath.startsWith(DRAWINGS_DIR + path.sep)) {
      res.status(400).json({ error: 'Jalur penyimpanan tidak valid.' });
      return;
    }
    fs.writeFileSync(targetPath, buffer);

    const record = {
      id: `draw-${crypto.randomUUID()}`,
      child_id: childId,
      title,
      image_url: `/uploads/drawings/${filename}`,
      created_at: new Date().toISOString(),
    };
    db.drawings.push(record);
    saveDb();
    res.status(201).json({ drawing: record });
  });

  app.delete('/api/drawings/:id', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const idx = db.drawings.findIndex((d) => d.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Gambar tidak ditemukan.' });
      return;
    }
    const drawing = db.drawings[idx];
    const child = db.children.find((c) => c.id === drawing.child_id);
    if ((!child && user.role !== 'admin') || (child && !canAccessChild(user, child))) {
      res.status(403).json({ error: 'Anda tidak memiliki izin menghapus gambar ini.' });
      return;
    }
    const [removed] = db.drawings.splice(idx, 1);
    const filename = path.basename(removed.image_url);
    const filePath = path.resolve(DRAWINGS_DIR, filename);
    if (filePath.startsWith(DRAWINGS_DIR + path.sep) && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    saveDb();
    res.json({ deleted: true });
  });

  app.get('/api/settings', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    let settings = db.settings.find((s) => s.user_id === user.id);
    if (!settings) {
      settings = {
        id: `set-${crypto.randomUUID()}`,
        user_id: user.id,
        sound_enabled: true,
        music_enabled: true,
        voice_enabled: true,
        daily_limit_minutes: 45,
        disabled_categories: [],
      };
      db.settings.push(settings);
      saveDb();
    }
    res.json({ settings });
  });

  app.put('/api/settings', authenticate, (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    let settings = db.settings.find((s) => s.user_id === user.id);
    if (!settings) {
      settings = {
        id: `set-${crypto.randomUUID()}`,
        user_id: user.id,
        sound_enabled: true,
        music_enabled: true,
        voice_enabled: true,
        daily_limit_minutes: 45,
        disabled_categories: [],
      };
      db.settings.push(settings);
    }
    if (typeof req.body?.sound_enabled === 'boolean') settings.sound_enabled = req.body.sound_enabled;
    if (typeof req.body?.music_enabled === 'boolean') settings.music_enabled = req.body.music_enabled;
    if (typeof req.body?.voice_enabled === 'boolean') settings.voice_enabled = req.body.voice_enabled;
    if (typeof req.body?.daily_limit_minutes === 'number') {
      settings.daily_limit_minutes = Math.min(180, Math.max(10, Math.round(req.body.daily_limit_minutes)));
    }
    if (Array.isArray(req.body?.disabled_categories)) {
      settings.disabled_categories = req.body.disabled_categories.filter((s: unknown) => typeof s === 'string');
    }
    saveDb();
    res.json({ settings });
  });

  // ============================================================================
  // PARENT / TEACHER PROTECTED ROUTES
  // ============================================================================
  app.get('/api/parent/analytics', authenticate, requireRoles('parent', 'teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const children = user.role === 'admin' || user.role === 'teacher'
      ? db.children
      : db.children.filter((c) => c.parent_id === user.id);

    const childIds = new Set(children.map((c) => c.id));
    const relevantProgress = db.progress.filter((p) => childIds.has(p.child_id));
    const drawings = db.drawings.filter((d) => childIds.has(d.child_id));

    const enrichedChildren = children.map((c) => {
      const pList = relevantProgress.filter((p) => p.child_id === c.id);
      const stars = pList.reduce((s, p) => s + p.stars, 0);
      return {
        ...c,
        total_stars: stars,
        completed_count: pList.length,
        level: computeLevel(stars).level,
      };
    });

    const categoryBreakdown = db.categories.map((cat) => {
      const catLessonIds = new Set(db.lessons.filter((l) => l.category_id === cat.id).map((l) => l.id));
      const catActIds = new Set(db.activities.filter((a) => catLessonIds.has(a.lesson_id)).map((a) => a.id));
      const catProg = relevantProgress.filter((p) => p.category_slug === cat.slug || catActIds.has(p.activity_id));
      return {
        slug: cat.slug,
        name: cat.name,
        completedCount: catProg.length,
        starsEarned: catProg.reduce((s, p) => s + p.stars, 0),
        colorHex: cat.color_hex,
      };
    });

    const settings = db.settings.find((s) => s.user_id === user.id) ?? {
      id: `set-temp-${user.id}`,
      user_id: user.id,
      sound_enabled: true,
      music_enabled: true,
      voice_enabled: true,
      daily_limit_minutes: 45,
      disabled_categories: [],
    };

    res.json({
      children: enrichedChildren,
      totalActivities: relevantProgress.length,
      completedLessons: new Set(relevantProgress.map((p) => p.activity_id)).size,
      totalStars: relevantProgress.reduce((s, p) => s + p.stars, 0),
      categoryBreakdown,
      drawings,
      recentProgress: relevantProgress.slice(-20).reverse(),
      settings,
    });
  });

  app.post('/api/parent/children', authenticate, requireRoles('parent', 'teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const name = validateNonEmptyString(req.body?.name, 1, 60);
    const avatar = validateNonEmptyString(req.body?.avatar, 1, 30) ?? 'ceri';
    const birthYear = Math.min(2025, Math.max(2016, Number(req.body?.birth_year) || 2021));

    if (!name) {
      res.status(400).json({ error: 'Nama anak wajib diisi.' });
      return;
    }

    const child: ChildProfile = {
      id: `child-${crypto.randomUUID()}`,
      parent_id: user.id,
      name,
      avatar,
      birth_year: birthYear,
      created_at: new Date().toISOString(),
    };
    db.children.push(child);
    saveDb();
    res.status(201).json({ child });
  });

  app.put('/api/parent/children/:id', authenticate, requireRoles('parent', 'teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const child = db.children.find((c) => c.id === req.params.id);
    if (!child) {
      res.status(404).json({ error: 'Profil anak tidak ditemukan.' });
      return;
    }
    if (user.role === 'parent' && child.parent_id !== user.id) {
      res.status(403).json({ error: 'Anda hanya dapat mengubah profil anak Anda sendiri.' });
      return;
    }
    const name = validateNonEmptyString(req.body?.name, 1, 60);
    if (name) child.name = name;
    const avatar = validateNonEmptyString(req.body?.avatar, 1, 30);
    if (avatar) child.avatar = avatar;
    if (req.body?.birth_year !== undefined) {
      child.birth_year = Math.min(2025, Math.max(2016, Number(req.body.birth_year) || child.birth_year));
    }
    saveDb();
    res.json({ child });
  });

  app.delete('/api/parent/children/:id', authenticate, requireRoles('parent', 'teacher', 'admin'), (req: AuthenticatedRequest, res: Response) => {
    const db = getDb();
    const user = req.authUser!;
    const idx = db.children.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Profil anak tidak ditemukan.' });
      return;
    }
    const child = db.children[idx];
    if (user.role === 'parent' && child.parent_id !== user.id) {
      res.status(403).json({ error: 'Anda hanya dapat menghapus profil anak Anda sendiri.' });
      return;
    }
    db.children.splice(idx, 1);
    db.progress = db.progress.filter((p) => p.child_id !== child.id);
    db.achievements = db.achievements.filter((a) => a.child_id !== child.id);
    db.drawings = db.drawings.filter((d) => d.child_id !== child.id);
    saveDb();
    res.json({ deleted: true });
  });

  // ============================================================================
  // ADMIN PROTECTED ROUTES (Full CRUD + Usage Statistics)
  // ============================================================================
  app.get('/api/admin/overview', authenticate, requireRoles('admin'), (_req: Request, res: Response) => {
    const db = getDb();
    res.json({
      stats: {
        totalUsers: db.users.length,
        totalChildren: db.children.length,
        totalCategories: db.categories.length,
        totalLessons: db.lessons.length,
        totalActivities: db.activities.length,
        totalQuestions: db.questions.length,
        totalProgress: db.progress.length,
        totalDrawings: db.drawings.length,
        totalAssets: db.assets.length,
      },
      categories: db.categories,
      lessons: db.lessons,
      activities: db.activities,
      questions: db.questions,
      assets: db.assets,
      users: db.users.map(({ password_hash: _ph, password_salt: _ps, ...rest }) => rest),
    });
  });

  app.post('/api/admin/categories', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const name = validateNonEmptyString(req.body?.name, 2, 80);
    const slug = validateNonEmptyString(req.body?.slug, 2, 40);
    if (!name || !slug) {
      res.status(400).json({ error: 'Nama dan slug kategori wajib diisi.' });
      return;
    }
    const db = getDb();
    const cat: LearningCategory = {
      id: `cat-${crypto.randomUUID()}`,
      name,
      slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
      description: String(req.body?.description ?? ''),
      thumbnail: String(req.body?.thumbnail ?? 'colors'),
      sort_order: Number(req.body?.sort_order) || db.categories.length + 1,
      is_active: req.body?.is_active !== false,
      color_hex: String(req.body?.color_hex ?? '#38BDF8'),
      building_name: String(req.body?.building_name ?? name),
    };
    db.categories.push(cat);
    saveDb();
    res.status(201).json({ category: cat });
  });

  app.put('/api/admin/categories/:id', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const db = getDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }
    if (req.body?.name) cat.name = String(req.body.name);
    if (req.body?.description !== undefined) cat.description = String(req.body.description);
    if (typeof req.body?.is_active === 'boolean') cat.is_active = req.body.is_active;
    if (req.body?.building_name) cat.building_name = String(req.body.building_name);
    saveDb();
    res.json({ category: cat });
  });

  app.delete('/api/admin/categories/:id', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const db = getDb();
    const idx = db.categories.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Kategori tidak ditemukan.' });
      return;
    }
    db.categories.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/lessons', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const categoryId = validateNonEmptyString(req.body?.category_id, 2, 80);
    const title = validateNonEmptyString(req.body?.title, 2, 100);
    if (!categoryId || !title) {
      res.status(400).json({ error: 'Kategori dan judul materi wajib diisi.' });
      return;
    }
    const db = getDb();
    const lesson: Lesson = {
      id: `les-${crypto.randomUUID()}`,
      category_id: categoryId,
      title,
      description: String(req.body?.description ?? ''),
      difficulty: req.body?.difficulty === 'sedang' || req.body?.difficulty === 'tantangan' ? req.body.difficulty : 'mudah',
      thumbnail: String(req.body?.thumbnail ?? 'colors'),
      audio_url: String(req.body?.audio_url ?? ''),
      is_active: req.body?.is_active !== false,
    };
    db.lessons.push(lesson);
    saveDb();
    res.status(201).json({ lesson });
  });

  app.delete('/api/admin/lessons/:id', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const db = getDb();
    const idx = db.lessons.findIndex((l) => l.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Materi tidak ditemukan.' });
      return;
    }
    db.lessons.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/activities', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const lessonId = validateNonEmptyString(req.body?.lesson_id, 2, 80);
    const title = validateNonEmptyString(req.body?.title, 2, 100);
    if (!lessonId || !title) {
      res.status(400).json({ error: 'Materi dan judul aktivitas wajib diisi.' });
      return;
    }
    const db = getDb();
    const activity: Activity = {
      id: `act-${crypto.randomUUID()}`,
      lesson_id: lessonId,
      title,
      activity_type: String(req.body?.activity_type ?? 'quiz'),
      content: typeof req.body?.content === 'object' && req.body.content ? req.body.content : {},
      sort_order: Number(req.body?.sort_order) || db.activities.length + 1,
    };
    db.activities.push(activity);
    saveDb();
    res.status(201).json({ activity });
  });

  app.delete('/api/admin/activities/:id', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const db = getDb();
    const idx = db.activities.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Aktivitas tidak ditemukan.' });
      return;
    }
    db.activities.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/questions', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const activityId = validateNonEmptyString(req.body?.activity_id, 2, 80);
    const questionText = validateNonEmptyString(req.body?.question, 3, 240);
    const correctAnswer = validateNonEmptyString(req.body?.correct_answer, 1, 100);
    const options = Array.isArray(req.body?.options)
      ? req.body.options.map((o: unknown) => String(o).trim()).filter(Boolean)
      : [];
    if (!activityId || !questionText || !correctAnswer || options.length < 2) {
      res.status(400).json({ error: 'Aktivitas, pertanyaan, minimal 2 opsi, dan jawaban benar wajib diisi.' });
      return;
    }
    const db = getDb();
    const q: Question = {
      id: `q-${crypto.randomUUID()}`,
      activity_id: activityId,
      question: questionText,
      options,
      correct_answer: correctAnswer,
      explanation: String(req.body?.explanation ?? 'Hebat sekali!'),
    };
    db.questions.push(q);
    saveDb();
    res.status(201).json({ question: q });
  });

  app.delete('/api/admin/questions/:id', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const db = getDb();
    const idx = db.questions.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Soal tidak ditemukan.' });
      return;
    }
    db.questions.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/assets', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const name = validateNonEmptyString(req.body?.name, 2, 100);
    const fileUrl = validateNonEmptyString(req.body?.file_url, 3, 250);
    if (!name || !fileUrl || !/^(https?:\/\/|\/[a-zA-Z0-9_./-]+$)/.test(fileUrl)) {
      res.status(400).json({ error: 'Nama aset dan URL yang valid (https:// atau /...) wajib diisi.' });
      return;
    }
    const assetType = ['3d-model', 'image', 'audio', 'avatar'].includes(req.body?.asset_type)
      ? req.body.asset_type
      : 'image';
    const bucket = ['avatars', '3d-models', 'learning-images', 'learning-audio', 'drawings'].includes(req.body?.bucket)
      ? req.body.bucket
      : 'learning-images';
    const db = getDb();
    const asset: AssetRecord = {
      id: `ast-${crypto.randomUUID()}`,
      name,
      asset_type: assetType,
      bucket,
      file_url: fileUrl,
      category_id: req.body?.category_id || null,
      created_at: new Date().toISOString(),
    };
    db.assets.push(asset);
    saveDb();
    res.status(201).json({ asset });
  });

  app.delete('/api/admin/assets/:id', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const db = getDb();
    const idx = db.assets.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Aset tidak ditemukan.' });
      return;
    }
    db.assets.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  app.patch('/api/admin/users/:id/role', authenticate, requireRoles('admin'), (req: Request, res: Response) => {
    const db = getDb();
    const user = db.users.find((u) => u.id === req.params.id);
    if (!user) {
      res.status(404).json({ error: 'Pengguna tidak ditemukan.' });
      return;
    }
    const role = req.body?.role;
    if (role !== 'parent' && role !== 'teacher' && role !== 'admin') {
      res.status(400).json({ error: 'Role tidak valid.' });
      return;
    }
    user.role = role;
    saveDb();
    res.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        created_at: user.created_at,
      },
    });
  });

  // ============================================================================
  // VITE / STATIC SERVING
  // ============================================================================
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
      plugins: [
        {
          name: 'disable-vite-client-ws',
          transform(code, id) {
            const cleanId = id.split('?')[0].replace(/\\/g, '/');
            if (cleanId.endsWith('/vite/dist/client/client.mjs')) {
              return {
                code: code
                  .replace(
                    'transport.connect(createHMRHandler(handleMessage));',
                    '/* HMR & WebSocket disabled in middleware mode */'
                  )
                  .replace(
                    'else throw new SendBeforeConnectError("send was called before connect");',
                    'else return;'
                  )
                  .replace(
                    'else throw new SendBeforeConnectError("invoke was called before connect");',
                    'else return;'
                  ),
                map: null,
              };
            }
          },
        },
      ],
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Keep UPLOADS_DIR ensured
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dunia Ceria 3D 2R server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
