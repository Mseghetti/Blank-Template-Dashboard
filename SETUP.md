# Operations Management System - Setup Guide

Welcome! This guide will help you customize this template for your business.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Environment Configuration](#environment-configuration)
3. [Branding Customization](#branding-customization)
4. [Database Setup](#database-setup)
5. [Feature Configuration](#feature-configuration)
6. [Deployment](#deployment)
7. [Troubleshooting](#troubleshooting)

---

## Quick Start

### Prerequisites

- Node.js 18+ installed
- A Supabase account (free tier works great)
- Basic knowledge of environment variables

### Installation Steps

1. **Clone or download this repository**
   ```bash
   git clone <your-repo-url>
   cd operations-management-system
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Then edit `.env` with your values (see [Environment Configuration](#environment-configuration))

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

---

## Environment Configuration

### Required Variables

Open your `.env` file and configure these essential variables:

#### 1. Database & Authentication (Supabase)

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

**How to get these:**
1. Go to [Supabase](https://supabase.com) and create a new project
2. Navigate to Settings → API
3. Copy your Project URL and anon/public key

#### 2. Company Branding

```env
NEXT_PUBLIC_COMPANY_NAME=Your Company Name
NEXT_PUBLIC_COMPANY_SHORT_NAME=YCN
NEXT_PUBLIC_COMPANY_TAGLINE=Operations Management System
NEXT_PUBLIC_SUPPORT_EMAIL=support@yourcompany.com
NEXT_PUBLIC_COMPANY_WEBSITE=https://yourcompany.com
```

**Tips:**
- `COMPANY_NAME`: Your full legal or brand name (e.g., "Acme Junk Removal")
- `COMPANY_SHORT_NAME`: Abbreviated version for mobile (e.g., "Acme")
- `TAGLINE`: Brief description (e.g., "Professional Junk Removal")
- `SUPPORT_EMAIL`: Where users can get help
- `COMPANY_WEBSITE`: Your main website URL

#### 3. App Identity

```env
NEXT_PUBLIC_APP_NAME=Operations Hub
NEXT_PUBLIC_APP_VERSION=1.0.0
```

---

## Branding Customization

### 1. Logo Replacement

Replace the default logo with your own:

1. **Prepare your logo:**
   - Format: PNG with transparent background
   - Recommended size: 280x80px (or similar aspect ratio)
   - Name it: `logo-text.png`

2. **Replace the file:**
   ```bash
   # Place your logo here:
   /public/images/logo-text.png
   ```

3. **Update favicon:**
   - Generate favicons at [favicon.io](https://favicon.io)
   - Replace files in `/public/`:
     - `favicon.ico`
     - `favicon-16x16.png`
     - `favicon-32x32.png`
     - `apple-touch-icon.png`

### 2. Color Scheme

The primary color is configured via environment variable:

```env
NEXT_PUBLIC_PRIMARY_COLOR=emerald
```

**Available colors:**
- `emerald` (default - green)
- `blue`
- `purple`
- `red`
- `orange`
- `teal`
- `indigo`

For advanced color customization, edit `/app/globals.css` and modify the CSS variables.

### 3. Company-Specific Text

Most company-specific text is now dynamically pulled from your `.env` file. However, you may want to customize:

- **Playbook scripts**: Edit files in `/app/dashboard/playbook/sections/`
- **Lead tech manual**: Edit files in `/app/dashboard/lead-tech-manual/components/`

Replace `[COMPANY NAME]` placeholders with your actual company name or keep them as templates for your team to fill in.

---

## Database Setup

### 1. Run Migrations

Your Supabase project needs the database schema. Run the migrations:

1. **Install Supabase CLI:**
   ```bash
   npm install -g supabase
   ```

2. **Link your project:**
   ```bash
   supabase link --project-ref your-project-ref
   ```

3. **Push migrations:**
   ```bash
   supabase db push
   ```

   Alternatively, run each migration file manually in the Supabase SQL Editor:
   - Navigate to SQL Editor in Supabase Dashboard
   - Copy/paste each file from `/supabase/migrations/` in order
   - Execute them one by one

### 2. Set Up Row Level Security (RLS)

The migrations include RLS policies, but verify they're enabled:

1. Go to Supabase Dashboard → Authentication → Policies
2. Ensure policies are active for all tables
3. Test with a non-admin user to verify access controls work

### 3. Create Your First Organization

After running migrations:

1. Register your first user via the app
2. In Supabase Dashboard → Table Editor → `organizations`
3. Create a new organization record
4. In the `profiles` table, update your user's `organization_id` to match
5. Set your user's `role` to `owner` or `admin`

---

## Feature Configuration

Enable or disable features based on your business needs:

```env
NEXT_PUBLIC_FEATURE_COMMISSIONS=true
NEXT_PUBLIC_FEATURE_BOOKINGS=true
NEXT_PUBLIC_FEATURE_DISPATCH=true
NEXT_PUBLIC_FEATURE_SCENARIOS=true
NEXT_PUBLIC_FEATURE_LEAD_TECH_MANUAL=true
NEXT_PUBLIC_FEATURE_KPI=true
```

Set any to `false` to hide that feature from the navigation and UI.

### Feature Descriptions

- **Commissions**: Calculate and track crew pay/commissions
- **Bookings**: Track incoming calls and booking conversions
- **Dispatch**: Call center playbook, follow-ups, and guides
- **Scenarios**: Training scenarios and role-playing exercises
- **Lead Tech Manual**: Field operations manual for crew leaders
- **KPI**: Key performance indicators dashboard

---

## Deployment

### Deploy to Vercel (Recommended)

1. **Push to GitHub:**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Connect to Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Add environment variables from your `.env` file
   - Deploy!

3. **Configure custom domain** (optional):
   - In Vercel project settings → Domains
   - Add your custom domain
   - Update DNS records as instructed

### Deploy to Other Platforms

This is a standard Next.js app and can be deployed to:
- **Netlify**: Similar process to Vercel
- **Railway**: Great for full-stack apps
- **AWS Amplify**: Enterprise option
- **Self-hosted**: Use `npm run build` and `npm start`

---

## Seed Data

### Import Example Data

To populate your system with example data:

1. **Navigate to Dashboard → Import** (if available)
2. **Or manually insert via Supabase:**
   - Go to Table Editor
   - Use the example CSV files in `/data/seed/`
   - Import using Supabase's CSV import feature

### Create Your Own Data

See `/data/examples/DATA_FORMATS.md` for the expected format of CSV imports.

---

## Troubleshooting

### "Invalid API Key" Error

- Double-check your `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- Ensure there are no extra spaces or quotes
- Verify the keys are from the correct Supabase project

### Logo Not Showing

- Clear your browser cache
- Verify the file is at `/public/images/logo-text.png`
- Check the file permissions
- Try adding a cache-busting parameter: `logo-text.png?v=2`

### Users Can't Register

- Check that email confirmations are disabled in Supabase (for testing)
- Go to Authentication → Settings → Enable "Confirm email" (disable for dev)
- Verify the `profiles` table has proper triggers set up

### Database Connection Issues

- Verify your Supabase project is active (not paused)
- Check that RLS policies allow the operations you're trying
- Look at Supabase logs: Dashboard → Logs

### Styling Issues

- Run `npm install` to ensure all dependencies are installed
- Clear `.next` folder: `rm -rf .next`
- Restart dev server: `npm run dev`

---

## Next Steps

1. **Customize playbook content** for your industry
2. **Set up user roles** and permissions
3. **Import your team members**
4. **Configure integrations** (if any)
5. **Train your team** on the system

---

## Support

Need help? 

- Check the main [README.md](./README.md) for more information
- Review the [docs](./docs/) folder for additional guides
- Open an issue on GitHub (if applicable)
- Contact your system administrator

---

## Security Checklist

Before going to production:

- [ ] Change all default passwords
- [ ] Enable email confirmation in Supabase
- [ ] Set up proper RLS policies
- [ ] Enable 2FA for admin accounts
- [ ] Review and restrict API permissions
- [ ] Set up backup procedures
- [ ] Configure error monitoring (e.g., Sentry)
- [ ] Enable HTTPS (automatic on Vercel)
- [ ] Review environment variables (no secrets in code)

---

**Congratulations!** Your operations management system is ready to use. 🎉

