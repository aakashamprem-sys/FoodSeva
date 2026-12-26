-- Run in Supabase SQL Editor. Safe to run more than once.
-- Requires the main schema (posts and votes tables) to be in place already.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "admin reads all" on public.posts;
create policy "admin reads all" on public.posts
  for select to authenticated using (public.is_admin());

create or replace function public.admin_review(post_id uuid, decision text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'Not allowed'; end if;
  if decision = 'remove' then
    update posts set status = 'gone', reports = greatest(reports, 3) where id = post_id;
  elsif decision = 'keep' then
    update posts set reports = 0, status = 'available' where id = post_id;
    delete from votes where votes.post_id = admin_review.post_id and action = 'report';
  else
    raise exception 'Bad decision';
  end if;
end $$;
revoke execute on function public.admin_review(uuid, text) from public, anon;
grant execute on function public.admin_review(uuid, text) to authenticated;

-- Make yourself admin. You must have signed in to the app once so your user exists.
insert into public.admins (user_id)
select id from auth.users where email = 'aakashamprem@gmail.com'
on conflict do nothing;
