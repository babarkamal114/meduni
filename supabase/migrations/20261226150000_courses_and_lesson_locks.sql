-- Courses hold modules, modules hold lessons.
-- Safe to run more than once. Nothing is deleted: existing modules, lessons,
-- progress and certificates all stay as they are.
--
-- Deploy the matching site code BEFORE running this on a live database. The last
-- part stops browsers reading lessons directly, which the older code relied on.

CREATE TABLE IF NOT EXISTS public.learning_courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  cover_url TEXT,
  -- course: every lesson in order. module: in order inside each module. off: open.
  lock_mode TEXT NOT NULL DEFAULT 'course' CHECK (lock_mode IN ('course', 'module', 'off')),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

DROP TRIGGER IF EXISTS update_learning_courses_updated_at ON public.learning_courses;
CREATE TRIGGER update_learning_courses_updated_at
  BEFORE UPDATE ON public.learning_courses
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Only the server reads and writes courses, so there are no policies on purpose.
ALTER TABLE public.learning_courses ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.learning_courses FROM anon, authenticated;
GRANT ALL ON public.learning_courses TO service_role;

ALTER TABLE public.learning_modules
  ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.learning_courses(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_learning_modules_course_id ON public.learning_modules(course_id);

-- The first time only, put the modules you already have into one course, so
-- learners keep seeing them. Lessons lock inside each module, not across them.
DO $$
DECLARE
  first_course UUID;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.learning_courses)
     AND EXISTS (SELECT 1 FROM public.learning_modules) THEN
    INSERT INTO public.learning_courses (slug, title, description, lock_mode)
    VALUES ('clinical-essentials', 'Clinical essentials', 'Your existing modules, together in one course.', 'module')
    RETURNING id INTO first_course;
    UPDATE public.learning_modules SET course_id = first_course WHERE course_id IS NULL;
  END IF;
END $$;

-- Make the locks real. Before this, anyone could read every lesson, video link and
-- quiz answer from the public API, or mark their own lessons and quizzes as passed.
REVOKE ALL ON public.learning_lessons FROM anon, authenticated;
REVOKE INSERT, UPDATE, DELETE ON
  public.user_lesson_completions,
  public.user_quiz_attempts,
  public.user_content_quiz_attempts,
  public.user_case_study_quiz_attempts,
  public.user_module_certifications
FROM anon, authenticated;
GRANT ALL ON
  public.learning_lessons,
  public.user_lesson_completions,
  public.user_quiz_attempts,
  public.user_content_quiz_attempts,
  public.user_case_study_quiz_attempts,
  public.user_module_certifications
TO service_role;
