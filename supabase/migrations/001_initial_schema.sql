-- ============================================================================
-- DUNIA CERIA 3D - Complete Supabase PostgreSQL Schema, RLS & Storage Migration
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES (Parent, Teacher, Admin)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'parent' CHECK (role IN ('parent', 'teacher', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CHILDREN (Prepared by Parent/Teacher; no separate child login needed)
CREATE TABLE IF NOT EXISTS public.children (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 60),
  avatar TEXT NOT NULL DEFAULT 'ceri',
  birth_year INTEGER NOT NULL CHECK (birth_year BETWEEN 2016 AND 2025),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. CATEGORIES (10 Kindergarten Learning Modules)
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  thumbnail TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. LESSONS
CREATE TABLE IF NOT EXISTS public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL DEFAULT 'mudah' CHECK (difficulty IN ('mudah', 'sedang', 'tantangan')),
  thumbnail TEXT NOT NULL DEFAULT '',
  audio_url TEXT NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. ACTIVITIES
CREATE TABLE IF NOT EXISTS public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  activity_type TEXT NOT NULL,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0
);

-- 6. QUESTIONS
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]'::jsonb,
  correct_answer TEXT NOT NULL,
  explanation TEXT NOT NULL DEFAULT ''
);

-- 7. PROGRESS
CREATE TABLE IF NOT EXISTS public.progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  score INTEGER NOT NULL DEFAULT 100 CHECK (score BETWEEN 0 AND 100),
  stars INTEGER NOT NULL DEFAULT 3 CHECK (stars BETWEEN 1 AND 5),
  completed BOOLEAN NOT NULL DEFAULT TRUE,
  duration_seconds INTEGER NOT NULL DEFAULT 30 CHECK (duration_seconds >= 0),
  completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. ACHIEVEMENTS
CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  badge_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  earned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (child_id, badge_name)
);

-- 9. DRAWINGS
CREATE TABLE IF NOT EXISTS public.drawings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id UUID NOT NULL REFERENCES public.children(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  image_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. ASSETS
CREATE TABLE IF NOT EXISTS public.assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('3d-model', 'image', 'audio', 'avatar')),
  file_url TEXT NOT NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. SETTINGS
CREATE TABLE IF NOT EXISTS public.settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  music_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  daily_limit_minutes INTEGER NOT NULL DEFAULT 45 CHECK (daily_limit_minutes BETWEEN 10 AND 180)
);

-- ============================================================================
-- INDEXES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_children_parent_id ON public.children(parent_id);
CREATE INDEX IF NOT EXISTS idx_lessons_category_id ON public.lessons(category_id);
CREATE INDEX IF NOT EXISTS idx_activities_lesson_id ON public.activities(lesson_id);
CREATE INDEX IF NOT EXISTS idx_questions_activity_id ON public.questions(activity_id);
CREATE INDEX IF NOT EXISTS idx_progress_child_id ON public.progress(child_id);
CREATE INDEX IF NOT EXISTS idx_progress_activity_id ON public.progress(activity_id);
CREATE INDEX IF NOT EXISTS idx_achievements_child_id ON public.achievements(child_id);
CREATE INDEX IF NOT EXISTS idx_drawings_child_id ON public.drawings(child_id);
CREATE INDEX IF NOT EXISTS idx_assets_category_id ON public.assets(category_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.children ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drawings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Profiles: users read/update own profile; admins manage all
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (id = auth.uid() OR public.is_admin());
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "Admins manage profiles" ON public.profiles FOR ALL USING (public.is_admin());

-- Children: parents/teachers only access their own children
CREATE POLICY "Parents manage own children" ON public.children FOR ALL
  USING (parent_id = auth.uid() OR public.is_admin())
  WITH CHECK (parent_id = auth.uid() OR public.is_admin());

-- Curriculum (Categories, Lessons, Activities, Questions, Assets): public read active, admin write
CREATE POLICY "Anyone reads active categories" ON public.categories FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admins manage categories" ON public.categories FOR ALL USING (public.is_admin());

CREATE POLICY "Anyone reads active lessons" ON public.lessons FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admins manage lessons" ON public.lessons FOR ALL USING (public.is_admin());

CREATE POLICY "Anyone reads activities" ON public.activities FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage activities" ON public.activities FOR ALL USING (public.is_admin());

CREATE POLICY "Anyone reads questions" ON public.questions FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage questions" ON public.questions FOR ALL USING (public.is_admin());

CREATE POLICY "Anyone reads assets" ON public.assets FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage assets" ON public.assets FOR ALL USING (public.is_admin());

-- Progress, Achievements, Drawings: parent owns child
CREATE POLICY "Parents manage child progress" ON public.progress FOR ALL
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = progress.child_id AND c.parent_id = auth.uid()) OR public.is_admin())
  WITH CHECK (EXISTS (SELECT 1 FROM public.children c WHERE c.id = progress.child_id AND c.parent_id = auth.uid()) OR public.is_admin());

CREATE POLICY "Parents manage child achievements" ON public.achievements FOR ALL
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = achievements.child_id AND c.parent_id = auth.uid()) OR public.is_admin())
  WITH CHECK (EXISTS (SELECT 1 FROM public.children c WHERE c.id = achievements.child_id AND c.parent_id = auth.uid()) OR public.is_admin());

CREATE POLICY "Parents manage child drawings" ON public.drawings FOR ALL
  USING (EXISTS (SELECT 1 FROM public.children c WHERE c.id = drawings.child_id AND c.parent_id = auth.uid()) OR public.is_admin())
  WITH CHECK (EXISTS (SELECT 1 FROM public.children c WHERE c.id = drawings.child_id AND c.parent_id = auth.uid()) OR public.is_admin());

-- Settings: user owns settings
CREATE POLICY "Users manage own settings" ON public.settings FOR ALL
  USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- ============================================================================
-- STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 2097152, ARRAY['image/png', 'image/webp', 'image/jpeg']),
  ('3d-models', '3d-models', true, 15728640, ARRAY['model/gltf-binary', 'model/gltf+json', 'application/octet-stream']),
  ('learning-images', 'learning-images', true, 5242880, ARRAY['image/png', 'image/webp', 'image/jpeg']),
  ('learning-audio', 'learning-audio', true, 5242880, ARRAY['audio/mpeg', 'audio/ogg']),
  ('drawings', 'drawings', false, 3145728, ARRAY['image/png', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read learning assets" ON storage.objects FOR SELECT
  USING (bucket_id IN ('avatars', '3d-models', 'learning-images', 'learning-audio'));

CREATE POLICY "Admins upload learning assets" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('avatars', '3d-models', 'learning-images', 'learning-audio') AND public.is_admin());

CREATE POLICY "Parents access child drawings" ON storage.objects FOR ALL
  USING (bucket_id = 'drawings' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin()))
  WITH CHECK (bucket_id = 'drawings' AND (auth.uid()::text = (storage.foldername(name))[1] OR public.is_admin()));
