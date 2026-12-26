# Admin CMS

Next.js admin application for the Astro portfolio. It runs independently at `http://localhost:3000`.

## Setup

1. Create `apps/admin/.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
2. Keep Astro variables in the repository root `.env` using the `PUBLIC_*` names.
3. Apply `supabase/migrations/001_initial_schema.sql` in the Supabase SQL editor.
4. Optionally apply `supabase/seed.sql` to import the current portfolio certifications.
5. Create an account in Supabase Auth, then promote it in SQL:

```sql
insert into public.profiles (id, email, role)
select id, email, 'admin'
from auth.users
where email = 'your-admin-email@example.com'
on conflict (id) do update set role = 'admin';
```

To upload the local certificate images after seeding, set `SUPABASE_SERVICE_ROLE_KEY`
only in your local terminal and run `npm run migrate:certificates`. Never put this
key in `.env.local`, browser code, or any `NEXT_PUBLIC_*` variable.

Start the Admin app from the repository root:

```bash
npm run dev:admin
```

The Astro portfolio remains available through the existing `npm run dev` command. Do not expose a service role key in this app's browser environment.

## Skills / Technologies

Apply `supabase/migrations/008_skill_groups.sql` after the existing migrations,
before deploying the frontend. It creates `skill_groups` and seeds all six
existing technology groups, preserving their order and highlighted technologies.

Open **Skills / Technologies** (`/skills`) to create, view, edit, or delete groups.
Enter technologies and highlighted technologies one per line. Remove a line to
delete a technology; highlighted entries must also be present in the technology
list. Display order controls group order; uncheck Published to hide a group.
Public reads expose only published groups; admin/editor accounts can manage all
groups through RLS. The frontend reads Supabase without a hardcoded fallback,
so deleting/unpublishing every group hides this section. The existing REST and
homepage CDN caches apply to changes.

## Portfolio Hero configuration

Apply migrations `001` through `007` in order. Migration
`supabase/migrations/007_portfolio_hero.sql` creates the singleton
`portfolio_hero` record, seeds the current avatar, statistics, and keywords, and
creates the public `avatars` storage bucket (JPG/PNG/WEBP, maximum 5 MB).
Apply `supabase/migrations/011_hero_profile_and_focus.sql` after the earlier
migrations to add the name, job title, and current focus title/description.
Existing Hero records receive the text previously shown on the public site.

Open **Portfolio Hero** (`/hero`) in the Admin CMS to create, read, update, or
delete this content. Name, job title, and the current focus card are editable here.
Avatar accepts an upload, an HTTP(S) URL, or a path relative
to the Astro `public` folder. Keywords are entered one per line in display order.
The two statistic values are independent display strings, so values such as
`2+` are supported. Removing a keyword or clearing the avatar removes that
content after saving; deleting the record removes all managed Hero content.
Uploaded files remain in Storage when content is replaced or deleted.

RLS allows public reads and limits writes/uploads to authenticated admin/editor
accounts through the existing `is_admin()` function. The public Astro Hero reads
the CMS fields from Supabase. If configuration or the record is missing, the
name, job title, and current focus fall back to the original text; the avatar,
statistics, and keywords remain empty. Failed reads can reuse the last
successful response for up to five minutes after cache expiry for transient
network/upstream errors.
Apply the migration before deploying the frontend change. Changes follow the
existing REST cache (60 seconds) and homepage CDN cache (60 seconds with up to
300 seconds of stale-while-revalidate); they do not require a rebuild.
