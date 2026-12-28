ALTER TABLE public.profiles
  ADD COLUMN full_name text;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_full_name_length
  CHECK (full_name IS NULL OR (char_length(btrim(full_name)) BETWEEN 2 AND 120));

UPDATE public.profiles AS p
SET full_name = NULLIF(btrim(u.raw_user_meta_data ->> 'full_name'), '')
FROM auth.users AS u
WHERE u.id = p.id
  AND p.full_name IS NULL
  AND NULLIF(btrim(u.raw_user_meta_data ->> 'full_name'), '') IS NOT NULL
  AND char_length(btrim(u.raw_user_meta_data ->> 'full_name')) BETWEEN 2 AND 120;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.profiles (id, email, username, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, 'kodcu'), '@', 1)),
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'full_name'), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$function$;