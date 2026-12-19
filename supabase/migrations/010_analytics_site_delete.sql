-- Allow the CMS service role to delete an empty analytics site. Existing foreign
-- keys prevent deleting a site with visitors, sessions, pageviews, or rate limits.
grant delete on public.analytics_sites to service_role;
