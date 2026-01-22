# Quick Start Checklist

Use this checklist to set up a new deployment of the Operations Management System.

## ⚡ Prerequisites

- [ ] Node.js 18+ installed
- [ ] Git installed
- [ ] Supabase account created
- [ ] Vercel account (or other hosting) created
- [ ] Your company logo ready (PNG format)
- [ ] Your company branding colors chosen

---

## 📦 Step 1: Clone & Install (5 minutes)

```bash
# Clone the repository
git clone <your-repo-url>
cd operations-management-system

# Install dependencies
npm install
```

- [ ] Repository cloned
- [ ] Dependencies installed successfully

---

## 🗄️ Step 2: Database Setup (10 minutes)

### Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "New Project"
3. Fill in project details
4. Wait for project to be ready (~2 minutes)

- [ ] Supabase project created
- [ ] Project is ready (green status)

### Get API Credentials

1. Go to Settings → API
2. Copy Project URL
3. Copy anon/public key

- [ ] Project URL copied
- [ ] Anon key copied

### Run Migrations

**Option A: Supabase CLI (Recommended)**
```bash
supabase link --project-ref your-project-ref
supabase db push
```

**Option B: Manual**
1. Go to SQL Editor in Supabase Dashboard
2. Copy/paste each file from `/supabase/migrations/` in order
3. Execute them one by one

- [ ] All migrations executed successfully
- [ ] No errors in Supabase logs

---

## ⚙️ Step 3: Environment Configuration (5 minutes)

```bash
# Copy the example file
cp .env.example .env

# Edit with your favorite editor
nano .env  # or code .env, vim .env, etc.
```

### Required Variables

```env
# Database (from Step 2)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Your Company Branding
NEXT_PUBLIC_COMPANY_NAME=Your Company Name
NEXT_PUBLIC_COMPANY_SHORT_NAME=YCN
NEXT_PUBLIC_COMPANY_TAGLINE=Operations Management System
NEXT_PUBLIC_SUPPORT_EMAIL=support@yourcompany.com
NEXT_PUBLIC_COMPANY_WEBSITE=https://yourcompany.com

# App Configuration
NEXT_PUBLIC_APP_NAME=Operations Hub
NEXT_PUBLIC_APP_VERSION=1.0.0
NEXT_PUBLIC_PRIMARY_COLOR=emerald
```

- [ ] `.env` file created
- [ ] All required variables filled in
- [ ] No placeholder values remaining

---

## 🎨 Step 4: Branding (10 minutes)

### Logo

1. Prepare your logo (PNG, transparent background, ~280x80px)
2. Save as `/public/images/logo-text.png`

- [ ] Logo file replaced

### Favicon

