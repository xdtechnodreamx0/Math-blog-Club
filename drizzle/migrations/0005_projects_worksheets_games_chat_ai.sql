CREATE TABLE public.club_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  emoji text NOT NULL DEFAULT '🚀',
  blurb text NOT NULL DEFAULT '',
  href text NOT NULL,
  section text NOT NULL DEFAULT 'team',
  group_name text NOT NULL DEFAULT '',
  members text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  added_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_projects_section CHECK (section IN ('team','extra')),
  CONSTRAINT club_projects_href CHECK (href ~ '^https://')
);
GRANT SELECT ON public.club_projects TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_projects TO authenticated;
GRANT ALL ON public.club_projects TO service_role;
ALTER TABLE public.club_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads projects" ON public.club_projects FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff add projects" ON public.club_projects FOR INSERT TO authenticated WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff edit projects" ON public.club_projects FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Staff remove projects" ON public.club_projects FOR DELETE TO authenticated USING (public.is_staff(auth.uid()));

CREATE TABLE public.club_worksheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  path text NOT NULL,
  added_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.club_worksheets TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_worksheets TO authenticated;
GRANT ALL ON public.club_worksheets TO service_role;
ALTER TABLE public.club_worksheets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads worksheets" ON public.club_worksheets FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Leads add worksheets" ON public.club_worksheets FOR INSERT TO authenticated WITH CHECK (public.is_lead(auth.uid()));
CREATE POLICY "Leads remove worksheets" ON public.club_worksheets FOR DELETE TO authenticated USING (public.is_lead(auth.uid()));

ALTER TABLE public.explorer_progress ADD COLUMN IF NOT EXISTS game_points integer NOT NULL DEFAULT 0;
ALTER TABLE public.explorer_progress ADD COLUMN IF NOT EXISTS games_played integer NOT NULL DEFAULT 0;
ALTER TABLE public.explorer_progress ADD COLUMN IF NOT EXISTS game_day date;
ALTER TABLE public.explorer_progress ADD COLUMN IF NOT EXISTS game_points_today integer NOT NULL DEFAULT 0;

DROP FUNCTION IF EXISTS public.public_rankings();
CREATE FUNCTION public.public_rankings()
RETURNS TABLE (display_name text, level_count integer, lessons integer, challenges_done integer, score integer, luck integer, emoji_count integer, top_emoji text, top_emoji_rank integer, certificates integer, summary text, game_points integer, games_played integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.display_name, coalesce(array_length(p.passed_levels,1),0), coalesce(array_length(p.done_lessons,1),0),
         p.challenges_done, p.score, p.luck, jsonb_array_length(p.emojis), p.top_emoji, p.top_emoji_rank,
         jsonb_array_length(p.certificates), p.summary, p.game_points, p.games_played
  FROM public.explorer_progress p WHERE p.is_student
  ORDER BY p.score DESC, p.display_name;
$$;
GRANT EXECUTE ON FUNCTION public.public_rankings() TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.chat_fill_author()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NULL THEN
      -- server (Pixel) posts keep their own author fields
      NEW.created_at := now();
      RETURN NEW;
    END IF;
    NEW.user_id := auth.uid();
    NEW.created_at := now();
    NEW.hidden := false;
    SELECT coalesce(display_name, 'Explorer') INTO NEW.author_name FROM public.profiles WHERE id = auth.uid();
    IF NEW.author_name IS NULL OR NEW.author_name = '' THEN NEW.author_name := 'Explorer'; END IF;
    SELECT coalesce((SELECT role::text FROM public.user_roles WHERE user_id = auth.uid()
      ORDER BY CASE role WHEN 'admin' THEN 0 WHEN 'teacher' THEN 1 WHEN 'mentor' THEN 2 ELSE 3 END LIMIT 1), 'student') INTO NEW.author_role;
  ELSE
    NEW.body := OLD.body; NEW.user_id := OLD.user_id; NEW.author_name := OLD.author_name;
    NEW.author_role := OLD.author_role; NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END $$;
ALTER TABLE public.chat_messages DROP CONSTRAINT IF EXISTS chat_body_len;
ALTER TABLE public.chat_messages ADD CONSTRAINT chat_body_len CHECK (char_length(body) BETWEEN 1 AND 1200);