# Quick Fix Instructions - Registration Still Failing

## The Problem
Even after applying migrations, registration fails with RLS policy violation. This usually means:
1. The policy wasn't created correctly, OR
2. The user isn't authenticated when trying to insert

## Solution: Run SQL Directly in Supabase

### Step 1: Open Supabase SQL Editor
1. Go to your Supabase Dashboard
2. Click **SQL Editor** in the left sidebar
3. Click **New Query**

### Step 2: Copy and Paste This SQL

Copy the entire contents of `supabase/FIX_REGISTRATION_NOW.sql` and paste it into the SQL Editor, then click **Run**.

OR copy this simplified version:

```sql
-- Drop all existing policies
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

-- Disable and re-enable RLS
ALTER TABLE public.organizations DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Create the INSERT policy (MOST PERMISSIVE)
CREATE POLICY "allow_org_insert_registration"
  ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create SELECT policy (allows reading after insert)
CREATE POLICY "allow_org_select_any"
  ON public.organizations
  FOR SELECT
  TO authenticated
  USING (true);
```

### Step 3: Verify It Worked

Run this query to check:

```sql
SELECT policyname, cmd, roles::text, with_check
FROM pg_policies 
WHERE tablename = 'organizations';
```

You should see:
- `allow_org_insert_registration` with `cmd = 'INSERT'` and `with_check = 'true'`
- `allow_org_select_any` with `cmd = 'SELECT'` and `using = 'true'`

### Step 4: Check Supabase Auth Settings

1. Go to **Authentication** → **Settings**
2. Check **"Enable email confirmations"**
3. If it's **ON**, you have two options:

   **Option A: Turn it OFF (for testing)**
   - Toggle "Enable email confirmations" to OFF
   - Save
   - Try registration again

   **Option B: Keep it ON (production)**
   - Users will need to confirm email before they can insert
   - The code has been updated to handle this

### Step 5: Test Registration

1. Open your app: `http://localhost:3000/register`
2. Open browser DevTools (F12) → Console
3. Fill out the form and submit
4. Watch the console logs:
   - Should see: `[Registration] Session confirmed, user ID: <id>`
   - Should see: `[Registration] Is authenticated: true`
   - Should see: `[Registration] Step 2: Organization created: <id>`

## If Still Failing

Check the browser console and look for:
1. `[Registration] Current session:` - What does it say?
2. `[Registration] Organization creation error:` - What's the exact error code?

Share those details and we can debug further.

## Alternative: Disable RLS Temporarily (Testing Only)

**⚠️ WARNING: Only for testing, NOT for production!**

If you need to test registration immediately:

```sql
ALTER TABLE public.organizations DISABLE ROW LEVEL SECURITY;
```

This disables RLS completely. Registration will work, but you lose security. Re-enable it after testing:

```sql
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
-- Then create the policies as shown above
```





