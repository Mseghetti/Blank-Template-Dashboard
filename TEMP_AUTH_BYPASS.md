# Temporary Auth Bypass - UI Preview Mode

## What Was Changed

Authentication has been temporarily disabled so you can view the UI without logging in.

### Files Modified:
1. **`app/page.tsx`** - Redirects directly to `/dashboard` (skips login/register)
2. **`contexts/AuthContext.tsx`** - Uses mock user/profile data instead of real auth
3. **`app/dashboard/layout.tsx`** - Auth checks commented out
4. **`app/dashboard/page.tsx`** - Shows mock stats data

## How to View the UI

1. Start your dev server: `npm run dev`
2. Open `http://localhost:3000`
3. You'll be automatically redirected to `/dashboard`
4. You can navigate to:
   - `/dashboard` - Main dashboard
   - `/dashboard/customers` - Customers page
   - `/dashboard/trucks` - Trucks page
   - `/dashboard/locations` - Locations page
   - `/dashboard/settings` - Settings page

## Mock Data

The system uses these mock values:
- **User**: demo@twodudes.com
- **Organization ID**: mock-org-id
- **Stats**: 
  - Today's Jobs: 12
  - Total Jobs: 145
  - Customers: 89
  - Trucks: 5

## How to Restore Authentication

When you're ready to restore real authentication:

1. **`app/page.tsx`**: Restore the original login/register UI (uncomment the JSX)
2. **`contexts/AuthContext.tsx`**: 
   - Remove the mock user/profile constants
   - Uncomment the real `useState` lines
   - Uncomment the real `useEffect` with auth loading
   - Restore the real `signOut` function
3. **`app/dashboard/layout.tsx`**: Uncomment all the auth checks
4. **`app/dashboard/page.tsx`**: Remove the mock data check (the `if (profile?.organization_id === 'mock-org-id')` block)

All changes are marked with `// TEMPORARY:` and `// TODO:` comments for easy identification.

## Note

The dashboard will show mock data and won't connect to your real Supabase database. This is intentional for UI preview purposes.