1. Generate favicons at [favicon.io](https://favicon.io)
2. Replace files in `/public/`:
   - `favicon.ico`
   - `favicon-16x16.png`
   - `favicon-32x32.png`
   - `apple-touch-icon.png`

- [ ] All favicon files replaced

### Colors (Optional)

Edit `NEXT_PUBLIC_PRIMARY_COLOR` in `.env`:
- `emerald` (green - default)
- `blue`
- `purple`
- `red`
- `orange`

- [ ] Primary color chosen

---

## 🧪 Step 5: Test Locally (5 minutes)

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Test Checklist

- [ ] App loads without errors
- [ ] Your logo appears in header
- [ ] Company name shows correctly
- [ ] Login page displays
- [ ] Can navigate to register page

---

## 👤 Step 6: Create Admin User (5 minutes)

### Register First User

1. Go to `/register` page
2. Fill in your details
3. Click "Create Account"

- [ ] User registered successfully
- [ ] Received confirmation (if email enabled)

### Set Up Organization & Admin Role

In Supabase Dashboard:

1. **Table Editor → organizations**
   - Click "Insert row"
   - name: `Your Company Name`
   - slug: `yourcompany`
   - Click "Save"
   - Copy the generated `id`

2. **Table Editor → profiles**
   - Find your user row
   - Edit the row:
     - organization_id: (paste the org id from step 1)
     - role: `owner`
   - Click "Save"

- [ ] Organization created
- [ ] User linked to organization
- [ ] User role set to `owner`

### Verify Access

1. Log out and log back in
2. You should now see the full dashboard

- [ ] Can access all features
- [ ] Dashboard displays correctly

---

## 🚀 Step 7: Deploy to Production (15 minutes)

### Push to Git

```bash
git init
git add .
git commit -m "Initial deployment for [Company Name]"
git remote add origin <your-repo-url>
git push -u origin main
```

- [ ] Code pushed to Git repository

### Deploy to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "New Project"
3. Import your Git repository
4. Add environment variables (copy from `.env`)
5. Click "Deploy"
6. Wait for deployment (~2-3 minutes)

- [ ] Project imported to Vercel
- [ ] All environment variables added
- [ ] Deployment successful
- [ ] Production URL works

### Configure Custom Domain (Optional)

1. In Vercel project settings → Domains
2. Add your custom domain
3. Update DNS records as instructed
4. Wait for DNS propagation (~5-60 minutes)

- [ ] Custom domain added
- [ ] DNS configured
- [ ] Domain is live

---

## ✅ Step 8: Final Verification (10 minutes)

### Production Testing

Visit your production URL and test:

- [ ] Homepage loads
- [ ] Logo displays correctly
- [ ] Can register new user
- [ ] Can log in
- [ ] Dashboard displays
- [ ] All navigation works
- [ ] Mobile view looks good
- [ ] No console errors

### Security Check

- [ ] `.env` file is NOT in Git
- [ ] No API keys visible in source code
- [ ] RLS policies are active in Supabase
- [ ] Email confirmation enabled (for production)

---

## 📚 Step 9: Customize Content (30+ minutes)

### Playbook Customization

1. Review `/app/dashboard/playbook/sections/`
2. Replace `[COMPANY NAME]` placeholders
3. Add your specific procedures

- [ ] Call scripts customized
- [ ] Follow-up scripts updated
- [ ] Company-specific info added

### Lead Tech Manual

1. Review `/app/dashboard/lead-tech-manual/components/`
2. Update procedures for your business
3. Add your disposal locations, pricing, etc.

- [ ] Manual customized
- [ ] Company procedures added

### Import Seed Data (Optional)

1. Go to Dashboard → Import
2. Upload CSV files
3. Or use example data from `/data/seed/`

- [ ] Initial data imported

---

## 🎉 Step 10: Go Live!

### Team Onboarding

- [ ] Invite team members
- [ ] Assign appropriate roles
- [ ] Train on key features
- [ ] Share login instructions

### Ongoing

- [ ] Set up regular backups
- [ ] Monitor error logs
- [ ] Gather user feedback
- [ ] Plan customizations

---

## 🆘 Troubleshooting

### Common Issues

**"Invalid API Key" Error**
- Double-check Supabase URL and key in `.env`
- Ensure no extra spaces or quotes
- Restart dev server after changing `.env`

**Logo Not Showing**
- Clear browser cache
- Verify file path: `/public/images/logo-text.png`
- Check file permissions

**Can't Register Users**
- Check Supabase logs for errors
- Verify migrations ran successfully
- Ensure RLS policies are set up

**Database Connection Issues**
- Verify Supabase project is active (not paused)
- Check RLS policies allow operations
- Review Supabase logs

---

## 📖 Additional Resources

- [SETUP.md](./SETUP.md) - Comprehensive setup guide
- [README.md](./README.md) - Feature overview
- [docs/](./docs/) - Additional documentation
- [TEMPLATE_CONVERSION_SUMMARY.md](./TEMPLATE_CONVERSION_SUMMARY.md) - What changed

---

## ⏱️ Estimated Total Time

- **Minimum (basic setup)**: 1 hour
- **Recommended (with customization)**: 2-3 hours
- **Full customization**: 4-6 hours

---

**Need Help?** Review the [SETUP.md](./SETUP.md) guide for detailed instructions on each step.

**Ready to go?** Start with Step 1! 🚀

