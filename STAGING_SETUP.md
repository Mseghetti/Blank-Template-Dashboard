# Staging/Test Environment Setup

This document explains how to use the staging and production environments.

## Branch Strategy

- **`main`** - Production branch (live, customer-facing)
- **`staging`** - Test/Staging branch (for testing new features before production)

## Environment Variables

### Production (main branch)
- Set `NEXT_PUBLIC_ENVIRONMENT=production` in Vercel (or leave unset, defaults to production)

### Staging (staging branch)
- Set `NEXT_PUBLIC_ENVIRONMENT=staging` in Vercel

## Deployment

### Production Deployment
1. Merge tested changes from `staging` to `main`
2. Push to `main` branch
3. Vercel will automatically deploy to production

### Staging Deployment
1. Work on `staging` branch
2. Push to `staging` branch
3. Vercel will automatically deploy to staging (if configured)

## Setting Up Vercel Environments

### Option 1: Separate Vercel Projects (Recommended)
1. Create a new Vercel project for staging
2. Connect it to the same GitHub repo
3. Set production branch to `main`
4. Set preview/staging branch to `staging`
5. Configure environment variables separately for each project

### Option 2: Single Project with Branch Deployments
1. In Vercel project settings, configure:
   - Production Branch: `main`
   - Preview Branches: `staging`
2. Set environment variables per branch:
   - Production: `NEXT_PUBLIC_ENVIRONMENT=production`
   - Staging: `NEXT_PUBLIC_ENVIRONMENT=staging`

## Visual Indicators

- **Production**: Shows version as "v1.0.0" in green
- **Staging**: Shows version as "v1.0.0 (STAGING)" in amber with "TEST ENVIRONMENT" badge

## Workflow

1. **Development**: Make changes on `staging` branch
2. **Testing**: Test changes in staging environment
3. **Production**: Once tested, merge `staging` → `main`
4. **Deploy**: Production automatically deploys from `main`

## Database Considerations

- **Option A**: Use the same Supabase database (recommended for now)
  - Both environments point to the same database
  - Test data will appear in production (be careful!)
  
- **Option B**: Separate Supabase projects (recommended for full separation)
  - Create a separate Supabase project for staging
  - Update `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for staging
  - Complete data isolation between environments

## Current Setup

- **Production**: `main` branch → Production deployment
- **Staging**: `staging` branch → Staging/Preview deployment

