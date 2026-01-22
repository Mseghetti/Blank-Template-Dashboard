# Changelog

All notable changes to Two Dudes OS will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.7] - 2024-12-21

### Added
- Daily Entry Audit - New audit section for reviewing and editing all daily entries with filters, search, and CSV export
- Playbook Settings - Editable playbook content for owner/admin to update scripts, pricing, and objection handling on demand

### Changed
- Dispatch coordinator role can now view the playbook in the Dispatch section

---

## [1.0.6] - 2024-12-19

### Added
- Lead Tech Manual - Comprehensive field reference for technicians covering safety, equipment, customer service, and job procedures

---

## [1.0.2] - 2024-12-14

### Added
- **Team Management** - New HR management section (`/dashboard/team`)
  - Team roster with add/edit/remove members
  - Individual hourly wage settings per team member
  - Attendance tracking (present, late, absent, excused, no-call/no-show)
  - HR incidents (warnings, violations, write-ups, suspensions, commendations)
  - Historical performance view per team member (hours, earnings, RPH, recent shifts)
- **Crew Dropdowns in Daily Entry** - Select team members from dropdown (shows their hourly rate)
- **Playbook Access** - Now visible to managers and dispatch (was admin/owner only)

### Changed
- **Import Data** - Moved from main navigation into Settings → Import tab
- **Billing** - Temporarily hidden from navigation (coming soon)
- **Hourly Rate Display** - Fixed to show 2 decimal places (was showing 19.33333...)

### Database
- Added `attendance_records` table with RLS
- Added `hr_incidents` table with RLS  
- Extended `crew_members` with hire_date, emergency contact fields
- Added initial crew: Angelo Privette, Nick Herzog, Jack C

---

## [1.0.1] - 2024-12-14

### Fixed
- **Commission Calculation** - Fixed base pay rate calculation to use per-person RPH instead of crew RPH
  - Previously: A 2-person crew with $187.50 crew RPH showed $41.25/hr commission (22% of $187.50)
  - Now: Correctly divides by crew count first → $93.75 per-person RPH → $20.63/hr commission → Falls back to $22/hr base rate
  - Affects: My Performance page, Daily Entry page, and Commissions page

### Technical
- Updated `my-performance/page.tsx` - Historical KPIs and Recent Shifts now calculate per-person RPH
- Updated `daily-entry/page.tsx` - Crew KPIs now calculate per-person RPH  
- Updated `lib/commission-calculations.ts` - Added shift-level data for accurate crew RPH calculation

---

## [1.0.0] - 2024-12-02

### Added
- **KPI Dashboard** - Real-time revenue per hour, COGS tracking, and average job size
- **Daily Entry** - End-of-day COGS logging for crews
- **KPI Automation** - Database triggers auto-update KPIs on daily entry submit and job completion
- **Scenarios/Training** - Team training scenarios with scoring and leaderboard
- **Bookings** - Lead tracking and follow-up management
- **Crew Management** - Track drivers, helpers, and assignments
- **Trucks** - Fleet management
- **Customers** - Customer database
- **Commissions** - Commission tracking and calculations
- **Multi-tenant** - Organization-based data isolation with RLS

### Infrastructure
- Next.js 13 with App Router
- Supabase for database and auth
- Vercel deployment
- Custom domain support

---

## Version Numbering

- **Major (X.0.0)** - Breaking changes, major feature overhauls
- **Minor (1.X.0)** - New features, enhancements
- **Patch (1.0.X)** - Bug fixes, small improvements


