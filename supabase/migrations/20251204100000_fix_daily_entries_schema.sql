/*
  # Fix Daily Entries Schema - Align with application code
  
  Updates the daily_entries table to match the field names used in the application.
*/

-- Drop existing daily_entries table and recreate with correct schema
DROP TABLE IF EXISTS public.daily_entries CASCADE;

CREATE TABLE public.daily_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  entry_date date NOT NULL,
  entered_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  
  -- Truck Information
  truck_num integer NOT NULL DEFAULT 1,
  
  -- Revenue (down to the penny)
  sales_revenue decimal(10,2) NOT NULL DEFAULT 0,
  scrap_revenue decimal(10,2) NOT NULL DEFAULT 0,
  total_revenue decimal(10,2) NOT NULL DEFAULT 0,
  tips decimal(10,2) NOT NULL DEFAULT 0,
  
  -- Job Tracking
  total_jobs integer NOT NULL DEFAULT 0,
  
  -- Crew Information
  driver text,
  junk_tech text,
  driver_hours decimal(5,2) NOT NULL DEFAULT 0,
  helper_hours decimal(5,2) NOT NULL DEFAULT 0,
  
  -- Costs (down to the penny)
  fuel_cost decimal(10,2) NOT NULL DEFAULT 0,
  dump_runs integer NOT NULL DEFAULT 0,
  disposal_fees decimal(10,2) NOT NULL DEFAULT 0,
  
  -- Calculated Fields
  cogs_pct decimal(5,2),
  revenue_per_hour decimal(10,2),
  
  -- Notes
  notes text,
  
  -- Status
  is_submitted boolean NOT NULL DEFAULT false,
  submitted_at timestamptz,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE(organization_id, entry_date, truck_num)
);

-- Indexes
CREATE INDEX IF NOT EXISTS daily_entries_org_date_idx ON public.daily_entries (organization_id, entry_date);
CREATE INDEX IF NOT EXISTS daily_entries_user_idx ON public.daily_entries (entered_by);
CREATE INDEX IF NOT EXISTS daily_entries_driver_idx ON public.daily_entries (driver);

-- Enable RLS
ALTER TABLE public.daily_entries ENABLE ROW LEVEL SECURITY;

-- RLS Policy
DROP POLICY IF EXISTS "daily_entries org access" ON public.daily_entries;
CREATE POLICY "daily_entries org access"
  ON public.daily_entries
  FOR ALL
  USING (
    organization_id IN (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    organization_id IN (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  );

-- Update trigger for updated_at
CREATE OR REPLACE FUNCTION update_daily_entries_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_daily_entries_updated_at ON public.daily_entries;
CREATE TRIGGER update_daily_entries_updated_at
  BEFORE UPDATE ON public.daily_entries
  FOR EACH ROW
  EXECUTE FUNCTION update_daily_entries_timestamp();




