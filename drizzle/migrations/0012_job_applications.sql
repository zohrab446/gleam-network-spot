CREATE TABLE public.job_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES public.job_postings(id) ON DELETE CASCADE,
  applicant_id uuid NOT NULL DEFAULT auth.uid(),
  full_name text NOT NULL,
  email text NOT NULL,
  cover_note text NOT NULL DEFAULT '',
  cv_path text NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','reviewing','interview','rejected','accepted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, applicant_id),
  CHECK (cv_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.pdf$')
);
GRANT SELECT, INSERT, UPDATE ON public.job_applications TO authenticated;
GRANT ALL ON public.job_applications TO service_role;
ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_manage_job(p_job uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(),'admin') OR EXISTS (
    SELECT 1 FROM public.job_postings j WHERE j.id = p_job AND j.owner_id = auth.uid() AND public.has_role(auth.uid(),'sirket'))
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_job(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_job(uuid) TO authenticated;

CREATE POLICY apps_insert ON public.job_applications FOR INSERT TO authenticated
  WITH CHECK (applicant_id = auth.uid() AND status = 'new' AND split_part(cv_path,'/',1) = auth.uid()::text
    AND EXISTS (SELECT 1 FROM public.job_postings j WHERE j.id = job_id AND j.status = 'open'));
CREATE POLICY apps_read ON public.job_applications FOR SELECT TO authenticated
  USING (applicant_id = auth.uid() OR public.can_manage_job(job_id));
CREATE POLICY apps_update ON public.job_applications FOR UPDATE TO authenticated
  USING (public.can_manage_job(job_id)) WITH CHECK (public.can_manage_job(job_id));

CREATE POLICY cv_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'job-cvs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY cv_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'job-cvs' AND ((storage.foldername(name))[1] = auth.uid()::text
    OR EXISTS (SELECT 1 FROM public.job_applications a WHERE a.cv_path = name AND public.can_manage_job(a.job_id))));