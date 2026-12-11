-- Technology groups managed by the Admin CMS. Requires migrations 001-007.
begin;

create table public.skill_groups (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) between 1 and 120),
  items text[] not null check (cardinality(items) > 0),
  core_skills text[] not null default '{}',
  display_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint skill_groups_core_skills_subset check (core_skills <@ items)
);

create trigger skill_groups_set_updated_at
before update on public.skill_groups
for each row execute function public.set_updated_at();

create index skill_groups_public_order_idx
  on public.skill_groups (published, display_order, created_at, id);

alter table public.skill_groups enable row level security;
grant select on public.skill_groups to anon;
grant select, insert, update, delete on public.skill_groups to authenticated;

create policy "Anyone can read published skill groups"
  on public.skill_groups for select to anon, authenticated
  using (published = true or public.is_admin());
create policy "Admins can create skill groups"
  on public.skill_groups for insert to authenticated
  with check (public.is_admin());
create policy "Admins can update skill groups"
  on public.skill_groups for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete skill groups"
  on public.skill_groups for delete to authenticated
  using (public.is_admin());

-- Preserve the six existing groups and highlighted technologies.
insert into public.skill_groups (id, title, items, core_skills, display_order, published)
values
  ('00000000-0000-4000-8000-000000000001', 'Frontend', array['TypeScript', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS', 'React', 'React Hook Form', 'Zod', 'Axios', 'Apollo Client', 'Next.js', 'Redux Toolkit', 'Zustand', 'Shadcn UI', 'Material UI', 'Ant Design']::text[], array['React', 'Next.js', 'TypeScript', 'JavaScript', 'Tailwind CSS', 'React Hook Form']::text[], 0, true),
  ('00000000-0000-4000-8000-000000000002', 'Backend', array['Node.js', 'REST API', 'GraphQL', 'PostgreSQL', 'MySQL', 'MongoDB']::text[], array['Node.js']::text[], 1, true),
  ('00000000-0000-4000-8000-000000000003', 'AI & Machine Learning', array['Python', 'PyTorch', 'OpenCV', 'YOLO11', 'NumPy', 'Pandas', 'PySpark', 'scikit-learn', 'Ultralytics', 'TensorFlow', 'LabelImg']::text[], array['Python', 'YOLO11', 'PySpark']::text[], 2, true),
  ('00000000-0000-4000-8000-000000000004', 'Computer Vision', array['Object Detection', 'Image Classification', 'Data Annotation', 'Model Training', 'Model Evaluation']::text[], array[]::text[], 3, true),
  ('00000000-0000-4000-8000-000000000005', 'DevOps / Tools', array['Git', 'GitHub', 'GitLab', 'Docker', 'Linux', 'VS Code', 'Postman', 'Jira', 'Jenkins']::text[], array[]::text[], 4, true),
  ('00000000-0000-4000-8000-000000000006', 'Testing', array['K6']::text[], array[]::text[], 5, true)
on conflict (id) do nothing;

commit;
