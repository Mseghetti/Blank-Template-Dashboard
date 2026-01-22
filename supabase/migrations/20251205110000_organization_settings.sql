/*
  # Organization Settings Schema
  
  Adds configurable settings for organizations including:
  - Company information
  - Labor rates
  - Performance targets
  - Commission settings
*/

-- Add settings columns to organizations table
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS address text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS zip_code text,
  ADD COLUMN IF NOT EXISTS website text,
  ADD COLUMN IF NOT EXISTS logo_url text,
  
  -- Labor rates (hourly)
  ADD COLUMN IF NOT EXISTS lead_tech_rate decimal(10,2) NOT NULL DEFAULT 22.00,
  ADD COLUMN IF NOT EXISTS junk_tech_rate decimal(10,2) NOT NULL DEFAULT 18.00,
  
  -- Performance targets
  ADD COLUMN IF NOT EXISTS target_cogs_excellent decimal(5,2) NOT NULL DEFAULT 35.00,
  ADD COLUMN IF NOT EXISTS target_cogs_good decimal(5,2) NOT NULL DEFAULT 40.00,
  ADD COLUMN IF NOT EXISTS target_rph_excellent decimal(10,2) NOT NULL DEFAULT 115.00,
  ADD COLUMN IF NOT EXISTS target_rph_good decimal(10,2) NOT NULL DEFAULT 100.00,
  ADD COLUMN IF NOT EXISTS target_close_rate decimal(5,2) NOT NULL DEFAULT 70.00,
  
  -- Commission settings
  ADD COLUMN IF NOT EXISTS commission_rate decimal(5,2) NOT NULL DEFAULT 22.00,
  ADD COLUMN IF NOT EXISTS commission_type text NOT NULL DEFAULT 'percentage', -- 'percentage' or 'flat'
  
  -- Default shift times
  ADD COLUMN IF NOT EXISTS default_shift_start time NOT NULL DEFAULT '07:30',
  ADD COLUMN IF NOT EXISTS default_shift_end time NOT NULL DEFAULT '15:30',
  
  -- Timezone
  ADD COLUMN IF NOT EXISTS timezone text NOT NULL DEFAULT 'America/New_York',
  
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Add phone and avatar to users table for profile settings
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS phone text,
  ADD COLUMN IF NOT EXISTS avatar_url text,
  ADD COLUMN IF NOT EXISTS notification_email boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS notification_sms boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Update trigger for organizations
CREATE OR REPLACE FUNCTION update_organizations_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_organizations_updated_at ON public.organizations;
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_organizations_timestamp();

-- Update trigger for users
CREATE OR REPLACE FUNCTION update_users_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION update_users_timestamp();

-- Comments for documentation
COMMENT ON COLUMN public.organizations.lead_tech_rate IS 'Hourly rate for lead techs (default $22)';
COMMENT ON COLUMN public.organizations.junk_tech_rate IS 'Hourly rate for junk techs (default $18)';
COMMENT ON COLUMN public.organizations.target_cogs_excellent IS 'COGS % target for excellent rating (default 35%)';
COMMENT ON COLUMN public.organizations.target_cogs_good IS 'COGS % target for good rating (default 40%)';
COMMENT ON COLUMN public.organizations.target_rph_excellent IS 'Revenue per hour target for excellent rating (default $115)';
COMMENT ON COLUMN public.organizations.target_rph_good IS 'Revenue per hour target for good rating (default $100)';
COMMENT ON COLUMN public.organizations.commission_rate IS 'Commission rate percentage (default 22%)';

