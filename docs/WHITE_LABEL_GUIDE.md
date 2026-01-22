# White-Label Deployment Guide

This guide explains how to deploy this Operations Hub software for a new customer.

## Quick Start Checklist

- [ ] Create new Supabase project
- [ ] Run database migrations
- [ ] Create Vercel project
- [ ] Configure environment variables
- [ ] Replace logo and favicon
- [ ] Set up custom domain
- [ ] Create admin user

---

## Step 1: Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Note the project URL and anon key from Settings > API
3. Run all migrations from `/supabase/migrations/` in order:

```sql
-- Run each migration file in the Supabase SQL Editor
-- Or use Supabase CLI: supabase db push
```

## Step 2: Deploy to Vercel

### Option A: Fork & Deploy (Recommended for separate repos)

1. Fork this repository to a new private repo
2. Connect to Vercel
3. Deploy

### Option B: Branch-based deployment

1. Create a branch for the customer: `git checkout -b customer/company-name`
2. Connect branch to Vercel project
3. Deploy

## Step 3: Configure Environment Variables

In Vercel project settings, add these environment variables:

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | `https://xyz.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | `eyJhbG...` |

### Branding Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_COMPANY_NAME` | Full company name | `ABC Junk Removal` |
| `NEXT_PUBLIC_COMPANY_SHORT_NAME` | Short name for mobile | `ABC` |
| `NEXT_PUBLIC_COMPANY_TAGLINE` | Company tagline | `Fast & Reliable Service` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Support email | `support@abcjunk.com` |
| `NEXT_PUBLIC_COMPANY_WEBSITE` | Company website | `https://abcjunk.com` |

### Feature Flags (Optional)

Disable features by setting to `false`:

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_FEATURE_COMMISSIONS` | `true` | Crew pay calculator |
| `NEXT_PUBLIC_FEATURE_BOOKINGS` | `true` | Lead tracking |
| `NEXT_PUBLIC_FEATURE_DISPATCH` | `true` | Call center tools |
| `NEXT_PUBLIC_FEATURE_SCENARIOS` | `true` | Training scenarios |
| `NEXT_PUBLIC_FEATURE_LEAD_TECH_MANUAL` | `true` | Lead tech guide |
| `NEXT_PUBLIC_FEATURE_KPI` | `true` | KPI dashboard |

## Step 4: Replace Branding Assets

Replace these files in `/public/`:

```
public/
├── images/
│   └── logo-text.png    # Main logo (recommended: 280x80px, transparent PNG)
├── favicon.ico          # Browser tab icon
├── favicon-16x16.png    # Small favicon
├── favicon-32x32.png    # Medium favicon
└── apple-touch-icon.png # iOS home screen icon (180x180px)
```

### Logo Requirements

- **Format:** PNG with transparent background
- **Size:** 280x80px recommended
- **Style:** Works on both light and dark backgrounds

### Favicon Generator

Use [favicon.io](https://favicon.io/) or [realfavicongenerator.net](https://realfavicongenerator.net/) to generate all favicon sizes from a single image.

## Step 5: Set Up Custom Domain

1. In Vercel: Settings > Domains > Add
2. Add customer's domain (e.g., `app.abcjunk.com`)
3. Configure DNS records as instructed
4. Enable HTTPS (automatic)

## Step 6: Create Admin User

1. Customer registers at `/register`
2. In Supabase, update their role:

```sql
UPDATE public.users 
SET role = 'owner' 
WHERE email = 'admin@customer.com';
```

## Step 7: Create Organization

```sql
INSERT INTO public.organizations (id, name, created_at)
VALUES (gen_random_uuid(), 'ABC Junk Removal', now())
RETURNING id;

-- Then link the admin user
UPDATE public.users 
SET organization_id = 'the-org-id-from-above'
WHERE email = 'admin@customer.com';
```

---

## Pricing Model Suggestions

### Per-Seat Licensing
- $X/month per user
- Tiered pricing (1-5 users, 6-15 users, 16+ users)

### Feature-Based Tiers

| Tier | Features | Price |
|------|----------|-------|
| **Starter** | Dashboard, Daily Entry, Settings | $49/mo |
| **Professional** | + Dispatch, Bookings, KPIs | $99/mo |
| **Enterprise** | + Commissions, Training, API | $199/mo |

### Usage-Based Add-ons
- Additional storage
- API access
- Custom integrations
- White-glove onboarding

---

## Support & Maintenance

### What to include in your SaaS offering:

1. **Hosting** - Vercel handles this
2. **Database** - Supabase handles backups
3. **Updates** - Push updates to all customers via main branch
4. **Support** - Tiered support levels

### Update Strategy

```bash
# To push updates to all customer forks:
# 1. Update main branch
# 2. Each customer fork pulls from upstream

# Or use branch strategy:
git checkout customer/abc-junk
git merge main
git push
```

---

## Files to Review/Customize

These files may contain company-specific content that should be reviewed:

- [ ] `app/dashboard/playbook/*` - Call scripts (customize per customer)
- [ ] `app/dashboard/lead-tech-manual/*` - Procedures (customize or remove)
- [ ] `app/dashboard/scenarios/page.tsx` - Training scenarios
- [ ] `docs/CALL_CENTER_PLAYBOOK.md` - Documentation

---

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐
│   Customer A    │     │   Customer B    │
│   Vercel App    │     │   Vercel App    │
└────────┬────────┘     └────────┬────────┘
         │                       │
         ▼                       ▼
┌─────────────────┐     ┌─────────────────┐
│  Supabase A     │     │  Supabase B     │
│  (isolated DB)  │     │  (isolated DB)  │
└─────────────────┘     └─────────────────┘
```

Each customer gets:
- Their own Vercel deployment
- Their own Supabase project (complete data isolation)
- Their own custom domain
- Their own branding

