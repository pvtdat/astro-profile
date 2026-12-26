-- Project disclosure level and optional public case study for protected work.
alter table public.projects
  add column if not exists visibility text not null default 'public',
  add column if not exists case_study_url text;

alter table public.projects
  drop constraint if exists projects_visibility_check;

alter table public.projects
  add constraint projects_visibility_check
  check (visibility in ('opensrc', 'public', 'private'));
