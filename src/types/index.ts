export type UserRole = 'parent' | 'teacher' | 'admin';

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface ChildProfile {
  id: string;
  parent_id: string;
  name: string;
  avatar: string;
  birth_year: number;
  created_at: string;
  total_stars?: number;
  completed_count?: number;
  level?: number;
}

export interface LearningCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  thumbnail: string;
  sort_order: number;
  is_active: boolean;
  color_hex: string;
  building_name: string;
}

export type DifficultyLevel = 'mudah' | 'sedang' | 'tantangan';

export interface Lesson {
  id: string;
  category_id: string;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  thumbnail: string;
  audio_url: string;
  is_active: boolean;
}

export interface Activity {
  id: string;
  lesson_id: string;
  title: string;
  activity_type: string;
  content: Record<string, unknown>;
  sort_order: number;
}

export interface Question {
  id: string;
  activity_id: string;
  question: string;
  options: string[];
  correct_answer: string;
  explanation: string;
}

export interface ProgressRecord {
  id: string;
  child_id: string;
  activity_id: string;
  category_slug?: string;
  score: number;
  stars: number;
  completed: boolean;
  duration_seconds: number;
  completed_at: string;
}

export interface Achievement {
  id: string;
  child_id: string;
  badge_name: string;
  description: string;
  earned_at: string;
}

export interface DrawingRecord {
  id: string;
  child_id: string;
  title: string;
  image_url: string;
  created_at: string;
}

export type AssetType = '3d-model' | 'image' | 'audio' | 'avatar';

export interface AssetRecord {
  id: string;
  name: string;
  asset_type: AssetType;
  bucket: 'avatars' | '3d-models' | 'learning-images' | 'learning-audio' | 'drawings';
  file_url: string;
  category_id: string | null;
  created_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  sound_enabled: boolean;
  music_enabled: boolean;
  voice_enabled: boolean;
  daily_limit_minutes: number;
  disabled_categories: string[];
}

export interface CurriculumBundle {
  categories: LearningCategory[];
  lessons: Lesson[];
  activities: Activity[];
  questions: Question[];
  assets: AssetRecord[];
}

export interface ChildSummary {
  child: ChildProfile;
  progress: ProgressRecord[];
  achievements: Achievement[];
  drawings: DrawingRecord[];
  totalStars: number;
  level: number;
  levelTitle: string;
  nextLevelStars: number;
}

export interface ParentAnalytics {
  children: ChildProfile[];
  totalActivities: number;
  completedLessons: number;
  totalStars: number;
  categoryBreakdown: Array<{
    slug: string;
    name: string;
    completedCount: number;
    starsEarned: number;
    colorHex: string;
  }>;
  drawings: DrawingRecord[];
  recentProgress: ProgressRecord[];
  settings: UserSettings;
}

export interface AdminStats {
  totalUsers: number;
  totalChildren: number;
  totalCategories: number;
  totalLessons: number;
  totalActivities: number;
  totalQuestions: number;
  totalProgress: number;
  totalDrawings: number;
  totalAssets: number;
}

export type AppRoute =
  | '/'
  | '/onboarding'
  | '/login'
  | '/child'
  | '/world'
  | '/learning'
  | `/learning/${string}`
  | '/drawing'
  | '/puzzle'
  | '/rewards'
  | '/profile'
  | '/parent'
  | '/admin'
  | '/settings';
