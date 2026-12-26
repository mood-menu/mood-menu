-- غيّر الإيميل ده لإيميل المدير قبل التشغيل.
create table if not exists public.menu (
  id int primary key,
  data jsonb not null
);

alter table public.menu enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.menu to anon, authenticated;
grant insert, update, delete on table public.menu to authenticated;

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
