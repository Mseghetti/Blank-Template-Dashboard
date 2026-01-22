/*
  # Training / Scenarios Module

  Adds scenarios, assignments, training videos, and user progress tracking.
*/

create type public.training_category as enum (
  'sales',
  'service',
  'safety',
  'communication',
  'compliance'
);

create table if not exists public.scenarios (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  title text not null,
  description text,
  category public.training_category not null,
  difficulty int not null check (difficulty between 1 and 5),
  est_minutes int check (est_minutes > 0),
  content jsonb not null,
  created_by uuid not null references public.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists scenarios_org_idx on public.scenarios (organization_id);
create index if not exists scenarios_category_idx on public.scenarios (category);

create table if not exists public.training_videos (
  id uuid primary key default gen_random_uuid(),
  scenario_id uuid not null references public.scenarios(id) on delete cascade,
  title text not null,
  video_url text not null,
  duration_seconds int check (duration_seconds > 0),
  description text,
  created_at timestamptz not null default now()
);

create index if not exists training_videos_scenario_idx on public.training_videos (scenario_id);

create table if not exists public.scenario_assignments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  scenario_id uuid not null references public.scenarios(id) on delete cascade,
  location_id uuid references public.locations(id) on delete cascade,
  due_date date,
  is_required boolean not null default true,
  created_by uuid not null references public.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists scenario_assignments_org_idx on public.scenario_assignments (organization_id);
create index if not exists scenario_assignments_location_idx on public.scenario_assignments (location_id);

create table if not exists public.user_training (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  scenario_id uuid not null references public.scenarios(id) on delete cascade,
  assignment_id uuid references public.scenario_assignments(id) on delete set null,
  user_id uuid not null references public.users(id) on delete cascade,
  score int check (score between 0 and 10),
  completion_time_seconds int,
  response_data jsonb,
  feedback jsonb,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists user_training_user_idx on public.user_training (user_id);
create index if not exists user_training_scenario_idx on public.user_training (scenario_id);

alter table public.scenarios enable row level security;
alter table public.training_videos enable row level security;
alter table public.scenario_assignments enable row level security;
alter table public.user_training enable row level security;

-- Utility helper to check if auth user belongs to same org with given roles
create or replace function public.user_in_org_with_role(org_id uuid, allowed_roles text[])
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.organization_id = org_id
      and (allowed_roles is null or u.role = any(allowed_roles))
  );
$$;

-- Scenarios policies
drop policy if exists "scenarios org access" on public.scenarios;
create policy "scenarios org access"
  on public.scenarios
  for select using (
    public.user_in_org_with_role(organization_id, null)
  );

drop policy if exists "scenarios admin manage" on public.scenarios;
create policy "scenarios admin manage"
  on public.scenarios
  for all using (
    public.user_in_org_with_role(organization_id, array['admin','trainer'])
  ) with check (
    public.user_in_org_with_role(organization_id, array['admin','trainer'])
  );

-- Training videos inherit scenario permissions
drop policy if exists "training videos org access" on public.training_videos;
create policy "training videos org access"
  on public.training_videos
  for select using (
    exists (
      select 1 from public.scenarios s
      where s.id = training_videos.scenario_id
        and public.user_in_org_with_role(s.organization_id, null)
    )
  );

drop policy if exists "training videos admin manage" on public.training_videos;
create policy "training videos admin manage"
  on public.training_videos
  for all using (
    exists (
      select 1 from public.scenarios s
      where s.id = training_videos.scenario_id
        and public.user_in_org_with_role(s.organization_id, array['admin','trainer'])
    )
  ) with check (
    exists (
      select 1 from public.scenarios s
      where s.id = training_videos.scenario_id
        and public.user_in_org_with_role(s.organization_id, array['admin','trainer'])
    )
  );

-- Scenario assignments
drop policy if exists "scenario assignments read" on public.scenario_assignments;
create policy "scenario assignments read"
  on public.scenario_assignments
  for select using (
    public.user_in_org_with_role(organization_id, null)
  );

drop policy if exists "scenario assignments manage" on public.scenario_assignments;
create policy "scenario assignments manage"
  on public.scenario_assignments
  for all using (
    public.user_in_org_with_role(organization_id, array['admin','trainer'])
  ) with check (
    public.user_in_org_with_role(organization_id, array['admin','trainer'])
  );

-- User training progress
drop policy if exists "user training read own org" on public.user_training;
create policy "user training read own org"
  on public.user_training
  for select using (
    public.user_in_org_with_role(organization_id, null)
  );

drop policy if exists "user training insert self" on public.user_training;
create policy "user training insert self"
  on public.user_training
  for insert with check (
    user_id = auth.uid()
    and public.user_in_org_with_role(organization_id, null)
  );

drop policy if exists "user training update admins" on public.user_training;
create policy "user training update admins"
  on public.user_training
  for update using (
    public.user_in_org_with_role(organization_id, array['admin','trainer'])
  ) with check (
    public.user_in_org_with_role(organization_id, array['admin','trainer'])
  );

