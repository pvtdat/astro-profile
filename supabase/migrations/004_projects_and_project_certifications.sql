-- 1. Ensure helper functions exist
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'editor')
  );
$$;

-- 2. Projects table
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  description text[] not null default '{}',
  technologies text[] not null default '{}',
  repository_url text,
  demo_url text,
  featured boolean not null default false,
  display_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists projects_set_updated_at on public.projects;
create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

create index if not exists projects_display_order_idx
  on public.projects (display_order);

create index if not exists projects_published_idx
  on public.projects (published);

-- 3. Project - Certification relationship table (Many-to-Many)
create table if not exists public.project_certifications (
  project_id uuid not null references public.projects(id) on delete cascade,
  certification_id uuid not null references public.certifications(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, certification_id)
);

create index if not exists project_certifications_project_id_idx
  on public.project_certifications (project_id);

create index if not exists project_certifications_certification_id_idx
  on public.project_certifications (certification_id);

-- 4. Enable RLS
alter table public.projects enable row level security;
alter table public.project_certifications enable row level security;

-- 5. RLS Policies for projects
drop policy if exists "Anyone can read published projects" on public.projects;
create policy "Anyone can read published projects"
  on public.projects for select to anon, authenticated
  using (published = true or public.is_admin());

drop policy if exists "Admins can create projects" on public.projects;
create policy "Admins can create projects"
  on public.projects for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update projects" on public.projects;
create policy "Admins can update projects"
  on public.projects for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete projects" on public.projects;
create policy "Admins can delete projects"
  on public.projects for delete to authenticated
  using (public.is_admin());

-- 6. RLS Policies for project_certifications
drop policy if exists "Anyone can read project certifications for published projects" on public.project_certifications;
create policy "Anyone can read project certifications for published projects"
  on public.project_certifications for select to anon, authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.projects p
      where p.id = project_id
        and p.published = true
    )
  );

drop policy if exists "Admins can create project certifications" on public.project_certifications;
create policy "Admins can create project certifications"
  on public.project_certifications for insert to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update project certifications" on public.project_certifications;
create policy "Admins can update project certifications"
  on public.project_certifications for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can delete project certifications" on public.project_certifications;
create policy "Admins can delete project certifications"
  on public.project_certifications for delete to authenticated
  using (public.is_admin());

-- 7. Seed initial projects
insert into public.projects (
  name,
  role,
  description,
  technologies,
  display_order,
  published
)
select source.name,
       source.role,
       source.description,
       source.technologies,
       source.display_order,
       true
from (
  values
    (
      'E-commerce Platform',
      'Frontend Engineer',
      array['Frontend cho nền tảng thương mại điện tử gồm Storefront và Backoffice, phục vụ quản lý sản phẩm, đơn hàng và trải nghiệm mua sắm của khách hàng.'],
      array['TypeScript', 'Next.js', 'React Hook Form', 'GraphQL', 'PostgreSQL', 'Redis', 'Shadcn UI', 'Tailwind CSS', 'Ant Design', 'Docker', 'GitLab', 'Jenkins', 'K6'],
      1
    ),
    (
      'E-commerce Zalo Mini App',
      'Frontend Engineer',
      array[
        'Phát triển ứng dụng thương mại điện tử (Mini App) trên nền tảng Zalo, tối ưu hóa trải nghiệm mua sắm nhanh chóng trên thiết bị di động.',
        'Tích hợp hệ sinh thái Zalo Mini App (ZMP SDK, ZMP UI) để xử lý xác thực người dùng, thanh toán, sổ địa chỉ và thông báo.',
        'Xây dựng các tính năng mua sắm: danh mục sản phẩm, tìm kiếm, giỏ hàng, combo khuyến mãi, áp dụng voucher, tích điểm thành viên (loyalty) và quản lý đơn hàng.'
      ],
      array['TypeScript', 'Zalo Mini App (ZMP SDK)', 'ZMP UI', 'Zustand', 'Tailwind CSS', 'Vite', 'Embla Carousel', 'RESTful API'],
      2
    )
) as source(name, role, description, technologies, display_order)
where not exists (
  select 1
  from public.projects existing
  where existing.name = source.name
);
