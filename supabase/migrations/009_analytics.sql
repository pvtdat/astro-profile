-- Additive analytics schema. Back up the database before applying. To roll back,
-- remove the API first, then restore a backup; dropping these tables loses data.
create table if not exists public.analytics_sites (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  domain text not null unique,
  site_key text not null unique default encode(gen_random_bytes(24), 'hex'),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.analytics_visitors (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.analytics_sites(id),
  visitor_key_hash text not null,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (site_id, visitor_key_hash)
);
create table if not exists public.analytics_sessions (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.analytics_sites(id),
  visitor_id uuid not null references public.analytics_visitors(id),
  session_key_hash text not null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  landing_path text not null,
  pageviews integer not null default 0,
  unique (site_id, session_key_hash)
);
create table if not exists public.analytics_pageviews (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references public.analytics_sites(id),
  visitor_id uuid references public.analytics_visitors(id),
  session_id uuid references public.analytics_sessions(id),
  event_id uuid not null,
  path text not null,
  page_title text,
  referrer_host text,
  device_type text,
  created_at timestamptz not null default now(),
  unique (site_id, event_id)
);
create index if not exists analytics_pageviews_site_created_idx on public.analytics_pageviews(site_id, created_at);
create index if not exists analytics_pageviews_site_path_created_idx on public.analytics_pageviews(site_id, path, created_at);
create index if not exists analytics_pageviews_site_session_idx on public.analytics_pageviews(site_id, session_id);
create table if not exists public.analytics_rate_limits (
  site_id uuid primary key references public.analytics_sites(id),
  window_start timestamptz not null,
  requests integer not null
);
alter table public.analytics_sites enable row level security;
alter table public.analytics_visitors enable row level security;
alter table public.analytics_sessions enable row level security;
alter table public.analytics_pageviews enable row level security;
alter table public.analytics_rate_limits enable row level security;
revoke all on public.analytics_sites, public.analytics_visitors, public.analytics_sessions, public.analytics_pageviews, public.analytics_rate_limits from anon, authenticated;
grant select, insert, update on public.analytics_sites, public.analytics_visitors, public.analytics_sessions, public.analytics_pageviews, public.analytics_rate_limits to service_role;

-- One transaction serializes duplicate events and ensures counters are updated only once.
create or replace function public.analytics_record_pageview(
  p_site_id uuid, p_event_id uuid, p_visitor_hash text, p_session_hash text,
  p_path text, p_title text, p_referrer text, p_device text
) returns boolean language plpgsql security invoker set search_path = public as $$
declare v_visitor uuid; v_session uuid; v_count integer;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_site_id::text || p_event_id::text, 0));
  if exists (select 1 from analytics_pageviews where site_id = p_site_id and event_id = p_event_id) then return true; end if;
  insert into analytics_rate_limits as r (site_id, window_start, requests)
    values (p_site_id, date_trunc('minute', now()), 1)
    on conflict (site_id) do update set
      requests = case when r.window_start < date_trunc('minute', now()) then 1 else r.requests + 1 end,
      window_start = date_trunc('minute', now())
    returning requests into v_count;
  if v_count > 600 then return false; end if;
  insert into analytics_visitors as v (site_id, visitor_key_hash)
    values (p_site_id, p_visitor_hash)
    on conflict (site_id, visitor_key_hash) do update set last_seen_at = now()
    returning id into v_visitor;
  insert into analytics_sessions as s (site_id, visitor_id, session_key_hash, landing_path, pageviews)
    values (p_site_id, v_visitor, p_session_hash, p_path, 1)
    on conflict (site_id, session_key_hash) do update set last_seen_at = now(), pageviews = s.pageviews + 1
    returning id into v_session;
  insert into analytics_pageviews (site_id, visitor_id, session_id, event_id, path, page_title, referrer_host, device_type)
    values (p_site_id, v_visitor, v_session, p_event_id, p_path, p_title, p_referrer, p_device);
  return true;
end $$;
revoke all on function public.analytics_record_pageview(uuid, uuid, text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.analytics_record_pageview(uuid, uuid, text, text, text, text, text, text) to service_role;
