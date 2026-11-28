import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  Achievement,
  Activity,
  AssetRecord,
  ChildProfile,
  DrawingRecord,
  LearningCategory,
  Lesson,
  Profile,
  ProgressRecord,
  Question,
  UserSettings,
} from '../src/types/index.ts';
import {
  SEED_ACTIVITIES,
  SEED_ASSETS,
  SEED_CATEGORIES,
  SEED_LESSONS,
  SEED_QUESTIONS,
} from '../src/config/curriculum.ts';

export interface StoredUser extends Profile {
  password_hash: string;
  password_salt: string;
}

export interface DatabaseState {
  adminCredentialHash: string | null;
  adminCredentialSalt: string | null;
  users: StoredUser[];
  children: ChildProfile[];
  categories: LearningCategory[];
  lessons: Lesson[];
  activities: Activity[];
  questions: Question[];
  progress: ProgressRecord[];
  achievements: Achievement[];
  drawings: DrawingRecord[];
  assets: AssetRecord[];
  settings: UserSettings[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'dunia-ceria.json');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
export const DRAWINGS_DIR = path.resolve(UPLOADS_DIR, 'drawings');

function ensureDirs(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(DRAWINGS_DIR, { recursive: true });
}

export function hashSecret(secret: string, existingSalt?: string): { hash: string; salt: string } {
  const salt = existingSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return { hash: derived, salt };
}

export function verifySecret(secret: string, storedHash: string, salt: string): boolean {
  const { hash } = hashSecret(secret, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(storedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createInitialState(): DatabaseState {
  const defaultParentId = 'user-parent-demo';
  const demoPass = hashSecret('ceria1234');
  const now = new Date().toISOString();

  return {
    adminCredentialHash: null,
    adminCredentialSalt: null,
    users: [
      {
        id: defaultParentId,
        full_name: 'Ibu Sari (Guru TK)',
        email: 'guru@duniaceria.id',
        role: 'teacher',
        password_hash: demoPass.hash,
        password_salt: demoPass.salt,
        created_at: now,
      },
    ],
    children: [
      {
        id: 'child-bintang',
        parent_id: defaultParentId,
        name: 'Bintang',
        avatar: 'ceri',
        birth_year: 2021,
        created_at: now,
      },
      {
        id: 'child-nadia',
        parent_id: defaultParentId,
        name: 'Nadia',
        avatar: 'kucing',
        birth_year: 2020,
        created_at: now,
      },
    ],
    categories: structuredClone(SEED_CATEGORIES),
    lessons: structuredClone(SEED_LESSONS),
    activities: structuredClone(SEED_ACTIVITIES),
    questions: structuredClone(SEED_QUESTIONS),
    progress: [
      {
        id: 'prog-seed-1',
        child_id: 'child-bintang',
        activity_id: 'act-colors-explore',
        category_slug: 'colors',
        score: 100,
        stars: 3,
        completed: true,
        duration_seconds: 95,
        completed_at: now,
      },
      {
        id: 'prog-seed-2',
        child_id: 'child-bintang',
        activity_id: 'act-counting-1',
        category_slug: 'counting',
        score: 100,
        stars: 3,
        completed: true,
        duration_seconds: 120,
        completed_at: now,
      },
      {
        id: 'prog-seed-3',
        child_id: 'child-nadia',
        activity_id: 'act-alphabet-az',
        category_slug: 'alphabet',
        score: 100,
        stars: 3,
        completed: true,
        duration_seconds: 110,
        completed_at: now,
      },
    ],
    achievements: [
      {
        id: 'ach-seed-1',
        child_id: 'child-bintang',
        badge_name: 'Penjelajah Warna',
        description: 'Menyelesaikan petualangan warna pertama bersama Ceri!',
        earned_at: now,
      },
    ],
    drawings: [],
    assets: structuredClone(SEED_ASSETS),
    settings: [
      {
        id: 'set-default',
        user_id: defaultParentId,
        sound_enabled: true,
        music_enabled: true,
        voice_enabled: true,
        daily_limit_minutes: 45,
        disabled_categories: [],
      },
    ],
  };
}

let cachedState: DatabaseState | null = null;

export function getDb(): DatabaseState {
  if (cachedState) return cachedState;
  ensureDirs();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      cachedState = JSON.parse(raw) as DatabaseState;
      return cachedState;
    } catch {
      cachedState = createInitialState();
      saveDb();
      return cachedState;
    }
  }
  cachedState = createInitialState();
  saveDb();
  return cachedState;
}

export function saveDb(): void {
  ensureDirs();
  if (!cachedState) return;
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(cachedState, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}
