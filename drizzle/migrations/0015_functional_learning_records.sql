CREATE TABLE public.exam_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exam_id text NOT NULL CHECK (exam_id = 'python-basics'),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  correct_count integer NOT NULL CHECK (correct_count >= 0),
  total_questions integer NOT NULL CHECK (total_questions > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX exam_attempts_user_created_idx ON public.exam_attempts (user_id, created_at DESC);
GRANT SELECT ON public.exam_attempts TO authenticated;
GRANT ALL ON public.exam_attempts TO service_role;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY exam_attempts_read_own ON public.exam_attempts FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
COMMENT ON TABLE public.exam_attempts IS 'Server-scored quiz attempts. Clients may read their own rows but cannot insert scores directly.';

CREATE TABLE public.exam_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  exam_id text NOT NULL CHECK (exam_id IN ('personal-blog', 'rest-api', 'sales-analysis')),
  github_url text NOT NULL CHECK (github_url ~ '^https://github\.com/[^/]+/[^/]+/?$'),
  status text NOT NULL DEFAULT 'submitted' CHECK (status = 'submitted'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, exam_id)
);
CREATE INDEX exam_submissions_user_idx ON public.exam_submissions (user_id);
GRANT SELECT ON public.exam_submissions TO authenticated;
GRANT ALL ON public.exam_submissions TO service_role;
ALTER TABLE public.exam_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY exam_submissions_read_own ON public.exam_submissions FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
COMMENT ON TABLE public.exam_submissions IS 'User GitHub submissions. A submission is evidence of delivery, not an independently verified skill score.';

CREATE TABLE public.competition_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id uuid NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'submitted' CHECK (status = 'submitted'),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (competition_id, user_id)
);
CREATE INDEX competition_applications_user_idx ON public.competition_applications (user_id, created_at DESC);
CREATE INDEX competition_applications_competition_idx ON public.competition_applications (competition_id);
GRANT SELECT ON public.competition_applications TO authenticated;
GRANT ALL ON public.competition_applications TO service_role;
ALTER TABLE public.competition_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY competition_applications_read_own ON public.competition_applications FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
COMMENT ON TABLE public.competition_applications IS 'Persisted member applications; only the owner can read their application through the client.';