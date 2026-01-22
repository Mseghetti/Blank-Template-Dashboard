/**
 * White-Label Configuration
 * 
 * This file centralizes all branding and company-specific configuration.
 * Set these via environment variables for each deployment.
 */

export const CONFIG = {
  // Company Branding
  company: {
    name: process.env.NEXT_PUBLIC_COMPANY_NAME || 'Junk Removal OS',
    shortName: process.env.NEXT_PUBLIC_COMPANY_SHORT_NAME || 'JR OS',
    tagline: process.env.NEXT_PUBLIC_COMPANY_TAGLINE || 'Operations Management System',
    supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@example.com',
    website: process.env.NEXT_PUBLIC_COMPANY_WEBSITE || '',
  },
  
  // App Identity
  app: {
    name: process.env.NEXT_PUBLIC_APP_NAME || 'Operations Hub',
    version: process.env.NEXT_PUBLIC_APP_VERSION || '1.0.5',
  },
  
  // Feature Flags (enable/disable features per customer)
  features: {
    commissions: process.env.NEXT_PUBLIC_FEATURE_COMMISSIONS !== 'false',
    bookings: process.env.NEXT_PUBLIC_FEATURE_BOOKINGS !== 'false',
    dispatch: process.env.NEXT_PUBLIC_FEATURE_DISPATCH !== 'false',
    scenarios: process.env.NEXT_PUBLIC_FEATURE_SCENARIOS !== 'false',
    leadTechManual: process.env.NEXT_PUBLIC_FEATURE_LEAD_TECH_MANUAL !== 'false',
    kpi: process.env.NEXT_PUBLIC_FEATURE_KPI !== 'false',
  },
  
  // Theme (future: allow custom colors per customer)
  theme: {
    primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR || 'emerald',
    // Add more theme options as needed
  },
};

export default CONFIG;

