CREATE TABLE public.job_postings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL DEFAULT auth.uid(),
  company text NOT NULL,
  title text NOT NULL,
  location text NOT NULL DEFAULT '',
  job_type text NOT NULL DEFAULT 'Tam zamanlı',
  description text NOT NULL DEFAULT '',
  requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.job_postings TO authenticated;
GRANT ALL ON public.job_postings TO service_role;
ALTER TABLE public.job_postings ENABLE ROW LEVEL SECURITY;
CREATE POLICY jobs_read ON public.job_postings FOR SELECT TO authenticated
  USING (status = 'open' OR owner_id = auth.uid() OR public.has_role(auth.uid(),'admin'));
CREATE POLICY jobs_insert ON public.job_postings FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid() AND (public.has_role(auth.uid(),'sirket') OR public.has_role(auth.uid(),'admin')));
CREATE POLICY jobs_update ON public.job_postings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (owner_id = auth.uid() AND public.has_role(auth.uid(),'sirket')))
  WITH CHECK (public.has_role(auth.uid(),'admin') OR (owner_id = auth.uid() AND public.has_role(auth.uid(),'sirket')));
CREATE POLICY jobs_delete ON public.job_postings FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(),'admin') OR (owner_id = auth.uid() AND public.has_role(auth.uid(),'sirket')));
CREATE TRIGGER job_postings_updated_at BEFORE UPDATE ON public.job_postings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();