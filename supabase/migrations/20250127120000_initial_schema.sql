/*
  # Core application schema

  Creates the base tables needed for multi-tenant junk removal operations
  and applies row level security so users only access their organization data.
*/

create extension if not exists "pgcrypto";

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name text not null,
  address text,
  city text,
  region text,
  postal_code text,
  created_at timestamptz not null default now()
);

create index if not exists locations_org_idx on public.locations (organization_id);

create table if not exists public.trucks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  identifier text not null,
  status text not null default 'available',
  capacity integer,
  created_at timestamptz not null default now()
);

create index if not exists trucks_org_idx on public.trucks (organization_id);

create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  first_name text,
  last_name text,
  email text,
  phone text,
  address text,
  city text,
  region text,
  postal_code text,
  created_at timestamptz not null default now()
);

create index if not exists customers_org_idx on public.customers (organization_id);

create table if not exists public.users (
  id uuid primary key references auth.users on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  email text not null unique,
  full_name text,
  role text not null default 'dispatcher',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  truck_id uuid references public.trucks(id) on delete set null,
  location_id uuid references public.locations(id) on delete set null,
  scheduled_date date not null,
  status text not null default 'scheduled',
  description text,
  created_at timestamptz not null default now()
);

create index if not exists jobs_org_idx on public.jobs (organization_id);
create index if not exists jobs_date_idx on public.jobs (scheduled_date);

alter table public.organizations enable row level security;
alter table public.locations enable row level security;
alter table public.trucks enable row level security;
alter table public.customers enable row level security;
alter table public.users enable row level security;
alter table public.jobs enable row level security;

drop policy if exists "members read organization" on public.organizations;
create policy "members read organization"
  on public.organizations
  for select
  using (
    id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members manage own organization" on public.organizations;
create policy "members manage own organization"
  on public.organizations
  for update using (
    id = (
      select organization_id from public.users where id = auth.uid()
    )
  )
  with check (
    id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members read locations" on public.locations;
create policy "members read locations"
  on public.locations
  for select using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members manage locations" on public.locations;
create policy "members manage locations"
  on public.locations
  for all using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  )
  with check (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members read trucks" on public.trucks;
create policy "members read trucks"
  on public.trucks
  for select using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members manage trucks" on public.trucks;
create policy "members manage trucks"
  on public.trucks
  for all using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  )
  with check (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members read customers" on public.customers;
create policy "members read customers"
  on public.customers
  for select using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members manage customers" on public.customers;
create policy "members manage customers"
  on public.customers
  for all using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  )
  with check (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members read jobs" on public.jobs;
create policy "members read jobs"
  on public.jobs
  for select using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members manage jobs" on public.jobs;
create policy "members manage jobs"
  on public.jobs
  for all using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  )
  with check (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members read teammates" on public.users;
create policy "members read teammates"
  on public.users
  for select using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

drop policy if exists "members update teammates" on public.users;
create policy "members update teammates"
  on public.users
  for update using (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  )
  with check (
    organization_id = (
      select organization_id from public.users where id = auth.uid()
    )
  );

