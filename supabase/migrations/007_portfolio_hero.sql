-- One Hero configuration for the public portfolio (separate from auth profiles).
create table if not exists public.portfolio_hero (
  id text primary key default 'main' check (id = 'main'),
  avatar_url text,
  experience_value text not null check (char_length(trim(experience_value)) between 1 and 20),
  primary_fields_value text not null check (char_length(trim(primary_fields_value)) between 1 and 20),
  keywords text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger portfolio_hero_set_updated_at
before update on public.portfolio_hero
for each row execute function public.set_updated_at();

alter table public.portfolio_hero enable row level security;

create policy "Anyone can read portfolio hero"
  on public.portfolio_hero for select to anon, authenticated using (true);
create policy "Admins can create portfolio hero"
  on public.portfolio_hero for insert to authenticated
  with check (public.is_admin());
create policy "Admins can update portfolio hero"
  on public.portfolio_hero for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete portfolio hero"
  on public.portfolio_hero for delete to authenticated
  using (public.is_admin());

insert into public.portfolio_hero
  (id, avatar_url, experience_value, primary_fields_value, keywords)
values (
  'main', 'avatar-placeholder.jpg', '2+', '4',
  array['Web product systems', 'Backoffice workflows', 'Machine Learning', 'Computer Vision']
)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']::text[])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can view portfolio avatars"
  on storage.objects for select to anon, authenticated using (bucket_id = 'avatars');
create policy "Admins can upload portfolio avatars"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and public.is_admin());
create policy "Admins can update portfolio avatars"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and public.is_admin())
  with check (bucket_id = 'avatars' and public.is_admin());
create policy "Admins can delete portfolio avatars"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and public.is_admin());
