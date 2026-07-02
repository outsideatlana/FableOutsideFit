create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public;
revoke all on function public.handle_new_user() from public;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  age integer,
  gender text,
  height_cm numeric,
  weight_kg numeric,
  activity_level text,
  fitness_goal text,
  fitness_level text,
  preferred_units text default 'imperial',
  muscle_model_gender text default 'male',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null default 'custom',
  exercise_db_id text,
  name text not null,
  exercise_type text not null default 'reps',
  target_muscles jsonb not null default '[]'::jsonb,
  secondary_muscles jsonb not null default '[]'::jsonb,
  body_parts jsonb not null default '[]'::jsonb,
  equipments jsonb not null default '[]'::jsonb,
  image_url text,
  image_urls jsonb,
  video_url text,
  overview text,
  instructions jsonb not null default '[]'::jsonb,
  exercise_tips jsonb not null default '[]'::jsonb,
  variations jsonb not null default '[]'::jsonb,
  related_exercise_ids jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exercises_source_check check (source in ('custom', 'exercisedb', 'fitengine')),
  constraint exercises_type_check check (exercise_type in ('reps', 'distance', 'time', 'custom'))
);

create table public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  source text not null default 'custom',
  days_of_week jsonb not null default '[]'::jsonb,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint routines_source_check check (source in ('custom', 'fitengine'))
);

create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_index integer not null default 0,
  target_reps integer,
  target_sets integer,
  reps_per_set integer,
  target_distance numeric,
  target_duration integer,
  rest_seconds integer,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.daily_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  routine_id uuid references public.routines(id) on delete set null,
  status text not null default 'planned',
  total_calories_burned_estimate numeric,
  total_workout_seconds integer,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint daily_goals_status_check check (status in ('planned', 'in_progress', 'completed', 'missed')),
  constraint daily_goals_unique_day unique (user_id, date)
);

create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  daily_goal_id uuid references public.daily_goals(id) on delete set null,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  date date not null,
  completed_reps integer,
  completed_sets integer,
  completed_distance numeric,
  completed_duration_seconds integer,
  calories_burned_estimate numeric,
  status text not null default 'incomplete',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_logs_status_check check (status in ('incomplete', 'completed', 'skipped'))
);

create table public.set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_log_id uuid not null references public.workout_logs(id) on delete cascade,
  set_number integer not null,
  reps integer,
  weight numeric,
  duration_seconds integer,
  rest_seconds integer,
  completed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.food_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null default 'custom',
  external_id text,
  name text not null,
  brand text,
  serving_size text,
  servings numeric not null default 1,
  calories numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  fiber_g numeric,
  sugar_g numeric,
  sodium_mg numeric,
  raw_data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete set null,
  date date not null,
  meal_type text not null,
  food_name text not null,
  serving_size text,
  servings numeric not null default 1,
  calories numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  fiber_g numeric,
  sugar_g numeric,
  sodium_mg numeric,
  raw_data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meal_logs_meal_type_check check (meal_type in ('breakfast', 'lunch', 'dinner', 'snack'))
);

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null default 'custom',
  external_recipe_id text,
  name text not null,
  servings numeric not null default 1,
  calories_per_serving numeric not null default 0,
  protein_g numeric not null default 0,
  carbs_g numeric not null default 0,
  fat_g numeric not null default 0,
  ingredients jsonb not null default '[]'::jsonb,
  instructions jsonb not null default '[]'::jsonb,
  raw_data jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.health_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  weight_kg numeric,
  resting_heart_rate integer,
  sleep_hours numeric,
  water_ml integer,
  mood text,
  soreness_level integer,
  energy_level integer,
  steps integer,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint health_logs_unique_day unique (user_id, date)
);

create table public.fitness_profile_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  bmi numeric,
  bmi_category text,
  bmr numeric,
  tdee numeric,
  target_calories numeric,
  protein_target_g numeric,
  carbs_target_g numeric,
  fat_target_g numeric,
  water_target_ml numeric,
  body_fat_pct numeric,
  lean_body_mass numeric,
  ffmi numeric,
  raw_data jsonb,
  created_at timestamptz not null default now()
);

