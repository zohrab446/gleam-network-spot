CREATE OR REPLACE FUNCTION public.instructor_exam_participant_directory(
  p_exam_id uuid,
  p_search text DEFAULT '',
  p_offset integer DEFAULT 0,
  p_limit integer DEFAULT 12
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
WITH submissions AS (
  SELECT user_id, created_at AS submitted_at
  FROM public.instructor_exam_attempts
  WHERE exam_id = p_exam_id
  UNION ALL
  SELECT user_id, created_at AS submitted_at
  FROM public.instructor_written_submissions
  WHERE exam_id = p_exam_id
  UNION ALL
  SELECT user_id, updated_at AS submitted_at
  FROM public.instructor_exam_submissions
  WHERE exam_id = p_exam_id
),
directory AS (
  SELECT user_id, count(*)::bigint AS submission_count, max(submitted_at) AS last_submitted_at
  FROM submissions
  GROUP BY user_id
),
filtered AS (
  SELECT
    d.user_id,
    d.submission_count,
    d.last_submitted_at,
    p.full_name,
    p.username,
    lower(coalesce(nullif(btrim(p.full_name), ''), nullif(btrim(p.username), ''), 'adı belirtilmemiş')) AS sort_name
  FROM directory d
  LEFT JOIN public.profiles p ON p.id = d.user_id
  WHERE btrim(coalesce(p_search, '')) = ''
    OR position(lower(btrim(coalesce(p_search, ''))) IN lower(coalesce(p.full_name, '') || ' ' || coalesce(p.username, ''))) > 0
),
paged AS (
  SELECT *
  FROM filtered
  ORDER BY sort_name, user_id
  OFFSET greatest(coalesce(p_offset, 0), 0)
  LIMIT least(greatest(coalesce(p_limit, 12), 1), 50)
)
SELECT jsonb_build_object(
  'total_count', (SELECT count(*) FROM directory),
  'matching_count', (SELECT count(*) FROM filtered),
  'participants', coalesce((
    SELECT jsonb_agg(
      jsonb_build_object(
        'user_id', user_id,
        'full_name', full_name,
        'username', username,
        'submission_count', submission_count,
        'last_submitted_at', last_submitted_at
      ) ORDER BY sort_name, user_id
    )
    FROM paged
  ), '[]'::jsonb)
);
$$;

REVOKE ALL ON FUNCTION public.instructor_exam_participant_directory(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.instructor_exam_participant_directory(uuid, text, integer, integer) TO service_role;
COMMENT ON FUNCTION public.instructor_exam_participant_directory(uuid, text, integer, integer) IS 'Server-only instructor exam participant directory; callers must verify exam management access before execution.';