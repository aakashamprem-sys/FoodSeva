-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Safe for a fresh project. If you ran an older version, run the "reset" block below first.
  drop table if exists public.votes, public.posts cascade;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 80),
  description text default '' check (char_length(description) <= 500),
  servings int not null default 1 check (servings between 1 and 500),
  diet text not null check (diet in ('veg','nonveg')),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  address text default '' check (char_length(address) <= 160),
  photo_url text default '',
  contact_name text not null check (char_length(contact_name) between 1 and 60),
  contact text not null check (char_length(contact) between 7 and 20),
  cooked_at timestamptz not null default now(),
  expires_at timestamptz not null,
  status text not null default 'available' check (status in ('available','low','gone')),
  confirms int not null default 0,
  last_confirmed_at timestamptz,
  pickups int not null default 0,
  reports int not null default 0,
  gone_votes int not null default 0,
  poster_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (expires_at > created_at and expires_at <= created_at + interval '12 hours')
);

create index if not exists posts_expires_idx on public.posts (expires_at);
create index if not exists posts_poster_idx on public.posts (poster_id, created_at);

-- One vote per user per action per listing.
create table if not exists public.votes (
  post_id uuid references public.posts(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  action text check (action in ('confirm','pickup','report','gone')),
  created_at timestamptz default now(),
  primary key (post_id, user_id, action)
);

alter table public.posts enable row level security;
alter table public.votes enable row level security;

-- Browsing: public can see live listings but never the phone number.
-- Phone is only readable by signed-in users (column privileges below).
create policy "read live posts" on public.posts
  for select using (expires_at > now() and status <> 'gone' and reports < 3);

create policy "owner reads own" on public.posts
  for select to authenticated using (poster_id = auth.uid());

create policy "signed-in users create" on public.posts
  for insert to authenticated with check (poster_id = auth.uid());

create policy "owner updates own status" on public.posts
  for update to authenticated using (poster_id = auth.uid()) with check (poster_id = auth.uid());

revoke all on public.posts from anon, authenticated;
grant select (id, title, description, servings, diet, lat, lng, address, photo_url,
  contact_name, cooked_at, expires_at, status, confirms, last_confirmed_at,
  pickups, reports, poster_id, created_at) on public.posts to anon, authenticated;
grant select (contact) on public.posts to authenticated;
grant insert (title, description, servings, diet, lat, lng, address, photo_url,
  contact_name, contact, cooked_at, expires_at) on public.posts to authenticated;
grant update (status) on public.posts to authenticated;

-- Limit: 5 new listings per account per 24 hours.
create or replace function public.limit_posts() returns trigger language plpgsql as $$
begin
  if (select count(*) from public.posts
      where poster_id = new.poster_id and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'Daily listing limit reached';
  end if;
  return new;
end $$;

drop trigger if exists limit_posts_trg on public.posts;
create trigger limit_posts_trg before insert on public.posts
  for each row execute function public.limit_posts();

-- Voting: signed-in only, once per action. Two separate "gone" votes close a listing.
create or replace function public.vote(post_id uuid, action text)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in required'; end if;
  if action not in ('confirm','pickup','report','gone') then raise exception 'Bad action'; end if;
  if not exists (select 1 from posts where id = post_id) then raise exception 'Not found'; end if;

  insert into votes (post_id, user_id, action) values (post_id, uid, action)
    on conflict do nothing;
  if not found then return; end if; -- already voted

  if action = 'confirm' then
    update posts set confirms = confirms + 1, last_confirmed_at = now() where id = vote.post_id;
  elsif action = 'pickup' then
    update posts set pickups = pickups + 1 where id = vote.post_id;
  elsif action = 'report' then
    update posts set reports = reports + 1 where id = vote.post_id;
  elsif action = 'gone' then
    update posts set gone_votes = gone_votes + 1,
      status = case when gone_votes + 1 >= 2 or poster_id = uid then 'gone' else status end
    where id = vote.post_id;
  end if;
end $$;

revoke execute on function public.vote(uuid, text) from public, anon;
grant execute on function public.vote(uuid, text) to authenticated;

-- Photos: public bucket, 1 MB, images only. Only signed-in users can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "photos readable" on storage.objects
  for select using (bucket_id = 'photos');
create policy "signed-in upload own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------
-- Moderation: admins can review reported listings.
-- To make someone an admin, they sign in once, then run in the SQL Editor:
--   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
-- ---------------------------------------------------------------------------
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

-- Admins can read every listing, including hidden and expired ones.
create policy "admin reads all" on public.posts
  for select to authenticated using (public.is_admin());

-- decision: 'remove' closes the listing; 'keep' clears its reports and restores it.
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
