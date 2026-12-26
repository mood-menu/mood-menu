-- غيّر الإيميل ده لإيميل المدير قبل التشغيل.
create table if not exists public.menu (
  id int primary key,
  data jsonb not null
);

alter table public.menu enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.menu to anon, authenticated;
grant insert, update, delete on table public.menu to authenticated;

create table if not exists public.site_stats (
  id smallint primary key check (id = 1),
  visits bigint not null default 0
);

insert into public.site_stats (id, visits)
values (1, 0)
on conflict (id) do nothing;

alter table public.site_stats enable row level security;
revoke all on table public.site_stats from anon, authenticated;

create or replace function public.increment_visits()
returns bigint
language sql
security definer
set search_path = ''
as $$
  update public.site_stats
  set visits = visits + 1
  where id = 1
  returning visits;
$$;

revoke all on function public.increment_visits() from public;
grant execute on function public.increment_visits() to anon, authenticated;

drop policy if exists "read" on public.menu;
create policy "read" on public.menu
  for select
  to anon, authenticated
  using (true);

drop policy if exists "admin" on public.menu;
create policy "admin" on public.menu
  for all
  to authenticated
  using (auth.jwt()->>'email' = 'moodcafe@gmail.com')
  with check (auth.jwt()->>'email' = 'moodcafe@gmail.com');

insert into storage.buckets (id, name, public)
values ('images', 'images', true)
on conflict (id) do update set public = true;

grant usage on schema storage to authenticated;
grant insert on table storage.objects to authenticated;

drop policy if exists "upload" on storage.objects;
create policy "upload" on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'images'
    and auth.jwt()->>'email' = 'moodcafe@gmail.com'
  );
