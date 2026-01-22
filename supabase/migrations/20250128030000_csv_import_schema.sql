/*
  # CSV Import Schema Update
  
  Updates daily_entries table to match the CSV data format and adds bookings table
  for call center lead tracking.
*/

-- ============================================================================
-- DAILY ENTRIES (COGS Data) - Update to match CSV columns exactly
-- ============================================================================

-- Drop and recreate with CSV-aligned schema
drop table if exists public.daily_entries cascade;

create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  
  -- Core fields from CSV
  entry_date date not null,
  truck_num integer not null default 1,
  
  -- Revenue fields
  sales_revenue decimal(10,2) not null default 0,
  scrap_revenue decimal(10,2) not null default 0,
  total_revenue decimal(10,2) not null default 0,
  tips decimal(10,2) not null default 0,
  
  -- Job tracking
  total_jobs integer not null default 0,
  
  -- Crew (stored as text to allow multiple names like "Matt G, Chris H")
  driver text,
  junk_tech text,
  
  -- Hours worked
  driver_hours decimal(6,2) not null default 0,
  helper_hours decimal(6,2) not null default 0,
  
  -- Costs
  fuel_cost decimal(10,2) not null default 0,
  dump_runs integer not null default 0,
  disposal_fees decimal(10,2) not null default 0,
  
  -- Calculated fields (stored for reporting)
  cogs_pct decimal(6,2),
  revenue_per_hour decimal(10,2),
  
  -- Notes
  notes text,
  
  -- Metadata
  entered_by uuid references public.users(id) on delete set null,
  is_submitted boolean not null default false,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  
  -- Unique constraint per org/date/truck
  unique(organization_id, entry_date, truck_num)
);

create index if not exists daily_entries_org_date_idx on public.daily_entries (organization_id, entry_date);
create index if not exists daily_entries_driver_idx on public.daily_entries (driver);

-- Enable RLS
alter table public.daily_entries enable row level security;

-- RLS Policy
drop policy if exists "daily_entries org access" on public.daily_entries;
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
drop trigger if exists update_daily_entries_updated_at on public.daily_entries;
create trigger update_daily_entries_updated_at
  before update on public.daily_entries
  for each row
  execute function update_updated_at_column();


-- ============================================================================
-- BOOKINGS / LEADS TABLE - For call center tracking
-- ============================================================================

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  
  -- Core fields from CSV
  inquiry_date date not null,
  customer_name text,
  phone text,
  contact_method text, -- 'Phone Call', 'Booking Request', 'Text', 'Referral', 'Other'
  answered_by text,    -- Staff member name
  
  -- Booking status
  booked text not null default 'Pending', -- 'Yes', 'No', 'Pending', 'Unknown'
  reason_not_booked text, -- 'Price', 'No availability', 'Went to competitor', etc.
  
  -- Follow-up tracking
  followup_1_date date,
  followup_1_outcome text,
  followup_2_date date,
  followup_2_outcome text,
  
  -- Additional follow-ups (for future use)
  followup_3_date date,
  followup_3_outcome text,
  
  -- Link to customer if converted
  customer_id uuid references public.customers(id) on delete set null,
  
  -- Link to job if booked
  job_id uuid references public.jobs(id) on delete set null,
  
  -- Notes
  notes text,
  
  -- Metadata
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists bookings_org_date_idx on public.bookings (organization_id, inquiry_date);
create index if not exists bookings_phone_idx on public.bookings (phone);
create index if not exists bookings_booked_idx on public.bookings (booked);
create index if not exists bookings_answered_by_idx on public.bookings (answered_by);

-- Enable RLS
alter table public.bookings enable row level security;

-- RLS Policy
drop policy if exists "bookings org access" on public.bookings;
create policy "bookings org access"
  on public.bookings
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
drop trigger if exists update_bookings_updated_at on public.bookings;
create trigger update_bookings_updated_at
  before update on public.bookings
  for each row
  execute function update_updated_at_column();


-- ============================================================================
-- CREW MEMBERS TABLE - Track all employees/contractors
-- ============================================================================

-- Add nickname/short_name field for matching CSV data
alter table public.crew_members 
  add column if not exists short_name text;

-- Create index for short name lookups
create index if not exists crew_members_short_name_idx on public.crew_members (short_name);

-- Comment for reference
comment on column public.crew_members.short_name is 'Short name used in daily entries (e.g., "Matt G", "Chris H")';

