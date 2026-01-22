# Vercel Setup Guide - Separate Projects (Option 1)

This guide will help you set up separate Vercel projects for Production and Staging.

## Step 1: Production Project (Already Set Up)

Your current Vercel project is your **Production** environment:
- **Project Name**: `two-dudes-os-5` (or your current name)
- **Git Branch**: `main`
- **Environment**: Production (default)
- **URL**: Your production URL

## Step 2: Create Staging Project

### In Vercel Dashboard:

1. **Go to Vercel Dashboard**: https://vercel.com/dashboard
2. **Click "Add New..." → "Project"**
3. **Import Git Repository**:
   - Select your GitHub repository: `Mseghetti/two-dudes-os`
   - Click "Import"

4. **Configure Project**:
   - **Project Name**: `two-dudes-os-staging` (or `two-dudes-os-test`)
   - **Framework Preset**: Next.js (should auto-detect)
   - **Root Directory**: `./` (default)
   - **Build Command**: `npm run build` (default)
   - **Output Directory**: `.next` (default)
   - **Install Command**: `npm install` (default)

5. **Environment Variables**:
   - Click "Environment Variables"
   - Add the following:
     ```
     NEXT_PUBLIC_SUPABASE_URL = (your Supabase URL)
     NEXT_PUBLIC_SUPABASE_ANON_KEY = (your Supabase anon key)
     NEXT_PUBLIC_ENVIRONMENT = staging
     ```
   - **Important**: You can use the same Supabase database for now, or create a separate one later

6. **Git Branch Configuration**:
   - Go to **Settings → Git**
   - Under "Production Branch", you can leave it as `main` (it won't deploy from main)
   - Go to **Settings → Git → Deploy Hooks** or use **Preview Deployments**
   - The staging branch will automatically create preview deployments

7. **Deploy Settings**:
   - Go to **Settings → Git**
   - Under "Production Branch", set to: `staging` (or leave as `main` and use preview deployments)
   - **OR** use Preview Deployments (recommended):
     - Any push to `staging` branch will create a preview deployment
     - You can promote a preview to production later if needed

## Step 3: Configure Branch Deployments

### Recommended: Preview Deployments for Staging

1. In your **staging project** settings:
   - Go to **Settings → Git**
   - Enable "Automatic Preview Deployments"
   - The `staging` branch will create preview deployments automatically

2. **Alternative: Set Production Branch to Staging**
   - In staging project: **Settings → Git → Production Branch**
   - Change from `main` to `staging`
   - Now `staging` branch deploys to the staging project's production URL

## Step 4: Verify Setup

### Production Project:
- ✅ Deploys from `main` branch
- ✅ Production URL (your main domain)
- ✅ Environment: Production

### Staging Project:
- ✅ Deploys from `staging` branch  
- ✅ Staging URL (separate domain)
- ✅ Environment: Staging (via `NEXT_PUBLIC_ENVIRONMENT=staging`)

## Step 5: Workflow

### Testing New Features:
```bash
# Work on staging branch
git checkout staging
# Make changes
git add -A
git commit -m "New feature"
git push origin staging
# → Automatically deploys to staging Vercel project
```

### Deploying to Production:
```bash
# After testing in staging
git checkout main
git merge staging
git push origin main
# → Automatically deploys to production Vercel project
```

## Database Options

### Option A: Same Database (Current Setup)
- Both environments use the same Supabase database
- Test data will appear in production
- **Use with caution** - good for now, but not ideal long-term

### Option B: Separate Databases (Recommended Later)
- Create a new Supabase project for staging
- Update staging Vercel project environment variables:
  - `NEXT_PUBLIC_SUPABASE_URL` = staging Supabase URL
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = staging Supabase key
- Complete data isolation

## Quick Reference

| Environment | Branch | Vercel Project | Database | URL |
|------------|--------|----------------|----------|-----|
| Production | `main` | `two-dudes-os-5` | Production | Production URL |
| Staging | `staging` | `two-dudes-os-staging` | Same (for now) | Staging URL |

## Troubleshooting

- **Staging not deploying?** Check that the branch is set correctly in Vercel project settings
- **Environment variables not working?** Make sure they're set in the correct Vercel project
- **Need to link staging project?** Run `vercel link` in your local repo and select the staging project

