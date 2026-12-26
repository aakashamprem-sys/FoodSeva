-- Fixes: "permission denied for schema public" (42501).
-- Run in Supabase SQL Editor. Safe to run more than once.

-- Let the API roles use the public schema.
grant usage on schema public to anon, authenticated;

-- Re-apply table privileges (the main schema revokes everything, then grants columns).
revoke all on public.posts from anon, authenticated;

grant select (id, title, description, servings, diet, lat, lng, address, photo_url,
  contact_name, cooked_at, expires_at, status, confirms, last_confirmed_at,
  pickups, reports, poster_id, created_at) on public.posts to anon, authenticated;
grant select (contact) on public.posts to authenticated;
grant insert (title, description, servings, diet, lat, lng, address, photo_url,
  contact_name, contact, cooked_at, expires_at) on public.posts to authenticated;
grant update (status) on public.posts to authenticated;

-- Functions the app calls.
grant execute on function public.vote(uuid, text) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_review(uuid, text) to authenticated;
