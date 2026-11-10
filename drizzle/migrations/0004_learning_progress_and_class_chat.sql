CREATE TABLE public.explorer_progress (
  user_id uuid PRIMARY KEY,
  display_name text NOT NULL,
  is_student boolean NOT NULL DEFAULT false,
  done_lessons text[] NOT NULL DEFAULT '{}',
  passed_levels text[] NOT NULL DEFAULT '{}',
  challenges_done integer NOT NULL DEFAULT 0,
  score integer NOT NULL DEFAULT 0,
  luck integer NOT NULL DEFAULT 0,
  emojis jsonb NOT NULL DEFAULT '[]'::jsonb,
  certificates jsonb NOT NULL DEFAULT '[]'::jsonb,
  top_emoji text,
  top_emoji_rank integer NOT NULL DEFAULT 0,
  summary text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.explorer_progress TO authenticated;
GRANT ALL ON public.explorer_progress TO service_role;
ALTER TABLE public.explorer_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own progress" ON public.explorer_progress FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Staff read progress" ON public.explorer_progress FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.public_rankings()
RETURNS TABLE (display_name text, level_count integer, lessons integer, challenges_done integer, score integer, luck integer, emoji_count integer, top_emoji text, top_emoji_rank integer, certificates integer, summary text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.display_name, coalesce(array_length(p.passed_levels,1),0), coalesce(array_length(p.done_lessons,1),0),
         p.challenges_done, p.score, p.luck, jsonb_array_length(p.emojis), p.top_emoji, p.top_emoji_rank,
         jsonb_array_length(p.certificates), p.summary
  FROM public.explorer_progress p WHERE p.is_student
  ORDER BY p.score DESC, p.display_name;
$$;
GRANT EXECUTE ON FUNCTION public.public_rankings() TO anon, authenticated;

CREATE TABLE public.chat_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  author_name text NOT NULL DEFAULT '',
  author_role text NOT NULL DEFAULT 'student',
  body text NOT NULL,
  hidden boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chat_body_len CHECK (char_length(body) BETWEEN 1 AND 300)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chat_messages TO authenticated;
GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read chat" ON public.chat_messages FOR SELECT TO authenticated USING (NOT hidden OR public.is_staff(auth.uid()) OR user_id = auth.uid());
CREATE POLICY "Members post own" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND NOT hidden);
CREATE POLICY "Staff hide messages" ON public.chat_messages FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "Leads delete messages" ON public.chat_messages FOR DELETE TO authenticated USING (public.is_lead(auth.uid()));

CREATE OR REPLACE FUNCTION public.chat_fill_author()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.user_id := auth.uid();
    NEW.created_at := now();
    NEW.hidden := false;
    SELECT coalesce(display_name, 'Explorer') INTO NEW.author_name FROM public.profiles WHERE id = auth.uid();
    IF NEW.author_name IS NULL OR NEW.author_name = '' THEN NEW.author_name := 'Explorer'; END IF;
    SELECT coalesce((SELECT role::text FROM public.user_roles WHERE user_id = auth.uid()
      ORDER BY CASE role WHEN 'admin' THEN 0 WHEN 'teacher' THEN 1 WHEN 'mentor' THEN 2 ELSE 3 END LIMIT 1), 'student') INTO NEW.author_role;
  ELSE
    -- staff may only toggle hidden
    NEW.body := OLD.body; NEW.user_id := OLD.user_id; NEW.author_name := OLD.author_name;
    NEW.author_role := OLD.author_role; NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER chat_fill_author BEFORE INSERT OR UPDATE ON public.chat_messages FOR EACH ROW EXECUTE FUNCTION public.chat_fill_author();

ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;