create table public.ai_workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  goal text,
  fitness_level text,
  days_per_week integer,
  equipment text,
  injuries text,
  preferences text,
  plan_data jsonb not null default '{}'::jsonb,
  saved_as_routine_id uuid references public.routines(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  reminder_type text not null,
  time time not null,
  enabled boolean not null default true,
  days_of_week jsonb not null default '[]'::jsonb,
  message text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reminders_type_check check (reminder_type in ('workout', 'meal', 'hydration', 'health_log'))
);

create table public.api_cache (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  cache_key text not null unique,
  service_name text not null,
  endpoint text not null,
  request_params jsonb not null default '{}'::jsonb,
  response_data jsonb not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index exercises_user_idx on public.exercises(user_id);
create unique index exercises_user_exercisedb_idx on public.exercises(user_id, exercise_db_id) where exercise_db_id is not null;
create index routines_user_idx on public.routines(user_id);
create index routine_exercises_user_idx on public.routine_exercises(user_id);
create index routine_exercises_routine_idx on public.routine_exercises(routine_id, order_index);
create index daily_goals_user_date_idx on public.daily_goals(user_id, date);
create index workout_logs_user_date_idx on public.workout_logs(user_id, date);
create index workout_logs_exercise_idx on public.workout_logs(exercise_id);
create index set_logs_user_idx on public.set_logs(user_id);
create index meal_logs_user_date_idx on public.meal_logs(user_id, date);
create index health_logs_user_date_idx on public.health_logs(user_id, date);
create index fitness_profile_results_user_date_idx on public.fitness_profile_results(user_id, date);
create index reminders_user_idx on public.reminders(user_id);
create index api_cache_expires_idx on public.api_cache(expires_at);

create trigger set_profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger set_exercises_updated_at before update on public.exercises for each row execute function public.set_updated_at();
create trigger set_routines_updated_at before update on public.routines for each row execute function public.set_updated_at();
create trigger set_routine_exercises_updated_at before update on public.routine_exercises for each row execute function public.set_updated_at();
create trigger set_daily_goals_updated_at before update on public.daily_goals for each row execute function public.set_updated_at();
create trigger set_workout_logs_updated_at before update on public.workout_logs for each row execute function public.set_updated_at();
create trigger set_food_items_updated_at before update on public.food_items for each row execute function public.set_updated_at();
create trigger set_meal_logs_updated_at before update on public.meal_logs for each row execute function public.set_updated_at();
create trigger set_recipes_updated_at before update on public.recipes for each row execute function public.set_updated_at();
create trigger set_health_logs_updated_at before update on public.health_logs for each row execute function public.set_updated_at();
create trigger set_ai_workout_plans_updated_at before update on public.ai_workout_plans for each row execute function public.set_updated_at();
create trigger set_reminders_updated_at before update on public.reminders for each row execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.exercises enable row level security;
alter table public.routines enable row level security;
alter table public.routine_exercises enable row level security;
alter table public.daily_goals enable row level security;
alter table public.workout_logs enable row level security;
alter table public.set_logs enable row level security;
alter table public.food_items enable row level security;
alter table public.meal_logs enable row level security;
alter table public.recipes enable row level security;
alter table public.health_logs enable row level security;
alter table public.fitness_profile_results enable row level security;
alter table public.ai_workout_plans enable row level security;
alter table public.reminders enable row level security;
alter table public.api_cache enable row level security;

create policy "profiles select own" on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles insert own" on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy "profiles update own" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "profiles delete own" on public.profiles for delete to authenticated using ((select auth.uid()) = id);

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'exercises', 'routines', 'routine_exercises', 'daily_goals', 'workout_logs',
    'set_logs', 'food_items', 'meal_logs', 'recipes', 'health_logs',
    'fitness_profile_results', 'ai_workout_plans', 'reminders'
  ]
  loop
    execute format('create policy %I on public.%I for select to authenticated using ((select auth.uid()) = user_id)', table_name || ' select own', table_name);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', table_name || ' insert own', table_name);
    execute format('create policy %I on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', table_name || ' update own', table_name);
    execute format('create policy %I on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', table_name || ' delete own', table_name);
  end loop;
end $$;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on public.api_cache from anon, authenticated;
