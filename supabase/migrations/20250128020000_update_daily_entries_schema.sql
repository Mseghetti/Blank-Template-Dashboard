/*
  # Update Daily Entries Schema - End of Day COGS Entry
  
  Updates the daily_entries table to match the exact specification
  for the "End of the Day COGS Entry" form.
*/

-- Drop existing daily_entries table and recreate with new schema
drop table if exists public.daily_entries cascade;

create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  entry_date date not null,
  entered_by uuid references public.users(id) on delete set null,
  
  -- Shift Information
  shift_start_date date not null,
  shift_start_time time,
  shift_end_time time,
  
  -- Truck Information
  truck_number text,
  truck_id uuid references public.trucks(id) on delete set null,
  
  -- Revenue & Money Inputs (down to the penny)
  total_sales decimal(10,2) not null default 0,
  scrap_metal_revenue decimal(10,2) not null default 0,
  tips decimal(10,2) not null default 0,
  
  -- Estimates & Job Tracking
  estimates_went_to integer not null default 0,
  estimates_closed integer not null default 0,
  pre_quoted_jobs integer not null default 0,
  
  -- Team Assignments (stored as JSON array)
  lead_techs jsonb default '[]'::jsonb,  -- Array of crew member IDs or names
  junk_techs jsonb default '[]'::jsonb,  -- Array of crew member IDs or names
  
  -- Cost of Work Inputs (down to the penny)
  total_fuel_cost decimal(10,2) not null default 0,
  total_dump_runs integer not null default 0,
  disposal_fees decimal(10,2) not null default 0,
  
  -- Notes
  notes text,
  
  -- Calculated Fields (stored for quick access)
  cogs_percentage decimal(5,2),  -- Calculated COGS %
  revenue_per_hour decimal(10,2),  -- Calculated RPH
  hourly_wage_earned decimal(10,2),  -- 22% of RPH
  
  -- Status
  is_submitted boolean not null default false,
  submitted_at timestamptz,
  
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  
  unique(organization_id, entry_date, truck_number)
);

create index if not exists daily_entries_org_date_idx on public.daily_entries (organization_id, entry_date);
create index if not exists daily_entries_truck_idx on public.daily_entries (truck_id);
create index if not exists daily_entries_user_idx on public.daily_entries (entered_by);

-- Re-enable RLS
alter table public.daily_entries enable row level security;

-- RLS Policy
create policy "daily_entries org access"
  on public.daily_entries
  for all
  using (
    organization_id in (
      select organization_id from public.users where id = auth.uid()
    )
  )
  with check (
    organization_id in (
      select organization_id from public.users where id = auth.uid()
    )
  );

-- Update trigger
create trigger update_daily_entries_updated_at
  before update on public.daily_entries
  for each row
  execute function update_updated_at_column();




