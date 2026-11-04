-- Staff now includes the admin
create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('teacher', 'mentor', 'admin'))
$$;

-- Teacher or admin (the "lead" roles)
create or replace function public.is_lead(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('teacher', 'admin'))
$$;

-- Awards and roster: teacher and admin only
drop policy if exists "Staff add winners" on public.award_winners;
drop policy if exists "Staff edit winners" on public.award_winners;
drop policy if exists "Staff remove winners" on public.award_winners;
create policy "Leads add winners" on public.award_winners for insert to authenticated with check (public.is_lead(auth.uid()));
create policy "Leads edit winners" on public.award_winners for update to authenticated using (public.is_lead(auth.uid())) with check (public.is_lead(auth.uid()));
create policy "Leads remove winners" on public.award_winners for delete to authenticated using (public.is_lead(auth.uid()));

drop policy if exists "Staff add roster" on public.roster_members;
drop policy if exists "Staff edit roster" on public.roster_members;
drop policy if exists "Staff remove roster" on public.roster_members;
create policy "Leads add roster" on public.roster_members for insert to authenticated with check (public.is_lead(auth.uid()));
create policy "Leads edit roster" on public.roster_members for update to authenticated using (public.is_lead(auth.uid())) with check (public.is_lead(auth.uid()));
create policy "Leads remove roster" on public.roster_members for delete to authenticated using (public.is_lead(auth.uid()));

comment on table public.staff_notes is 'DEPRECATED: shared staff notes removed from the site (no group chats).';

-- Who can sign in. Only the server (service role) reads or writes this table.
create table public.club_logins (
  id uuid primary key default gen_random_uuid(),
  kind public.app_role not null,
  display_name text not null check (char_length(display_name) between 1 and 80),
  sort_order int not null default 0,
  user_id uuid unique,
  username text unique,
  password_hash text,
  signed_in boolean not null default false,
  signed_in_at timestamptz,
  failed_attempts int not null default 0,
  blocked_until timestamptz,
  created_at timestamptz not null default now(),
  unique (kind, display_name)
);
grant all on public.club_logins to service_role;
alter table public.club_logins enable row level security;

create or replace function public.check_login_password(_id uuid, _password text)
returns boolean language sql stable security definer set search_path = public, extensions as $$
  select coalesce((
    select password_hash = extensions.crypt(_password, password_hash)
    from public.club_logins where id = _id and password_hash is not null
  ), false)
$$;
revoke execute on function public.check_login_password(uuid, text) from public, anon, authenticated;
grant execute on function public.check_login_password(uuid, text) to service_role;

create or replace function public.set_login_password(_id uuid, _password text)
returns void language sql volatile security definer set search_path = public, extensions as $$
  update public.club_logins
  set password_hash = extensions.crypt(_password, extensions.gen_salt('bf')), failed_attempts = 0, blocked_until = null
  where id = _id and kind <> 'student'
$$;
revoke execute on function public.set_login_password(uuid, text) from public, anon, authenticated;
grant execute on function public.set_login_password(uuid, text) to service_role;

-- False when a teacher/admin freed this explorer's name (their old device should sign out).
create or replace function public.my_login_active()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select signed_in or kind <> 'student' from public.club_logins where user_id = auth.uid()), true)
$$;
revoke execute on function public.my_login_active() from public, anon;
grant execute on function public.my_login_active() to authenticated;

-- Called on sign-out so the explorer's name can be picked again.
create or replace function public.release_my_login()
returns void language sql volatile security definer set search_path = public as $$
  update public.club_logins set signed_in = false where user_id = auth.uid()
$$;
revoke execute on function public.release_my_login() from public, anon;
grant execute on function public.release_my_login() to authenticated;