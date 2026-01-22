/*
  # Daily Entries & Commission Tracking Schema
  
  Allows employees to enter end-of-day data and tracks commissions.
*/

-- ============================================================================
-- DAILY ENTRIES TABLE - Employee end-of-day data entry
-- ============================================================================

create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  entry_date date not null,
  entered_by uuid references public.users(id) on delete set null,
  truck_id uuid references public.trucks(id) on delete set null,
  
  -- Financial data
  total_revenue decimal(10,2) not null default 0,
  labor_costs decimal(10,2) not null default 0,
  gas_costs decimal(10,2) not null default 0,
  disposal_costs decimal(10,2) not null default 0,
  
  -- Operational data
  jobs_completed integer not null default 0,
  hours_worked decimal(4,2) not null default 0,
  miles_driven decimal(6,2),
  
  -- Additional notes
  notes text,
  
  -- Status
  is_submitted boolean not null default false,
  submitted_at timestamptz,
  
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  
  unique(organization_id, entry_date, truck_id)
);

create index if not exists daily_entries_org_date_idx on public.daily_entries (organization_id, entry_date);
create index if not exists daily_entries_truck_idx on public.daily_entries (truck_id);
create index if not exists daily_entries_user_idx on public.daily_entries (entered_by);

-- ============================================================================
-- COMMISSIONS TABLE - Track commission calculations and payments
-- ============================================================================

create table if not exists public.commissions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  crew_member_id uuid references public.crew_members(id) on delete set null,
  
  -- Commission period
  period_start date not null,
  period_end date not null,
  period_type text not null check (period_type in ('daily', 'weekly', 'monthly')),
  
  -- Commission calculation
  base_amount decimal(10,2) not null default 0,  -- Revenue or jobs count
  commission_rate decimal(5,2) not null default 0,  -- Percentage or flat rate
  commission_amount decimal(10,2) not null default 0,
  
  -- Commission type
  commission_type text not null check (commission_type in ('revenue_percentage', 'job_count', 'performance_bonus', 'flat_rate')),
  
  -- Status
  status text not null default 'pending' check (status in ('pending', 'approved', 'paid', 'cancelled')),
  approved_by uuid references public.users(id) on delete set null,
  approved_at timestamptz,
  paid_at timestamptz,
  payment_method text check (payment_method in ('cash', 'check', 'ach', 'other')),
  
  -- Metadata
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists commissions_org_idx on public.commissions (organization_id);
create index if not exists commissions_user_idx on public.commissions (user_id);
create index if not exists commissions_period_idx on public.commissions (period_start, period_end);
create index if not exists commissions_status_idx on public.commissions (status);

-- ============================================================================
-- COMMISSION RULES TABLE - Define commission structures
-- ============================================================================

create table if not exists public.commission_rules (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  
  -- Rule details
  name text not null,
  description text,
  commission_type text not null check (commission_type in ('revenue_percentage', 'job_count', 'performance_bonus', 'flat_rate')),
  
  -- Calculation parameters
  rate decimal(5,2) not null,  -- Percentage or flat amount
  minimum_threshold decimal(10,2),  -- Minimum revenue/jobs to qualify
  maximum_cap decimal(10,2),  -- Maximum commission amount
  
  -- Applicability
  applies_to_role text check (applies_to_role in ('driver', 'laborer', 'crew_lead', 'supervisor', 'dispatcher', 'all')),
  applies_to_crew_member_id uuid references public.crew_members(id) on delete set null,
  
  -- Status
  is_active boolean not null default true,
  effective_from date,
  effective_until date,
  
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists commission_rules_org_idx on public.commission_rules (organization_id);
create index if not exists commission_rules_active_idx on public.commission_rules (is_active);

-- ============================================================================
-- RLS POLICIES
-- ============================================================================

alter table public.daily_entries enable row level security;
alter table public.commissions enable row level security;
alter table public.commission_rules enable row level security;

-- Daily entries policies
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

-- Commissions policies
create policy "commissions org access"
  on public.commissions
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

-- Commission rules policies
create policy "commission_rules org access"
  on public.commission_rules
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

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Update updated_at timestamp
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger update_daily_entries_updated_at
  before update on public.daily_entries
  for each row
  execute function update_updated_at_column();

create trigger update_commissions_updated_at
  before update on public.commissions
  for each row
  execute function update_updated_at_column();

create trigger update_commission_rules_updated_at
  before update on public.commission_rules
  for each row
  execute function update_updated_at_column();




