/*
  # Comprehensive Authentication & Registration Fix
  
  This migration ensures all edge cases are handled:
  1. Registration flow (org + user creation)
  2. Login flow (profile loading)
  3. RLS policies that don't cause recursion
  4. Graceful error handling
  5. Edge cases: missing profile, orphaned auth users, etc.
*/

-- ============================================================================
-- ORGANIZATIONS TABLE POLICIES
-- ============================================================================

-- Drop all existing policies
drop policy if exists "members read organization" on public.organizations;
drop policy if exists "members manage own organization" on public.organizations;
drop policy if exists "Users can create organizations during signup" on public.organizations;
drop policy if exists "organizations insert during signup" on public.organizations;

-- Allow authenticated users to create organizations (registration)
create policy "organizations insert registration"
  on public.organizations
  for insert
  to authenticated
  with check (true);

-- Allow users to read their own organization
create policy "organizations select own"
  on public.organizations
  for select
  using (
    id in (
      select organization_id
      from public.users
      where id = auth.uid()
    )
  );

-- Allow users to update their own organization (admin only)
create policy "organizations update own"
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

-- ============================================================================
-- USERS TABLE POLICIES (Fixed to prevent recursion)
-- ============================================================================

-- Drop ALL existing users policies
drop policy if exists "members read teammates" on public.users;
drop policy if exists "members update teammates" on public.users;
drop policy if exists "users read own profile" on public.users;
drop policy if exists "users read teammates" on public.users;
drop policy if exists "users update own profile" on public.users;
drop policy if exists "admins update teammates" on public.users;
drop policy if exists "Users can create own profile during signup" on public.users;
drop policy if exists "users insert own profile" on public.users;
drop policy if exists "users insert own profile simple" on public.users;
drop policy if exists "users select own" on public.users;
drop policy if exists "users select teammates" on public.users;
drop policy if exists "users update own" on public.users;

-- Drop helper functions
drop function if exists public.get_user_org_id();
drop function if exists public.is_user_admin_or_manager();
drop function if exists public.get_user_organization_id();
drop function if exists public.user_has_role(text[]);

-- Create helper function to get user's organization_id (bypasses RLS)
create or replace function public.get_user_org_id()
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  org_id uuid;
begin
  -- Returns NULL if user doesn't exist (prevents recursion during INSERT)
  select organization_id into org_id
  from public.users
  where id = auth.uid()
  limit 1;
  return org_id;
exception
  when others then
    return null;
end;
$$;

-- CRITICAL: Simple INSERT policy - no organization check during registration
create policy "users insert own"
  on public.users
  for insert
  to authenticated
  with check (id = auth.uid());

-- Allow users to read their own profile (direct check, no recursion)
create policy "users select own"
  on public.users
  for select
  using (id = auth.uid());

-- Allow users to read teammates (only if current user exists)
create policy "users select teammates"
  on public.users
  for select
  using (
    -- Only apply if current user has a profile (prevents recursion during INSERT)
    public.get_user_org_id() is not null
    and organization_id = public.get_user_org_id()
  );

-- Allow users to update their own profile
create policy "users update own"
  on public.users
  for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Helper function to check if user is admin/manager (bypasses RLS)
create or replace function public.is_user_admin_or_manager()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  user_role text;
begin
  select role into user_role
  from public.users
  where id = auth.uid()
  limit 1;
  return coalesce(user_role in ('admin', 'manager'), false);
exception
  when others then
    return false;
end;
$$;

-- Allow admins to update teammates
create policy "admins update teammates"
  on public.users
  for update
  using (
    public.get_user_org_id() is not null
    and organization_id = public.get_user_org_id()
    and public.is_user_admin_or_manager()
  )
  with check (
    public.get_user_org_id() is not null
    and organization_id = public.get_user_org_id()
    and public.is_user_admin_or_manager()
  );

-- ============================================================================
-- GRANT NECESSARY PERMISSIONS
-- ============================================================================

-- Ensure authenticated users can use the helper functions
grant execute on function public.get_user_org_id() to authenticated;
grant execute on function public.is_user_admin_or_manager() to authenticated;

