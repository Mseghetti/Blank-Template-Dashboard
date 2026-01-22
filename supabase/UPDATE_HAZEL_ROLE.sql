-- Update Hazel's role to 'dispatch_coordinator'
-- Run this in your Supabase SQL Editor

-- Option 1: Update by email (replace with Hazel's actual email)
UPDATE public.users
SET role = 'dispatch_coordinator'
WHERE email = 'hazel@example.com'  -- Replace with Hazel's actual email;

-- Option 2: Update by full_name (if you know her exact name in the database)
-- UPDATE public.users
-- SET role = 'dispatch_coordinator'
-- WHERE full_name ILIKE '%Hazel%';

-- Option 3: Find Hazel's user record first, then update by ID
-- First, run this to find her:
-- SELECT id, email, full_name, role FROM public.users WHERE full_name ILIKE '%Hazel%' OR email ILIKE '%hazel%';
-- Then use the ID from the result:
-- UPDATE public.users SET role = 'dispatch_coordinator' WHERE id = 'paste-her-uuid-here';

-- Verify the update
SELECT id, email, full_name, role 
FROM public.users 
WHERE role = 'dispatch_coordinator' 
  AND (full_name ILIKE '%Hazel%' OR email ILIKE '%hazel%');

