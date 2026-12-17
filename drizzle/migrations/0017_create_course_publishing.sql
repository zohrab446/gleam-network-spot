CREATE TABLE public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  instructor_name text NOT NULL,
  level text NOT NULL DEFAULT 'beginner' CHECK (level IN ('beginner','intermediate','advanced')),
  access text NOT NULL DEFAULT 'free' CHECK (access IN ('free','pro')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published')),
  accent text NOT NULL DEFAULT 'indigo',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.courses TO authenticated;
GRANT ALL ON public.courses TO service_role;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE INDEX courses_owner_id_idx ON public.courses (owner_id, updated_at DESC);
CREATE INDEX courses_status_created_idx ON public.courses (status, created_at DESC);
CREATE POLICY courses_read ON public.courses FOR SELECT TO authenticated
  USING (status = 'published' OR owner_id = (select auth.uid()) OR public.has_role((select auth.uid()), 'admin'));
CREATE TRIGGER courses_set_updated_at BEFORE UPDATE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.can_manage_course(p_course uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin') OR EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = p_course AND c.owner_id = auth.uid() AND public.has_role(auth.uid(), 'egitmen')
  )
$$;
REVOKE EXECUTE ON FUNCTION public.can_manage_course(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.can_manage_course(uuid) TO authenticated, service_role;

CREATE TABLE public.course_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  position integer NOT NULL DEFAULT 1 CHECK (position > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.course_sections TO authenticated;
GRANT ALL ON public.course_sections TO service_role;
ALTER TABLE public.course_sections ENABLE ROW LEVEL SECURITY;
CREATE INDEX course_sections_course_position_idx ON public.course_sections (course_id, position);
CREATE POLICY course_sections_read ON public.course_sections FOR SELECT TO authenticated
  USING (public.can_manage_course(course_id) OR EXISTS (
    SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.status = 'published'
  ));

CREATE TABLE public.course_lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section_id uuid NOT NULL REFERENCES public.course_sections(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  video_path text NOT NULL,
  duration_seconds integer NOT NULL CHECK (duration_seconds > 0 AND duration_seconds <= 86400),
  position integer NOT NULL DEFAULT 1 CHECK (position > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (video_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.mp4$')
);
GRANT SELECT ON public.course_lessons TO authenticated;
GRANT ALL ON public.course_lessons TO service_role;
ALTER TABLE public.course_lessons ENABLE ROW LEVEL SECURITY;
CREATE INDEX course_lessons_section_position_idx ON public.course_lessons (section_id, position);
CREATE POLICY course_lessons_read ON public.course_lessons FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.course_sections s
    WHERE s.id = section_id AND (public.can_manage_course(s.course_id) OR EXISTS (
      SELECT 1 FROM public.courses c WHERE c.id = s.course_id AND c.status = 'published'
    ))
  ));

CREATE TABLE public.course_enrollments (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);
GRANT SELECT ON public.course_enrollments TO authenticated;
GRANT ALL ON public.course_enrollments TO service_role;
ALTER TABLE public.course_enrollments ENABLE ROW LEVEL SECURITY;
CREATE INDEX course_enrollments_course_idx ON public.course_enrollments (course_id, created_at DESC);
CREATE POLICY course_enrollments_read ON public.course_enrollments FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE TABLE public.course_lesson_progress (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.course_lessons(id) ON DELETE CASCADE,
  completed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);
GRANT SELECT ON public.course_lesson_progress TO authenticated;
GRANT ALL ON public.course_lesson_progress TO service_role;
ALTER TABLE public.course_lesson_progress ENABLE ROW LEVEL SECURITY;
CREATE INDEX course_lesson_progress_lesson_idx ON public.course_lesson_progress (lesson_id, completed_at DESC);
CREATE POLICY course_lesson_progress_read ON public.course_lesson_progress FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE POLICY course_video_upload ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'course-videos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND (public.has_role((select auth.uid()), 'admin') OR public.has_role((select auth.uid()), 'egitmen'))
    AND name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.mp4$');
CREATE POLICY course_video_update ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'course-videos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND (public.has_role((select auth.uid()), 'admin') OR public.has_role((select auth.uid()), 'egitmen')))
  WITH CHECK (bucket_id = 'course-videos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND (public.has_role((select auth.uid()), 'admin') OR public.has_role((select auth.uid()), 'egitmen')));
CREATE POLICY course_video_delete ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'course-videos'
    AND (storage.foldername(name))[1] = (select auth.uid())::text
    AND (public.has_role((select auth.uid()), 'admin') OR public.has_role((select auth.uid()), 'egitmen')));
CREATE POLICY course_video_owner_read ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'course-videos'
    AND ((storage.foldername(name))[1] = (select auth.uid())::text OR public.has_role((select auth.uid()), 'admin')));