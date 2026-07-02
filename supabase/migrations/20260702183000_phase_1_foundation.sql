alter table public.profiles
  add column if not exists fitness_goals jsonb not null default '[]'::jsonb,
  add column if not exists primary_fitness_goal text;

create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  unit_system text not null default 'imperial',
  height_cm numeric,
  weight_kg numeric,
  neck_cm numeric,
  waist_cm numeric,
  hips_cm numeric,
  chest_cm numeric,
  shoulders_cm numeric,
  left_bicep_cm numeric,
  right_bicep_cm numeric,
  left_forearm_cm numeric,
  right_forearm_cm numeric,
  abdomen_cm numeric,
  left_thigh_cm numeric,
  right_thigh_cm numeric,
  left_calf_cm numeric,
  right_calf_cm numeric,
  wrist_cm numeric,
  ankle_cm numeric,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint body_measurements_unit_check check (unit_system in ('metric', 'imperial'))
);

create table if not exists public.body_fat_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  body_measurement_id uuid references public.body_measurements(id) on delete cascade,
  date date not null,
  formula text not null,
  body_fat_pct numeric,
  input_data jsonb not null default '{}'::jsonb,
  result_data jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.public_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique,
  display_name text not null,
  bio text,
  avatar_url text,
  is_public boolean not null default false,
  show_goals boolean not null default true,
  show_streak boolean not null default true,
  show_total_workouts boolean not null default true,
  show_total_reps boolean not null default true,
  show_distance boolean not null default true,
  show_strength_results boolean not null default false,
  show_body_fat_result boolean not null default false,
  show_achievements boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint public_profiles_slug_check check (slug ~ '^[a-z0-9][a-z0-9-]{2,29}$')
);

create table if not exists public.strength_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  result_type text not null,
  exercise_name text,
  input_data jsonb not null default '{}'::jsonb,
  result_data jsonb not null default '{}'::jsonb,
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint strength_results_type_check check (result_type in ('one_rep_max', 'strength_score', 'heart_rate_zones', 'pace'))
);

create index if not exists body_measurements_user_date_idx on public.body_measurements(user_id, date desc);
create index if not exists body_fat_results_user_date_idx on public.body_fat_results(user_id, date desc);
create index if not exists public_profiles_slug_idx on public.public_profiles(slug);
create index if not exists strength_results_user_type_idx on public.strength_results(user_id, result_type, created_at desc);

drop trigger if exists set_body_measurements_updated_at on public.body_measurements;
create trigger set_body_measurements_updated_at before update on public.body_measurements for each row execute function public.set_updated_at();
drop trigger if exists set_body_fat_results_updated_at on public.body_fat_results;
create trigger set_body_fat_results_updated_at before update on public.body_fat_results for each row execute function public.set_updated_at();
drop trigger if exists set_public_profiles_updated_at on public.public_profiles;
create trigger set_public_profiles_updated_at before update on public.public_profiles for each row execute function public.set_updated_at();
drop trigger if exists set_strength_results_updated_at on public.strength_results;
create trigger set_strength_results_updated_at before update on public.strength_results for each row execute function public.set_updated_at();

alter table public.body_measurements enable row level security;
alter table public.body_fat_results enable row level security;
alter table public.public_profiles enable row level security;
alter table public.strength_results enable row level security;

drop policy if exists "body measurements select own" on public.body_measurements;
create policy "body measurements select own" on public.body_measurements for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "body measurements insert own" on public.body_measurements;
create policy "body measurements insert own" on public.body_measurements for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "body measurements update own" on public.body_measurements;
create policy "body measurements update own" on public.body_measurements for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "body measurements delete own" on public.body_measurements;
create policy "body measurements delete own" on public.body_measurements for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "body fat select own" on public.body_fat_results;
create policy "body fat select own" on public.body_fat_results for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "body fat insert own" on public.body_fat_results;
create policy "body fat insert own" on public.body_fat_results for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "body fat update own" on public.body_fat_results;
create policy "body fat update own" on public.body_fat_results for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "body fat delete own" on public.body_fat_results;
create policy "body fat delete own" on public.body_fat_results for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "body fat public read" on public.body_fat_results;
create policy "body fat public read" on public.body_fat_results for select to anon, authenticated using (is_public = true);

drop policy if exists "public profiles select own" on public.public_profiles;
create policy "public profiles select own" on public.public_profiles for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "public profiles insert own" on public.public_profiles;
create policy "public profiles insert own" on public.public_profiles for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "public profiles update own" on public.public_profiles;
create policy "public profiles update own" on public.public_profiles for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "public profiles delete own" on public.public_profiles;
create policy "public profiles delete own" on public.public_profiles for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "public profiles public read" on public.public_profiles;
create policy "public profiles public read" on public.public_profiles for select to anon, authenticated using (is_public = true);

drop policy if exists "strength results select own" on public.strength_results;
create policy "strength results select own" on public.strength_results for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "strength results insert own" on public.strength_results;
create policy "strength results insert own" on public.strength_results for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "strength results update own" on public.strength_results;
create policy "strength results update own" on public.strength_results for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "strength results delete own" on public.strength_results;
create policy "strength results delete own" on public.strength_results for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "strength results public read" on public.strength_results;
create policy "strength results public read" on public.strength_results for select to anon, authenticated using (is_public = true);

grant select, insert, update, delete on public.body_measurements to authenticated;
grant select, insert, update, delete on public.body_fat_results to authenticated;
grant select on public.body_fat_results to anon;
grant select, insert, update, delete on public.public_profiles to authenticated;
grant select on public.public_profiles to anon;
grant select, insert, update, delete on public.strength_results to authenticated;
grant select on public.strength_results to anon;
