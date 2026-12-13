-- ============================================================
-- ನಮ್ಮcity (CivicT) — Supabase Schema, Storage & RLS Setup
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1. User & NGO Profiles (linked to Supabase Auth)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null,
  role text not null check (role in ('citizen', 'ngo')),
  badge_label text not null default 'Citizen Advocate',
  verified_label text not null default 'Verified Resident',
  ward text not null default 'Ward 80 · Indiranagar',
  organization text not null default '',
  bio text not null default '',
  avatar_initials text not null default 'NC',
  avatar_url text,
  accent_bg text not null default 'bg-emerald-800 text-white',
  highlights jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles enable row level security;

drop policy if exists "Profiles are viewable by everyone" on public.profiles;
create policy "Profiles are viewable by everyone"
  on public.profiles for select
  using (true);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Automatically create profile row on auth.users signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_role text;
  user_name text;
  initials text;
begin
  user_role := coalesce(new.raw_user_meta_data ->> 'role', 'citizen');
  user_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1));
  initials := upper(left(user_name, 2));

  insert into public.profiles (
    id, email, name, role, badge_label, verified_label, ward, organization, bio, avatar_initials, accent_bg, highlights
  )
  values (
    new.id,
    new.email,
    user_name,
    case when user_role = 'ngo' then 'ngo' else 'citizen' end,
    case when user_role = 'ngo' then 'NGO Ecological Partner' else 'Citizen Advocate' end,
    case when user_role = 'ngo' then 'Partner NGO' else 'Verified Resident' end,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'ward'), ''), 'Bengaluru'),
    coalesce(new.raw_user_meta_data ->> 'organization', ''),
    coalesce(new.raw_user_meta_data ->> 'bio', ''),
    initials,
    case when user_role = 'ngo' then 'bg-teal-900 text-emerald-100' else 'bg-emerald-800 text-white' end,
    case when user_role = 'ngo' then '["Partner NGO Member", "Ecological & Impact Reviewer"]'::jsonb else '["Bengaluru Community Contributor"]'::jsonb end
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Civic Proposals
create table if not exists public.proposals (
  id text primary key,
  title text not null,
  problem_description text not null,
  suggested_improvements text not null,
  expected_benefit text not null default '',
  category text not null default 'Community Plazas',
  place_id text,
  location_name text not null,
  ward text not null,
  address jsonb,
  before_image text not null,
  before_images jsonb not null default '[]'::jsonb,
  after_image text,
  after_images jsonb not null default '[]'::jsonb,
  ai_concept_note text,
  author_id text not null,
  author_name text not null,
  author_role text not null,
  author_badge text not null,
  created_at timestamptz not null default now(),
  likes integer not null default 1,
  starred_count integer not null default 1,
  liked_by_users jsonb not null default '[]'::jsonb,
  starred_by_users jsonb not null default '[]'::jsonb,
  bookmarked_by_users jsonb not null default '[]'::jsonb,
  stage text not null default 'Submitted',
  ngo_supported boolean not null default false,
  assigned_ngo_id text,
  assigned_ngo_name text,
  assigned_ngo_lead text,
  ngo_work_status text not null default 'Open',
  ngo_progress_note text,
  ngo_target_date text,
  ngo_assessments jsonb not null default '[]'::jsonb,
  timeline jsonb not null default '[]'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  estimated_budget_demo text not null default 'Pending Assessment',
  tags jsonb not null default '[]'::jsonb
);

alter table public.proposals enable row level security;

drop policy if exists "Proposals are readable by everyone" on public.proposals;
create policy "Proposals are readable by everyone"
  on public.proposals for select
  using (true);

drop policy if exists "Authenticated users can create proposals" on public.proposals;
create policy "Authenticated users can create proposals"
  on public.proposals for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update proposals" on public.proposals;
create policy "Authenticated users can update proposals"
  on public.proposals for update
  to authenticated
  using (true);

drop policy if exists "Authors can delete own proposals" on public.proposals;
create policy "Authors can delete own proposals"
  on public.proposals for delete
  to authenticated
  using (author_id = auth.uid()::text);

-- 3. CivicFeed Posts
create table if not exists public.feed_posts (
  id text primary key,
  proposal_id text,
  author_id text not null,
  author_name text not null,
  author_role text not null,
  author_badge text not null,
  author_ward text not null,
  author_bio text not null default '',
  category text not null default 'Community Plazas',
  location_name text not null,
  ward text not null,
  address jsonb,
  title text not null,
  content text not null,
  image text,
  created_at timestamptz not null default now(),
  likes integer not null default 1,
  stars integer not null default 0,
  liked_by_users jsonb not null default '[]'::jsonb,
  starred_by_users jsonb not null default '[]'::jsonb,
  bookmarked_by_users jsonb not null default '[]'::jsonb,
  reported_by_users jsonb not null default '[]'::jsonb,
  report_reason text,
  comments jsonb not null default '[]'::jsonb,
  tags jsonb not null default '[]'::jsonb
);

alter table public.feed_posts enable row level security;

drop policy if exists "Feed posts are readable by everyone" on public.feed_posts;
create policy "Feed posts are readable by everyone"
  on public.feed_posts for select
  using (true);

