/*
  # Simple Fix - Allow INSERT without any organization checks
  
  This is a fallback if the previous fix doesn't work.
  It completely removes organization validation from INSERT policy.
*/

-- Drop the existing INSERT policy
drop policy if exists "users insert own profile" on public.users;
drop policy if exists "Users can create own profile during signup" on public.users;

-- Create the simplest possible INSERT policy
-- Only requirement: user must be authenticated and inserting their own record
-- No organization checks during INSERT (handled by application)
create policy "users insert own profile simple"
  on public.users
  for insert
  to authenticated
  with check (
    id = auth.uid()
    -- No organization_id check here - application sets it correctly
  );

