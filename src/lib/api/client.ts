import type {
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
  Question,
  UserSettings,
} from '../../types/index';
import {
  adminCreateAssetFs,
  adminCreateCategoryFs,
  adminCreateLessonFs,
  adminCreateQuestionFs,
  adminDeleteDocFs,
  adminUpdateUserRoleFs,
  getAdminOverviewFs,
  getChildSummaryFs,
  getChildrenFs,
  getCurriculumFs,
  getDrawingsFs,
  getParentAnalyticsFs,
  getSettingsFs,
  saveDrawingFs,
  saveProgressFs,
  updateChildAvatarFs,
  updateChildFs,
  updateSettingsFs,
  createChildFs,
  deleteChildFs,
  deleteDrawingFs,
} from '../firebase/firestoreService';
import { formatFirestoreUserError } from '../firebase/errors';

let authTokenInMemory: string | null = null;

export function setAuthToken(token: string | null) {
  authTokenInMemory = token;
}

export function getAuthToken(): string | null {
  return authTokenInMemory;
}

async function runFs<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw new Error(formatFirestoreUserError(err));
  }
}

const OFFLINE_PACKS_KEY = 'dunia_ceria_offline_packs';

export function getDownloadedOfflineSlugs(): string[] {
  try {
    const raw = localStorage.getItem(OFFLINE_PACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function saveOfflineCategoryPack(slug: string, curriculum: CurriculumBundle) {
  try {
    const slugs = new Set(getDownloadedOfflineSlugs());
    slugs.add(slug);
    localStorage.setItem(OFFLINE_PACKS_KEY, JSON.stringify([...slugs]));
    localStorage.setItem('dunia_ceria_curriculum_cache', JSON.stringify(curriculum));
  } catch {
    // ignore storage quota errors
  }
}

export function removeOfflineCategoryPack(slug: string) {
  try {
    const slugs = getDownloadedOfflineSlugs().filter((s) => s !== slug);
    localStorage.setItem(OFFLINE_PACKS_KEY, JSON.stringify(slugs));
  } catch {
    // ignore
  }
}

export function getCachedCurriculum(): CurriculumBundle | null {
  try {
    const raw = localStorage.getItem('dunia_ceria_curriculum_cache');
    return raw ? (JSON.parse(raw) as CurriculumBundle) : null;
  } catch {
    return null;
  }
}

export const api = {
  getCurriculum: () => runFs(() => getCurriculumFs()),
  getChildren: () => runFs(() => getChildrenFs()),
  getPublicChildren: () => runFs(() => getChildrenFs()),
  getChildSummary: (childId: string) => runFs(() => getChildSummaryFs(childId)),
  updateChildAvatar: (childId: string, avatar: string) =>
    runFs(() => updateChildAvatarFs(childId, avatar)),
  saveProgress: (payload: {
    child_id: string;
    activity_id: string;
    category_slug: string;
    score?: number;
    stars?: number;
    duration_seconds?: number;
  }) => runFs(() => saveProgressFs(payload)),
  getDrawings: (childId: string) => runFs(() => getDrawingsFs(childId)),
  saveDrawing: (payload: { child_id: string; title: string; image_data: string }) =>
    runFs(() => saveDrawingFs(payload)),
  deleteDrawing: (id: string, childId?: string) =>
    runFs(() => {
      if (!childId) throw new Error('Profil anak diperlukan untuk menghapus karya.');
      return deleteDrawingFs(childId, id);
    }),
  getSettings: () => runFs(() => getSettingsFs()),
  updateSettings: (payload: Partial<UserSettings>) => runFs(() => updateSettingsFs(payload)),

  // Parent
  getParentAnalytics: () => runFs(() => getParentAnalyticsFs()),
  createChild: (payload: { name: string; avatar: string; birth_year: number }) =>
    runFs(() => createChildFs(payload)),
  updateChild: (id: string, payload: { name: string; avatar: string; birth_year: number }) =>
    runFs(() => updateChildFs(id, payload)),
  deleteChild: (id: string) => runFs(() => deleteChildFs(id)),

  // Admin
  getAdminOverview: () =>
    runFs(() =>
      getAdminOverviewFs() as Promise<{
        stats: AdminStats;
        categories: LearningCategory[];
        lessons: Lesson[];
        activities: CurriculumBundle['activities'];
        questions: Question[];
        assets: AssetRecord[];
        users: Profile[];
      }>
    ),
  adminCreateCategory: (payload: Partial<LearningCategory>) =>
    runFs(() => adminCreateCategoryFs(payload)),
  adminDeleteCategory: (id: string) => runFs(() => adminDeleteDocFs('categories', id)),
  adminCreateLesson: (payload: Partial<Lesson>) => runFs(() => adminCreateLessonFs(payload)),
  adminDeleteLesson: (id: string) => runFs(() => adminDeleteDocFs('lessons', id)),
  adminCreateQuestion: (payload: Partial<Question>) => runFs(() => adminCreateQuestionFs(payload)),
  adminDeleteQuestion: (id: string) => runFs(() => adminDeleteDocFs('questions', id)),
  adminCreateAsset: (payload: Partial<AssetRecord>) => runFs(() => adminCreateAssetFs(payload)),
  adminDeleteAsset: (id: string) => runFs(() => adminDeleteDocFs('assets', id)),
  adminUpdateUserRole: (id: string, role: Profile['role']) =>
    runFs(() => adminUpdateUserRoleFs(id, role)),
};
