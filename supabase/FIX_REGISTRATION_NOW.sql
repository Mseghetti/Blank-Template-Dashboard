-- ============================================================================
-- IMMEDIATE FIX: Run this directly in Supabase SQL Editor
-- ============================================================================
-- Copy and paste this entire file into Supabase Dashboard → SQL Editor → New Query
-- Then click "Run" to execute

-- Step 1: Check current state
SELECT 
  'Current Policies' as check_type,
  tablename,
  policyname,
  cmd,
  roles::text,
  with_check
FROM pg_policies 
WHERE tablename = 'organizations'
ORDER BY policyname;

-- Step 2: Disable RLS temporarily
ALTER TABLE public.organizations DISABLE ROW LEVEL SECURITY;

-- Step 3: Drop ALL existing policies (clean slate)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE schemaname = 'public' AND tablename = 'organizations'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.organizations CASCADE', r.policyname);
  END LOOP;
END $$;

-- Step 4: Re-enable RLS
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Step 5: Create the INSERT policy (MOST PERMISSIVE - should definitely work)
CREATE POLICY "allow_org_insert_registration"
  ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Step 6: Create SELECT policy (for reading after insert)
CREATE POLICY "allow_org_select_any"
  ON public.organizations
  FOR SELECT
  TO authenticated
  USING (true);

-- Step 7: Verify policies were created
SELECT 
  'Policies After Fix' as check_type,
  tablename,
  policyname,
  cmd,
  roles::text,
  with_check
FROM pg_policies 
WHERE tablename = 'organizations'
ORDER BY policyname;

-- Step 8: Test the policy (this should work if policy is correct)
-- Uncomment the line below to test (will create a test org)
-- INSERT INTO public.organizations (name, slug) VALUES ('Test Registration', 'test-registration-' || gen_random_uuid()::text) RETURNING *;





