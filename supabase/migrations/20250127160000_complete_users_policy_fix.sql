/*
  # Complete Fix for Users Table Policy Recursion
  
  This migration completely eliminates recursion by:
  1. Dropping ALL existing policies on users table
  2. Creating simple, non-recursive policies
  3. Using a different approach that doesn't query users during policy evaluation
*/

-- Drop ALL existing policies on users table
drop policy if exists "members read teammates" on public.users;
drop policy if exists "members update teammates" on public.users;
drop policy if exists "users read own profile" on public.users;
drop policy if exists "users read teammates" on public.users;
drop policy if exists "users update own profile" on public.users;
drop policy if exists "admins update teammates" on public.users;
drop policy if exists "Users can create own profile during signup" on public.users;

-- Drop helper functions if they exist (we'll recreate them properly)
drop function if exists public.get_user_organization_id();
drop function if exists public.user_has_role(text[]);

-- Create a SECURITY DEFINER function that safely gets user's org_id
-- Returns NULL if user doesn't exist (important for INSERT operations)
-- This function bypasses RLS completely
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
  -- This will return NULL if user doesn't exist yet (during INSERT)
  -- which prevents recursion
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

-- CRITICAL: Allow INSERT during registration - NO organization check needed
-- User can insert their own profile with their auth.uid() as id
create policy "users insert own profile"
  on public.users
  for insert
  to authenticated
  with check (id = auth.uid());

-- Allow users to read their own profile (direct check, no recursion)
create policy "users select own"
  on public.users
  for select
  using (id = auth.uid());

-- Allow users to read teammates - use the function which bypasses RLS
-- Only applies if current user exists (get_user_org_id() returns non-null)
-- This prevents recursion during INSERT when user doesn't exist yet
create policy "users select teammates"
  on public.users
  for select
  using (
    organization_id is not null
    and public.get_user_org_id() is not null
    and organization_id = public.get_user_org_id()
  );

-- Allow users to update their own profile
create policy "users update own"
  on public.users
  for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Create helper function to check user role (bypasses RLS)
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
  return user_role in ('admin', 'manager');
end;
$$;

-- Allow admins to update teammates - uses helper function to avoid recursion
create policy "admins update teammates"
  on public.users
  for update
  using (
    organization_id is not null
    and organization_id = public.get_user_org_id()
    and public.is_user_admin_or_manager()
  )
  with check (
    organization_id is not null
    and organization_id = public.get_user_org_id()
    and public.is_user_admin_or_manager()
  );

