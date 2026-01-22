/*
  # Force Organizations INSERT Policy
  
  This migration ensures organizations INSERT policy is definitely in place.
  It drops ALL existing policies and recreates them to avoid conflicts.
*/

-- Disable RLS temporarily to drop all policies
alter table public.organizations disable row level security;

-- Re-enable RLS
alter table public.organizations enable row level security;

-- Drop ALL existing policies (in case of naming conflicts)
drop policy if exists "members read organization" on public.organizations;
drop policy if exists "members manage own organization" on public.organizations;
drop policy if exists "Users can create organizations during signup" on public.organizations;
drop policy if exists "organizations insert during signup" on public.organizations;
drop policy if exists "organizations insert registration" on public.organizations;
drop policy if exists "organizations select own" on public.organizations;
drop policy if exists "organizations update own" on public.organizations;

-- CRITICAL: Allow INSERT for authenticated users (registration)
-- This MUST be created first and must work
create policy "organizations_allow_insert"
  on public.organizations
  for insert
  to authenticated
  with check (true);

-- Allow users to read their own organization
create policy "organizations_allow_select"
  on public.organizations
  for select
  using (
    id in (
      select organization_id
      from public.users
      where id = auth.uid()
    )
  );

-- Allow admins to update their organization
create policy "organizations_allow_update"
  on public.organizations
  for update
  using (
    id in (
      select organization_id
      from public.users
      where id = auth.uid()
        and role in ('admin', 'manager')
    )
  )
  with check (
    id in (
      select organization_id
      from public.users
      where id = auth.uid()
        and role in ('admin', 'manager')
    )
  );







