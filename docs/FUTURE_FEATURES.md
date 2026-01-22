# Future Features

## Role-Based Access Control (RBAC)

**Requested by:** Matt (CEO)  
**Priority:** Medium  
**Status:** Planned

### Overview
Implement role-based navigation and page protection so different users see different parts of the app.

### Roles
- `owner` / `admin` — Full access (Matt, CEO)
- `manager` — Most features, no billing/settings
- `employee` — Limited to Dashboard, Daily Entry, Training

### Visibility Matrix

| Page         | Owner/Admin | Manager | Employee |
|--------------|-------------|---------|----------|
| Dashboard    | ✅          | ✅      | ✅       |
| Daily Entry  | ✅          | ✅      | ✅       |
| Training     | ✅          | ✅      | ✅       |
| KPIs         | ✅          | ✅      | ❌       |
| Crew         | ✅          | ✅      | ❌       |
| Commissions  | ✅          | ✅      | ❌       |
| Billing      | ✅          | ❌      | ❌       |
| Settings     | ✅          | ❌      | ❌       |

### Implementation Steps

1. **Update nav items with roles array**
   ```typescript
   const navItems = [
     { href: '/dashboard', label: 'Dashboard', icon: CalendarIcon, roles: ['owner', 'admin', 'manager', 'employee'] },
     { href: '/dashboard/daily-entry', label: 'Daily Entry', icon: CalendarIcon, roles: ['owner', 'admin', 'manager', 'employee'] },
     { href: '/dashboard/training', label: 'Training', icon: BookOpen, roles: ['owner', 'admin', 'manager', 'employee'] },
     { href: '/dashboard/kpi', label: 'KPIs', icon: BarChart3Icon, roles: ['owner', 'admin', 'manager'] },
     // ... etc
   ];
   ```

2. **Filter nav items by user role**
   ```typescript
   const visibleNavItems = navItems.filter(item => 
     item.roles.includes(profile?.role || '')
   );
   ```

3. **Add page-level protection**
   - Check role in each protected page
   - Redirect unauthorized users to dashboard
   - Optional: Use Next.js middleware for centralized protection

4. **Database**
   - `users.role` field already exists
   - May need to add UI in Settings for admins to manage user roles

### Notes
- The `role` field already exists in `public.users` table
- Current mock profile uses `role: 'admin'`
- When real auth is enabled, role will come from Supabase

