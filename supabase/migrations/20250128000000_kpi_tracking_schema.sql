/*
  # KPI Tracking & Enhanced Job Management Schema
  
  Extends the existing schema to support comprehensive KPI tracking,
  job costing, revenue tracking, and operational metrics for junk removal operations.
*/

-- ============================================================================
-- ENHANCED JOBS TABLE - Add KPI-relevant fields
-- ============================================================================

-- Add columns to jobs table for pricing, costs, and tracking
alter table if exists public.jobs
  add column if not exists job_type text check (job_type in ('small_haul', 'full_truck', 'recycling', 'demo_cleanup', 'dumpster_rental', 'other')),
  add column if not exists estimated_price decimal(10,2),
  add column if not exists actual_price decimal(10,2),
  add column if not exists scheduled_time time,
  add column if not exists actual_start_time timestamptz,
  add column if not exists actual_completion_time timestamptz,
  add column if not exists estimated_duration_minutes integer,
  add column if not exists actual_duration_minutes integer,
  add column if not exists payment_status text default 'pending' check (payment_status in ('pending', 'partial', 'paid', 'overdue', 'refunded')),
  add column if not exists payment_method text check (payment_method in ('cash', 'card', 'check', 'ach', 'other')),
  add column if not exists payment_date date,
  add column if not exists route_distance_miles decimal(8,2),
  add column if not exists route_duration_minutes integer,
  add column if not exists items_removed text[], -- Array of items/junk types
  add column if not exists weight_tons decimal(6,2),
  add column if not exists disposal_location text,
  add column if not exists notes text,
  add column if not exists customer_satisfaction_score integer check (customer_satisfaction_score between 1 and 5),
  add column if not exists is_repeat_customer boolean default false,
  add column if not exists referral_source text;

-- Add indexes for KPI queries
create index if not exists jobs_status_idx on public.jobs (status);
create index if not exists jobs_payment_status_idx on public.jobs (payment_status);
create index if not exists jobs_type_idx on public.jobs (job_type);
create index if not exists jobs_completion_time_idx on public.jobs (actual_completion_time) where actual_completion_time is not null;

-- ============================================================================
-- JOB COSTS TABLE - Track detailed costs per job
-- ============================================================================

create table if not exists public.job_costs (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  cost_type text not null check (cost_type in ('labor', 'fuel', 'disposal', 'overhead', 'maintenance', 'other')),
  amount decimal(10,2) not null,
  description text,
  created_at timestamptz not null default now()
);

create index if not exists job_costs_job_idx on public.job_costs (job_id);
create index if not exists job_costs_org_idx on public.job_costs (organization_id);
create index if not exists job_costs_type_idx on public.job_costs (cost_type);

-- ============================================================================
-- CREW MEMBERS TABLE - Track crew assignments and performance
-- ============================================================================

create table if not exists public.crew_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid references public.users(id) on delete set null,
  name text not null,
  role text not null check (role in ('driver', 'laborer', 'crew_lead', 'supervisor', 'dispatcher')),
  phone text,
  email text,
  is_active boolean not null default true,
  hourly_rate decimal(8,2),
  created_at timestamptz not null default now()
);

create index if not exists crew_members_org_idx on public.crew_members (organization_id);
create index if not exists crew_members_user_idx on public.crew_members (user_id);

-- ============================================================================
-- JOB CREW ASSIGNMENTS - Many-to-many relationship
-- ============================================================================

create table if not exists public.job_crew_assignments (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  crew_member_id uuid not null references public.crew_members(id) on delete cascade,
  hours_worked decimal(4,2),
  created_at timestamptz not null default now(),
  unique(job_id, crew_member_id)
);

create index if not exists job_crew_job_idx on public.job_crew_assignments (job_id);
create index if not exists job_crew_member_idx on public.job_crew_assignments (crew_member_id);

-- ============================================================================
-- KPI AGGREGATIONS TABLE - Store pre-calculated metrics
-- ============================================================================

create table if not exists public.kpi_aggregations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  metric_date date not null,
  period_type text not null check (period_type in ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
  
  -- Financial KPIs
  total_revenue decimal(12,2) default 0,
  total_costs decimal(12,2) default 0,
  gross_profit decimal(12,2) default 0,
  net_profit decimal(12,2) default 0,
  cost_per_job decimal(10,2),
  revenue_per_truck decimal(10,2),
  labor_cost_percentage decimal(5,2),
  fuel_cost_per_mile decimal(6,2),
  
  -- Operational KPIs
  jobs_scheduled integer default 0,
  jobs_completed integer default 0,
  jobs_failed integer default 0,
  on_time_completion_rate decimal(5,2),
  truck_utilization_rate decimal(5,2),
  average_job_duration_minutes integer,
  average_route_efficiency decimal(5,2),
  
  -- Customer KPIs
  new_customers integer default 0,
  repeat_customers integer default 0,
  customer_satisfaction_avg decimal(3,2),
  customer_retention_rate decimal(5,2),
  
  -- Additional metadata
  truck_id uuid references public.trucks(id) on delete set null, -- For per-truck metrics
  created_at timestamptz not null default now(),
  
  unique(organization_id, metric_date, period_type, truck_id)
);

create index if not exists kpi_agg_org_date_idx on public.kpi_aggregations (organization_id, metric_date);
create index if not exists kpi_agg_period_idx on public.kpi_aggregations (period_type);
create index if not exists kpi_agg_truck_idx on public.kpi_aggregations (truck_id);

-- ============================================================================
-- PAYMENTS TABLE - Track payments separately from jobs
-- ============================================================================

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  job_id uuid references public.jobs(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  amount decimal(10,2) not null,
  payment_method text not null check (payment_method in ('cash', 'card', 'check', 'ach', 'other')),
  payment_date date not null,
  transaction_id text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists payments_job_idx on public.payments (job_id);
create index if not exists payments_customer_idx on public.payments (customer_id);
create index if not exists payments_org_date_idx on public.payments (organization_id, payment_date);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

alter table public.job_costs enable row level security;
alter table public.crew_members enable row level security;
alter table public.job_crew_assignments enable row level security;
alter table public.kpi_aggregations enable row level security;
alter table public.payments enable row level security;

-- Job costs policies
create policy "job_costs org access"
  on public.job_costs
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

-- Crew members policies
create policy "crew_members org access"
  on public.crew_members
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

-- Job crew assignments policies
create policy "job_crew_assignments org access"
  on public.job_crew_assignments
  for all
  using (
    exists (
      select 1 from public.jobs j
      join public.users u on u.organization_id = j.organization_id
      where j.id = job_crew_assignments.job_id
        and u.id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.jobs j
      join public.users u on u.organization_id = j.organization_id
      where j.id = job_crew_assignments.job_id
        and u.id = auth.uid()
    )
  );

-- KPI aggregations policies
create policy "kpi_aggregations org access"
  on public.kpi_aggregations
  for select
  using (
    organization_id in (
      select organization_id from public.users where id = auth.uid()
    )
  );

-- Payments policies
create policy "payments org access"
  on public.payments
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




