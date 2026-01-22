/*
  # Fix Organizations Table INSERT Policy
  
  Ensures authenticated users can create organizations during registration.
*/

-- Drop existing INSERT policy if it exists (might have different name)
drop policy if exists "Users can create organizations during signup" on public.organizations;
drop policy if exists "users insert organization" on public.organizations;
drop policy if exists "organizations insert" on public.organizations;

-- Create INSERT policy for organizations
-- Allow any authenticated user to create an organization during registration
create policy "organizations insert during signup"
  on public.organizations
  for insert
  to authenticated
  with check (true);