drop policy if exists "Authenticated users can insert feed posts" on public.feed_posts;
create policy "Authenticated users can insert feed posts"
  on public.feed_posts for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update feed posts" on public.feed_posts;
create policy "Authenticated users can update feed posts"
  on public.feed_posts for update
  to authenticated
  using (true);

drop policy if exists "Authors can delete own feed posts" on public.feed_posts;
create policy "Authors can delete own feed posts"
  on public.feed_posts for delete
  to authenticated
  using (author_id = auth.uid()::text);

-- 4. Social Posts (Instagram Photo/Video + X Message Posts)
create table if not exists public.social_posts (
  id text primary key,
  author_id text not null,
  author_name text not null,
  author_role text not null,
  author_badge text not null,
  author_ward text not null,
  author_initials text not null,
  author_accent_bg text not null,
  media_type text not null check (media_type in ('message', 'photo', 'video')),
  caption text not null,
  media_url text,
  location text,
  tags jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  likes integer not null default 0,
  reposts integer not null default 0,
  liked_by_users jsonb not null default '[]'::jsonb,
  reposted_by_users jsonb not null default '[]'::jsonb,
  bookmarked_by_users jsonb not null default '[]'::jsonb,
  comments jsonb not null default '[]'::jsonb
);

alter table public.social_posts enable row level security;

drop policy if exists "Social posts are readable by everyone" on public.social_posts;
create policy "Social posts are readable by everyone"
  on public.social_posts for select
  using (true);

drop policy if exists "Authenticated users can insert social posts" on public.social_posts;
create policy "Authenticated users can insert social posts"
  on public.social_posts for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated users can update social posts" on public.social_posts;
create policy "Authenticated users can update social posts"
  on public.social_posts for update
  to authenticated
  using (true);

drop policy if exists "Authors can delete own social posts" on public.social_posts;
create policy "Authors can delete own social posts"
  on public.social_posts for delete
  to authenticated
  using (author_id = auth.uid()::text);

-- 5. Per-User & Per-NGO Notifications
create table if not exists public.notifications (
  id text primary key,
  title text not null,
  message text not null,
  type text not null check (type in ('like', 'star', 'ngo')),
  timestamp timestamptz not null default now(),
  read boolean not null default false,
  link_to text not null,
  recipient_user_id text,
  recipient_role text
);

alter table public.notifications enable row level security;

drop policy if exists "Users see their own notifications" on public.notifications;
create policy "Users see their own notifications"
  on public.notifications for select
  to authenticated
  using (
    recipient_user_id = auth.uid()::text
    or (
      recipient_user_id is null
      and recipient_role = (
        select role from public.profiles where id = auth.uid()
      )
    )
  );

drop policy if exists "Authenticated users can create notifications" on public.notifications;
create policy "Authenticated users can create notifications"
  on public.notifications for insert
  to authenticated
  with check (true);

drop policy if exists "Users can mark their notifications read" on public.notifications;
create policy "Users can mark their notifications read"
  on public.notifications for update
  to authenticated
  using (
    recipient_user_id = auth.uid()::text
    or (
      recipient_user_id is null
      and recipient_role = (
        select role from public.profiles where id = auth.uid()
      )
    )
  );

-- 6. Private 1-to-1 Direct Message Threads
create table if not exists public.message_threads (
  id text primary key,
  title text not null,
  proposal_id text,
  ward text not null default '',
  citizen_name text not null default '',
  ngo_name text not null default '',
  participant_ids jsonb not null default '[]'::jsonb,
  participants jsonb not null default '[]'::jsonb,
  unread_by_user jsonb not null default '{}'::jsonb,
  unread_by_role jsonb not null default '{"citizen": 0, "ngo": 0}'::jsonb,
  messages jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.message_threads enable row level security;

drop policy if exists "Participants can view own threads" on public.message_threads;
create policy "Participants can view own threads"
  on public.message_threads for select
  to authenticated
  using (participant_ids ? auth.uid()::text);

drop policy if exists "Authenticated users can create threads" on public.message_threads;
create policy "Authenticated users can create threads"
  on public.message_threads for insert
  to authenticated
  with check (participant_ids ? auth.uid()::text);

drop policy if exists "Participants can update own threads" on public.message_threads;
create policy "Participants can update own threads"
  on public.message_threads for update
  to authenticated
  using (participant_ids ? auth.uid()::text);

-- 7. Supabase Storage Bucket for Photos & Videos
insert into storage.buckets (id, name, public)
values ('civic-media', 'civic-media', true)
on conflict (id) do nothing;

drop policy if exists "Public can view civic media" on storage.objects;
create policy "Public can view civic media"
  on storage.objects for select
  using (bucket_id = 'civic-media');

drop policy if exists "Authenticated users can upload civic media" on storage.objects;
create policy "Authenticated users can upload civic media"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'civic-media');

-- 8. Ensure Postgres table privileges for Supabase anon & authenticated roles (RLS still enforces row access)
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.proposals, public.feed_posts, public.social_posts to anon;
grant select, insert, update, delete on public.profiles, public.proposals, public.feed_posts, public.social_posts, public.notifications, public.message_threads to authenticated;
