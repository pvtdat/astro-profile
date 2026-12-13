-- Run in the Supabase SQL Editor as the project owner after migration 009.
-- The synthetic records and rate-limit row are rolled back at the end.
begin;

do $$
declare
  v_site uuid;
  v_event uuid := gen_random_uuid();
  v_count integer;
begin
  if has_table_privilege('anon', 'public.analytics_pageviews', 'select')
     or has_table_privilege('authenticated', 'public.analytics_pageviews', 'select')
     or has_function_privilege('anon', 'public.analytics_record_pageview(uuid,uuid,text,text,text,text,text,text)', 'execute')
     or has_function_privilege('authenticated', 'public.analytics_record_pageview(uuid,uuid,text,text,text,text,text,text)', 'execute') then
    raise exception 'Analytics privileges are too broad';
  end if;
  if not has_function_privilege('service_role', 'public.analytics_record_pageview(uuid,uuid,text,text,text,text,text,text)', 'execute')
     or not has_table_privilege('service_role', 'public.analytics_pageviews', 'insert') then
    raise exception 'Service role lacks analytics permissions';
  end if;
  if exists (
    select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname in (
      'analytics_sites', 'analytics_visitors', 'analytics_sessions',
      'analytics_pageviews', 'analytics_rate_limits'
    ) and not c.relrowsecurity
  ) then
    raise exception 'An analytics table does not have RLS enabled';
  end if;

  insert into public.analytics_sites (name, domain)
  values ('analytics smoke test', gen_random_uuid()::text || '.invalid')
  returning id into v_site;

  if not public.analytics_record_pageview(v_site, v_event, 'visitor-hash', 'session-hash', '/test', null, null, 'desktop') then
    raise exception 'First pageview was rejected';
  end if;
  if not public.analytics_record_pageview(v_site, v_event, 'visitor-hash', 'session-hash', '/test', null, null, 'desktop') then
    raise exception 'Duplicate pageview was rejected';
  end if;
  select count(*) into v_count from public.analytics_pageviews where site_id = v_site;
  if v_count <> 1 then raise exception 'Duplicate event created % pageviews', v_count; end if;
  select pageviews into v_count from public.analytics_sessions where site_id = v_site;
  if v_count <> 1 then raise exception 'Duplicate event changed session count to %', v_count; end if;
  select count(*) into v_count from public.analytics_visitors where site_id = v_site;
  if v_count <> 1 then raise exception 'Expected one visitor, got %', v_count; end if;
end $$;

rollback;
