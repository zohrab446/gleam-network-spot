REVOKE UPDATE ON public.job_applications FROM authenticated;
GRANT UPDATE (status) ON public.job_applications TO authenticated;