-- Case study MCQ quiz (mirrors module lesson / content quiz patterns)

ALTER TABLE learning_case_studies
  ADD COLUMN IF NOT EXISTS quiz_questions JSONB,
  ADD COLUMN IF NOT EXISTS pass_threshold_percent INT NOT NULL DEFAULT 80;

CREATE TABLE IF NOT EXISTS user_case_study_quiz_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  case_study_id UUID NOT NULL REFERENCES learning_case_studies(id) ON DELETE CASCADE,
  score_percent INT NOT NULL,
  passed BOOLEAN NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_user_case_study_quiz_attempts_user_id ON user_case_study_quiz_attempts(user_id);
CREATE INDEX IF NOT EXISTS idx_user_case_study_quiz_attempts_case_study_id ON user_case_study_quiz_attempts(case_study_id);

ALTER TABLE user_case_study_quiz_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own case study quiz attempts" ON user_case_study_quiz_attempts;
CREATE POLICY "Users can view own case study quiz attempts"
  ON user_case_study_quiz_attempts FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own case study quiz attempts" ON user_case_study_quiz_attempts;
CREATE POLICY "Users can insert own case study quiz attempts"
  ON user_case_study_quiz_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT ON user_case_study_quiz_attempts TO authenticated;
