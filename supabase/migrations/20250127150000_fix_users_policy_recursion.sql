/*
  # Fix Users Table Policy Recursion
  
  The users table policies were causing infinite recursion because they
  query the users table itself. This migration fixes the policies by using
  a SECURITY DEFINER function to break the recursion cycle.
*/

-- Create a helper function that bypasses RLS to check organization membership
-- This breaks the recursion because it uses SECURITY DEFINER
create or replace function public.get_user_organization_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select organization_id
  from public.users
  where id = auth.uid()
  limit 1;
$$;

-- Drop ALL existing users policies to start fresh
drop policy if exists "members read teammates" on public.users;
drop policy if exists "members update teammates" on public.users;
drop policy if exists "users read own profile" on public.users;
drop policy if exists "users read teammates" on public.users;
drop policy if exists "users update own profile" on public.users;
drop policy if exists "admins update teammates" on public.users;

-- Allow users to read their own profile (no recursion - direct check)
create policy "users read own profile"
  on public.users
  for select
  using (id = auth.uid());

-- Allow users to read teammates in same organization
-- Use the helper function to avoid recursion
create policy "users read teammates"
  on public.users
  for select
  using (
    organization_id = public.get_user_organization_id()
  );

-- Allow users to update their own profile
create policy "users update own profile"
  on public.users
  for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- Create another helper function for role check to avoid recursion
create or replace function public.user_has_role(allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users
    where id = auth.uid()
      and role = any(allowed_roles)
  );
$$;

-- Allow admins/managers to update teammates in same organization
create policy "admins update teammates"
  on public.users
  for update
  using (
    organization_id = public.get_user_organization_id()
    and public.user_has_role(array['admin', 'manager'])
  )
  with check (
    organization_id = public.get_user_organization_id()
    and public.user_has_role(array['admin', 'manager'])
  );

-- The INSERT policy already exists from the registration migration
-- It allows: id = auth.uid() which is correct and doesn't cause recursion

