/*
  # DEFINITIVE Authentication & Registration Fix
  
  This migration consolidates ALL previous auth fixes into a single, definitive solution.
  It ensures registration works reliably by:
  1. Fixing organizations INSERT policy (critical for registration)
  2. Fixing users INSERT policy (no recursion)
  3. Ensuring all policies work together correctly
  4. Using SECURITY DEFINER functions to prevent recursion
  
  IMPORTANT: This migration is idempotent - safe to run multiple times.
*/

-- ============================================================================
-- STEP 1: ORGANIZATIONS TABLE - Fix INSERT Policy
-- ============================================================================

-- Temporarily disable RLS to ensure clean slate
alter table if exists public.organizations disable row level security;

-- Re-enable RLS
alter table if exists public.organizations enable row level security;

-- Drop ALL existing policies to avoid conflicts
drop policy if exists "members read organization" on public.organizations;
drop policy if exists "members manage own organization" on public.organizations;
drop policy if exists "Users can create organizations during signup" on public.organizations;
drop policy if exists "organizations insert during signup" on public.organizations;
drop policy if exists "organizations insert registration" on public.organizations;
drop policy if exists "organizations_allow_insert" on public.organizations;
drop policy if exists "organizations_allow_select" on public.organizations;
drop policy if exists "organizations_allow_update" on public.organizations;
drop policy if exists "organizations select own" on public.organizations;
drop policy if exists "organizations update own" on public.organizations;

-- CRITICAL: Allow authenticated users to INSERT organizations (registration)
-- This is the most important policy for registration to work
create policy "organizations_insert_for_registration"
  on public.organizations
  for insert
  to authenticated
  with check (true);

-- Allow users to SELECT their own organization
-- Uses subquery to avoid recursion (only queries users table, doesn't query organizations)
create policy "organizations_select_own"
  on public.organizations
  for select
  using (
    id in (
      select organization_id
      from public.users
      where id = auth.uid()
    )
  );

-- Allow admins to UPDATE their organization
create policy "organizations_update_own"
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
-- STEP 2: USERS TABLE - Fix INSERT Policy (No Recursion)
-- ============================================================================

-- Temporarily disable RLS
alter table if exists public.users disable row level security;

-- Re-enable RLS
alter table if exists public.users enable row level security;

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
drop policy if exists "users_allow_insert" on public.users;
drop policy if exists "users_allow_select" on public.users;

-- Drop helper functions if they exist
drop function if exists public.get_user_org_id() cascade;
drop function if exists public.is_user_admin_or_manager() cascade;
drop function if exists public.get_user_organization_id() cascade;
drop function if exists public.user_has_role(text[]) cascade;
drop function if exists public.user_in_org_with_role(uuid, text[]) cascade;

-- Create helper function to get user's organization_id
-- Uses SECURITY DEFINER to bypass RLS and prevent recursion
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

-- CRITICAL: Simple INSERT policy - allows users to create their own profile
-- NO organization check during INSERT (prevents recursion)
create policy "users_insert_own_profile"
  on public.users
  for insert
  to authenticated
  with check (id = auth.uid());

-- Allow users to SELECT their own profile (direct check, no recursion)
create policy "users_select_own"
  on public.users
  for select
  using (id = auth.uid());

-- Allow users to SELECT teammates in same organization
-- Only applies if current user has a profile (prevents recursion during INSERT)
create policy "users_select_teammates"
  on public.users
  for select
  using (
    -- Only apply if current user exists (get_user_org_id returns non-null)
    public.get_user_org_id() is not null
    and organization_id = public.get_user_org_id()
  );

-- Allow users to UPDATE their own profile
create policy "users_update_own"
  on public.users
  for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Helper function to check if user is admin/manager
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

-- Allow admins to UPDATE teammates
create policy "users_update_teammates_admin"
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
-- STEP 3: GRANT PERMISSIONS
-- ============================================================================

-- Ensure authenticated users can use helper functions
grant execute on function public.get_user_org_id() to authenticated;
grant execute on function public.is_user_admin_or_manager() to authenticated;

-- ============================================================================
-- VERIFICATION QUERIES (for manual testing - commented out)
-- ============================================================================

-- To verify policies exist:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
-- FROM pg_policies 
-- WHERE tablename IN ('organizations', 'users')
-- ORDER BY tablename, policyname;





