-- Roles
create type public.app_role as enum ('teacher', 'mentor', 'student');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  display_name text not null,
  created_at timestamptz not null default now()
);
grant select on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('teacher', 'mentor'))
$$;

create policy "Read own profile" on public.profiles for select to authenticated using (id = auth.uid());
create policy "Staff read all profiles" on public.profiles for select to authenticated using (public.is_staff(auth.uid()));
create policy "Read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());
create policy "Staff read all roles" on public.user_roles for select to authenticated using (public.is_staff(auth.uid()));

-- Public club content that staff can edit
create table public.day_notes (
  day int primary key check (day between 1 and 12),
  title text not null check (char_length(title) between 1 and 80),
  notes text not null check (char_length(notes) between 1 and 3000),
  updated_at timestamptz not null default now(),
  updated_by uuid
);
grant select on public.day_notes to anon, authenticated;
grant insert, update, delete on public.day_notes to authenticated;
grant all on public.day_notes to service_role;
alter table public.day_notes enable row level security;
create policy "Anyone reads day notes" on public.day_notes for select to anon, authenticated using (true);
create policy "Staff add day notes" on public.day_notes for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff edit day notes" on public.day_notes for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Staff remove day notes" on public.day_notes for delete to authenticated using (public.is_staff(auth.uid()));

create table public.award_winners (
  award text primary key check (char_length(award) between 1 and 80),
  winner text not null check (char_length(winner) between 1 and 120),
  updated_at timestamptz not null default now()
);
grant select on public.award_winners to anon, authenticated;
grant insert, update, delete on public.award_winners to authenticated;
grant all on public.award_winners to service_role;
alter table public.award_winners enable row level security;
create policy "Anyone reads winners" on public.award_winners for select to anon, authenticated using (true);
create policy "Staff add winners" on public.award_winners for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff edit winners" on public.award_winners for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Staff remove winners" on public.award_winners for delete to authenticated using (public.is_staff(auth.uid()));

create table public.roster_members (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.roster_members to anon, authenticated;
grant insert, update, delete on public.roster_members to authenticated;
grant all on public.roster_members to service_role;
alter table public.roster_members enable row level security;
create policy "Anyone reads roster" on public.roster_members for select to anon, authenticated using (true);
create policy "Staff add roster" on public.roster_members for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff edit roster" on public.roster_members for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Staff remove roster" on public.roster_members for delete to authenticated using (public.is_staff(auth.uid()));

insert into public.roster_members (name, sort_order) values
  ('Mehtab Ud Deen Didar Jan', 1),
  ('Muhammad Azhan Pardar Adeel', 2),
  ('Muhammad Hamdaan Malik', 3),
  ('Muhammad Ibrahim Shams Ali', 4),
  ('Muhammad Khizer Muhammad Hanif', 5),
  ('Muhammad Yaseen Muhammad Humair', 6),
  ('Muneebah Muhammad Salman', 7),
  ('Nabeeha Hayat Khan', 8),
  ('Naeel Aziz Amir Ali Khwaja', 9),
  ('Noorul Emaan Noman Nasir', 10),
  ('Razeen Noorddin Nasrullah', 11),
  ('Rohan Ahmed Rehan Ahmed', 12),
  ('Ruhab Muhammad Saqib', 13),
  ('Saadi Sher Afzal', 14),
  ('Samrana Zeeshan Lakhpati', 15),
  ('Sara Damani Faizan Suleman Damani', 16),
  ('Shan Saeed Saeed Hussain', 17),
  ('Sinan Karim Ajmal Karim', 18),
  ('Soha Salman', 19),
  ('Syeda Aizah Salman Syed', 20),
  ('Umm E Hani Muhammad Burhan', 21),
  ('Urooj Umair', 22),
  ('Zunaira Fayyaz', 23),
  ('Haniya Asif', 24),
  ('Hanya Fatima', 25);

create table public.club_photos (
  id uuid primary key default gen_random_uuid(),
  path text not null,
  caption text not null check (char_length(caption) between 1 and 80),
  alt text not null check (char_length(alt) between 1 and 300),
  width int not null default 1200,
  height int not null default 1200,
  uploaded_by uuid,
  created_at timestamptz not null default now()
);
grant select on public.club_photos to anon, authenticated;
grant insert, update, delete on public.club_photos to authenticated;
grant all on public.club_photos to service_role;
alter table public.club_photos enable row level security;
create policy "Anyone reads photos" on public.club_photos for select to anon, authenticated using (true);
create policy "Staff add photos" on public.club_photos for insert to authenticated with check (public.is_staff(auth.uid()));
create policy "Staff edit photos" on public.club_photos for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
create policy "Staff remove photos" on public.club_photos for delete to authenticated using (public.is_staff(auth.uid()));

-- Private notes for teacher and mentors
create table public.staff_notes (
  id uuid primary key default gen_random_uuid(),
  body text not null check (char_length(body) between 1 and 1000),
  author_id uuid not null default auth.uid(),
  author_name text not null,
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.staff_notes to authenticated;
grant all on public.staff_notes to service_role;
alter table public.staff_notes enable row level security;
create policy "Staff read notes" on public.staff_notes for select to authenticated using (public.is_staff(auth.uid()));
create policy "Staff add notes" on public.staff_notes for insert to authenticated with check (public.is_staff(auth.uid()) and author_id = auth.uid());
create policy "Authors or teacher remove notes" on public.staff_notes for delete to authenticated using (author_id = auth.uid() or public.has_role(auth.uid(), 'teacher'));

-- Each explorer's own prompt notebook
create table public.student_prompts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  prompt text not null check (char_length(prompt) between 1 and 300),
  stars int not null default 0 check (stars between 0 and 6),
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.student_prompts to authenticated;
grant all on public.student_prompts to service_role;
alter table public.student_prompts enable row level security;
create policy "Read own prompts" on public.student_prompts for select to authenticated using (user_id = auth.uid());
create policy "Staff read all prompts" on public.student_prompts for select to authenticated using (public.is_staff(auth.uid()));
create policy "Add own prompts" on public.student_prompts for insert to authenticated with check (user_id = auth.uid());
create policy "Remove own prompts" on public.student_prompts for delete to authenticated using (user_id = auth.uid());

-- Photo files: anyone can view, only staff can upload or remove
create policy "Staff upload club photos" on storage.objects for insert to authenticated with check (bucket_id = 'club-photos' and public.is_staff(auth.uid()));
create policy "Staff remove club photos" on storage.objects for delete to authenticated using (bucket_id = 'club-photos' and public.is_staff(auth.uid()));