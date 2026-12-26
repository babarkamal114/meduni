-- Case study images and richer metadata

ALTER TABLE learning_case_studies
  ADD COLUMN IF NOT EXISTS cover_image_url TEXT,
  ADD COLUMN IF NOT EXISTS outcome_image_url TEXT,
  ADD COLUMN IF NOT EXISTS estimated_time TEXT,
  ADD COLUMN IF NOT EXISTS difficulty TEXT DEFAULT 'intermediate',
  ADD COLUMN IF NOT EXISTS specialty TEXT;

ALTER TABLE learning_case_study_steps
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS image_alt TEXT;
