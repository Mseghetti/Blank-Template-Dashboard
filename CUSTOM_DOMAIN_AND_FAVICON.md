# Custom Domain & Favicon Setup Guide

## 1. Setting Up a Custom Domain in Vercel (No Code Changes)

### Step 1: Get a Domain Name
- Purchase a domain from a registrar like:
  - Namecheap (namecheap.com)
  - Google Domains (domains.google.com)
  - GoDaddy (godaddy.com)
  - Cloudflare (cloudflare.com) - recommended for better performance

### Step 2: Add Domain to Vercel
1. Go to your Vercel project dashboard: https://vercel.com/dashboard
2. Click on your project
3. Go to **Settings** → **Domains**
4. Click **Add Domain**
5. Enter your domain name (e.g., `twodudesjunk.com` or `app.twodudesjunk.com`)
6. Click **Add**

### Step 3: Configure DNS Records
Vercel will show you the DNS records you need to add. You'll need to add one of these:

**Option A: Root Domain (e.g., twodudesjunk.com)**
- Type: `A`
- Name: `@` (or leave blank)
- Value: `76.76.21.21` (Vercel's IP - they'll show you the exact IP)

**Option B: Subdomain (e.g., app.twodudesjunk.com)**
- Type: `CNAME`
- Name: `app` (or your subdomain name)
- Value: `cname.vercel-dns.com` (Vercel will show you the exact value)

### Step 4: Add DNS Records to Your Domain Registrar
1. Log into your domain registrar (where you bought the domain)
2. Go to DNS Management / DNS Settings
3. Add the DNS record(s) that Vercel provided
4. Save changes

### Step 5: Wait for DNS Propagation
- DNS changes can take 5 minutes to 48 hours to propagate
- Vercel will show the status: "Valid Configuration" when it's ready
- You can check status in Vercel dashboard under Settings → Domains

### Step 6: SSL Certificate (Automatic)
- Vercel automatically provisions SSL certificates for your domain
- Once DNS is configured, SSL will be set up automatically
- Your site will be available at `https://yourdomain.com`

---

## 2. Changing the Favicon (Web Icon)

### Option A: Use Existing Logo (Quick Setup)
If you have a Two Dudes logo image, I can help you convert it to a favicon.

### Option B: Add Your Own Favicon
1. Create or get a favicon file:
   - Format: `.ico` (recommended) or `.png`
   - Size: 32x32 pixels or 16x16 pixels (or multiple sizes)
   - You can use online tools like:
     - https://favicon.io/favicon-converter/
     - https://realfavicongenerator.net/

2. Once you have the favicon file:
   - Place it in the `public/` folder as `favicon.ico`
   - OR place it in the `app/` folder as `favicon.ico` (Next.js 13+ will auto-detect it)

3. The favicon will automatically appear in browser tabs

### Current Status
- Your project currently uses the default Next.js favicon
- You have logo files in `public/images/` that could be used
- I can help you set up the favicon once you provide the icon file or confirm which logo to use

---

## Quick Checklist

- [ ] Purchase domain name
- [ ] Add domain to Vercel project
- [ ] Add DNS records to domain registrar
- [ ] Wait for DNS propagation (check Vercel dashboard)
- [ ] Get/create Two Dudes favicon file
- [ ] Add favicon to project (I can help with this)

---

## Need Help?
- Vercel Domain Docs: https://vercel.com/docs/concepts/projects/domains
- If you have the favicon file ready, let me know and I'll add it to the project!

