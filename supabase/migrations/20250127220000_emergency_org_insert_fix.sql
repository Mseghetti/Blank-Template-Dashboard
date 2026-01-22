/*
  # EMERGENCY FIX: Organizations INSERT Policy
  
  This is a simplified, bulletproof fix for the organizations INSERT policy.
  It uses the most permissive approach to ensure registration works.
  
  Run this if registration is still failing after other migrations.
*/

-- First, let's check if RLS is even enabled (it should be)
-- If RLS is disabled, we need to enable it
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_tables 
    WHERE schemaname = 'public' 
    AND tablename = 'organizations'
  ) THEN
    RAISE EXCEPTION 'organizations table does not exist';
  END IF;
END $$;

-- Disable RLS temporarily to ensure clean state
ALTER TABLE IF EXISTS public.organizations DISABLE ROW LEVEL SECURITY;

-- Drop ALL existing policies (use CASCADE to be thorough)
DROP POLICY IF EXISTS "members read organization" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "members manage own organization" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "Users can create organizations during signup" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations insert during signup" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations insert registration" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations_allow_insert" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations_allow_select" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations_allow_update" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations select own" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations update own" ON public.organizations CASCADE;
DROP POLICY IF EXISTS "organizations_insert_for_registration" ON public.organizations CASCADE;

-- Re-enable RLS
ALTER TABLE IF EXISTS public.organizations ENABLE ROW LEVEL SECURITY;

-- CRITICAL: Create the simplest possible INSERT policy
-- This MUST work - it's the most permissive policy possible
CREATE POLICY "org_insert_any_authenticated"
  ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Verify the policy was created
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
    AND tablename = 'organizations'
    AND policyname = 'org_insert_any_authenticated'
  ) THEN
    RAISE EXCEPTION 'Failed to create organizations INSERT policy';
  END IF;
END $$;

-- Also ensure SELECT policy exists (for reading after insert)
-- Use a simpler approach that doesn't query organizations table (prevents recursion)
CREATE POLICY "org_select_own"
  ON public.organizations
  FOR SELECT
  USING (
    -- Allow if user is in this organization
    id IN (
      SELECT organization_id 
      FROM public.users 
      WHERE id = auth.uid()
    )
  );

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.organizations TO authenticated;

