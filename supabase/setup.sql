-- Run once in Supabase: SQL Editor > New query > paste > Run.
create table public.profiles (id uuid primary key references auth.users on delete cascade, role text not null default 'coach' check (role in ('admin','coach')));
create table public.wording (original text primary key, replacement text not null);
create table public.videos (name text primary key, url text not null check (url like 'https://%'));

alter table public.profiles enable row level security;
alter table public.wording enable row level security;
alter table public.videos enable row level security;

create function public.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') $$;

create policy "read own role" on public.profiles for select to authenticated using (id = auth.uid());
create policy "coaches read wording" on public.wording for select to authenticated using (true);
create policy "admin changes wording" on public.wording for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "coaches read videos" on public.videos for select to authenticated using (true);
create policy "admin changes videos" on public.videos for all to authenticated using (public.is_admin()) with check (public.is_admin());

grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.wording, public.videos to authenticated;
