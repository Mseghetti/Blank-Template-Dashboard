# Operations Management System

A comprehensive, white-label operations management platform built for service businesses. Track jobs, manage teams, monitor KPIs, and streamline your operations—all in one beautiful dashboard.

## 🚀 Features

### Core Operations
- **📊 KPI Dashboard** - Real-time metrics and performance tracking
- **📞 Call Center & Dispatch** - Integrated playbook, call logging, and follow-up management
- **📅 Daily Entry** - Job tracking and daily operations logging
- **✅ Audit System** - Quality control and compliance tracking
- **👥 Team Management** - User roles, permissions, and team coordination

### Financial Management
- **💰 Commission Tracking** - Automated crew pay calculations
- **🎁 Bonus System** - Performance-based incentive tracking
- **📈 Revenue Analytics** - Financial insights and reporting

### Training & Development
- **🎯 Scenarios** - Interactive training exercises and role-playing
- **📖 Lead Tech Manual** - Comprehensive field operations guide
- **📚 Playbook** - Call scripts, procedures, and best practices

### Customer Management
- **📱 Booking Tracking** - Monitor incoming leads and conversion rates
- **🔔 Follow-up System** - Automated reminders and follow-up scheduling
- **📊 Customer Analytics** - Track customer satisfaction and retention

## 🎨 White-Label Ready

This template is designed to be easily customized for any service business:

- ✅ **No hardcoded branding** - All company info via environment variables
- ✅ **Configurable features** - Enable/disable modules as needed
- ✅ **Customizable colors** - Match your brand identity
- ✅ **Flexible data model** - Adapt to your business processes
- ✅ **Clean codebase** - Well-documented and maintainable

## 🛠️ Tech Stack

- **Framework**: Next.js 13 (App Router)
- **Language**: TypeScript
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI + shadcn/ui
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod

## 📦 Quick Start

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd operations-management-system
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

```bash
cp .env.example .env
```

Edit `.env` with your Supabase credentials and branding information.

### 4. Set up the database

Run the migrations in your Supabase project:

```bash
# Option 1: Using Supabase CLI
supabase link --project-ref your-project-ref
supabase db push

# Option 2: Manual import
# Copy SQL files from /supabase/migrations/ to Supabase SQL Editor
```

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📖 Documentation

- **[SETUP.md](./SETUP.md)** - Comprehensive setup and customization guide
- **[Data Formats](./data/examples/DATA_FORMATS.md)** - CSV import specifications
- **[Docs Folder](./docs/)** - Additional guides and documentation

## 🎯 Ideal For

This system is perfect for:

- 🚚 Junk Removal Services
- 🏠 Moving Companies
- 🔧 Home Service Businesses
- 🌳 Landscaping Companies
- 🧹 Cleaning Services
- 📦 Delivery Services
- 🔨 Contracting Businesses
- Any field service operation with crews and customers

## 🔐 Security Features

- Row Level Security (RLS) policies
- Role-based access control (RBAC)
- Secure authentication via Supabase
- Environment-based configuration
- No sensitive data in codebase

## 🎨 Customization

### Branding

All branding is controlled via environment variables:

```env
NEXT_PUBLIC_COMPANY_NAME=Your Company Name
NEXT_PUBLIC_COMPANY_SHORT_NAME=YCN
NEXT_PUBLIC_PRIMARY_COLOR=emerald
```

### Features

Enable/disable features as needed:

```env
NEXT_PUBLIC_FEATURE_COMMISSIONS=true
NEXT_PUBLIC_FEATURE_BOOKINGS=true
NEXT_PUBLIC_FEATURE_DISPATCH=true
NEXT_PUBLIC_FEATURE_SCENARIOS=true
NEXT_PUBLIC_FEATURE_LEAD_TECH_MANUAL=true
NEXT_PUBLIC_FEATURE_KPI=true
```

### Logo & Colors

- Replace `/public/images/logo-text.png` with your logo
- Update favicons in `/public/`
- Customize colors in `/app/globals.css`

## 📱 Responsive Design

Fully responsive and mobile-optimized:
- 📱 Mobile-first design
- 💻 Desktop-optimized layouts
- 📊 Touch-friendly interfaces
- 🎨 Beautiful on all screen sizes

## 🚀 Deployment

### Vercel (Recommended)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

1. Push to GitHub
2. Import to Vercel
3. Add environment variables
4. Deploy!

### Other Platforms

- **Netlify**: Works great with Next.js
- **Railway**: Full-stack deployment
- **AWS Amplify**: Enterprise option
- **Self-hosted**: Use `npm run build` && `npm start`

## 📊 User Roles

Built-in role-based permissions:

- **Owner** - Full system access
- **Admin** - Administrative access
- **Manager** - Team and operations management
- **Dispatch** - Call center and scheduling
- **Truck Crew** - Field operations access
- **Field Service** - Limited field access

## 🔄 Version System

Built-in version tracking:
- Automatic version display in UI
- NPM version commands included
- Change tracking and deployment history

## 🤝 Contributing

This is a template repository. Feel free to:
- Fork and customize for your business
- Submit issues for bugs
- Suggest improvements
- Share your customizations

## 📄 License

This is a commercial template. Please review the license terms before use.

## 🆘 Support

Need help getting started?

1. Read the [SETUP.md](./SETUP.md) guide
2. Check the [docs](./docs/) folder
3. Review example data formats
4. Open an issue (if applicable)

## 🎉 What's Included

### Pages & Features
- ✅ Authentication (login, register, password reset)
- ✅ Dashboard with KPI overview
- ✅ Team management
- ✅ Daily operations entry
- ✅ Call logging and follow-ups
- ✅ Commission calculations
- ✅ Bonus tracking
- ✅ Booking analytics
- ✅ Training scenarios
- ✅ Lead tech manual
- ✅ Dispatch playbook
- ✅ Settings and profile management
- ✅ Audit system

### Components
- ✅ 50+ UI components (shadcn/ui)
- ✅ Reusable operation components
- ✅ Charts and data visualization
- ✅ Forms with validation
- ✅ Modals and dialogs
- ✅ Toast notifications
- ✅ Loading states
- ✅ Empty states

### Database
- ✅ 25+ migration files
- ✅ Complete schema
- ✅ RLS policies
- ✅ Triggers and functions
- ✅ Indexes for performance

## 🌟 Why Choose This Template?

1. **Production-Ready** - Built and tested in real operations
2. **White-Label** - Easy to customize for any brand
3. **Comprehensive** - All features you need, nothing you don't
4. **Modern Stack** - Latest Next.js, TypeScript, Tailwind
5. **Well-Documented** - Clear guides and examples
6. **Secure** - Enterprise-grade security practices
7. **Scalable** - Grows with your business
8. **Beautiful UI** - Professional, modern design

---

**Ready to transform your operations?** Follow the [SETUP.md](./SETUP.md) guide to get started! 🚀
