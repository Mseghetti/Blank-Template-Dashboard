# Registration Troubleshooting Guide

## Current Error
```
Registration failed due to security policy. 
Please ensure the database migrations have been applied correctly.
```

This error means the RLS (Row Level Security) policy for INSERT on the `organizations` table is either missing or not working correctly.

## Step-by-Step Fix

### Step 1: Verify You're Connected to the Right Supabase Project

1. Check your `.env.local` file has the correct Supabase URL:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://pmjnexeixpurylwugybn.supabase.co
   ```

2. Verify you're logged into Supabase CLI:
   ```bash
   supabase login
   ```

3. Check which project you're linked to:
   ```bash
   supabase status
   ```

### Step 2: Apply the Emergency Fix Migration

Run this command to apply all migrations including the emergency fix:

```bash
supabase db push --include-all
```

This will apply:
- `20250127210000_definitive_auth_fix.sql` (comprehensive fix)
- `20250127220000_emergency_org_insert_fix.sql` (emergency fix)

### Step 3: Verify the Policy Exists

After applying migrations, verify the policy was created:

**Option A: Using Supabase Dashboard**
1. Go to your Supabase Dashboard
2. Navigate to: **Authentication** → **Policies**
3. Select the `organizations` table
4. You should see a policy named `org_insert_any_authenticated` or `organizations_insert_for_registration`
5. It should allow `INSERT` for `authenticated` role with `WITH CHECK (true)`

**Option B: Using SQL Editor**
Run this query in Supabase SQL Editor:

```sql
SELECT 
  schemaname, 
  tablename, 
  policyname, 
  permissive, 
  roles, 
  cmd, 
  qual, 
  with_check
FROM pg_policies 
WHERE tablename = 'organizations'
ORDER BY policyname;
```

You should see at least one INSERT policy.

### Step 4: Test Registration Again

1. Open your app: `http://localhost:3000/register`
2. Open browser DevTools (F12) → Console tab
3. Fill out the registration form
4. Submit
5. Check the console logs - you should see:
   - `[Registration] Step 1: Creating auth user...`
   - `[Registration] Step 1: Auth user created: <user-id>`
   - `[Registration] Step 2: Creating organization...`
   - `[Registration] Step 2: Organization created: <org-id>`
   - `[Registration] Step 3: Creating user profile...`
   - `[Registration] Success! All steps completed.`

### Step 5: If Still Failing - Manual Policy Creation

If migrations don't work, create the policy manually in Supabase SQL Editor:

```sql
-- Drop existing INSERT policies
DROP POLICY IF EXISTS "org_insert_any_authenticated" ON public.organizations;
DROP POLICY IF EXISTS "organizations_insert_for_registration" ON public.organizations;
DROP POLICY IF EXISTS "Users can create organizations during signup" ON public.organizations;

-- Create the policy
CREATE POLICY "org_insert_any_authenticated"
  ON public.organizations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);
```

Then test registration again.

## Common Issues

### Issue 1: "Migration already applied"
**Solution:** The migration is idempotent - it's safe to run multiple times. Just run `supabase db push --include-all` again.

### Issue 2: "User not authenticated"
**Solution:** Check browser console. You should see `[Registration] Current session: Authenticated`. If not, the auth signup step failed.

### Issue 3: "Policy exists but still fails"
**Solution:** 
1. Check if RLS is enabled: `SELECT tablename, rowsecurity FROM pg_tables WHERE tablename = 'organizations';`
2. Should return `rowsecurity = true`
3. If false, run: `ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;`

### Issue 4: "Can't connect to Supabase"
**Solution:**
1. Check your internet connection
2. Verify Supabase project is active (not paused)
3. Check `.env.local` has correct credentials

## Debug Information

When registration fails, check the browser console for:
- `[Registration] Organization creation error:` - Shows full error details
- `[Registration] Current session:` - Shows if user is authenticated
- `[Registration] Auth user ID:` - Shows the user ID

Share these logs if you need further help.

## Verification Query

Run this in Supabase SQL Editor to verify everything is set up correctly:

```sql
-- Check RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('organizations', 'users');

-- Check policies exist
SELECT tablename, policyname, cmd, roles
FROM pg_policies 
WHERE tablename IN ('organizations', 'users')
ORDER BY tablename, policyname;

-- Check helper functions exist
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
AND routine_name IN ('get_user_org_id', 'is_user_admin_or_manager');
```

All should return results.

## Still Not Working?

If after all these steps registration still fails:

1. **Share the exact error message** from browser console
2. **Share the output** of the verification query above
3. **Check Supabase logs**: Dashboard → Logs → Postgres Logs
4. **Try creating organization manually** in SQL Editor:
   ```sql
   INSERT INTO public.organizations (name, slug) 
   VALUES ('Test Org', 'test-org')
   RETURNING *;
   ```
   If this fails, there's a deeper RLS issue.





