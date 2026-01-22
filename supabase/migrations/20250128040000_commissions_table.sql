/*
  # Commissions Table
  
  Creates a simplified commissions table for tracking crew pay.
*/

-- Create commissions table if it doesn't exist
CREATE TABLE IF NOT EXISTS public.commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  crew_member_id text NOT NULL, -- Using text to match driver/junk_tech names
  period_start date NOT NULL,
  period_end date NOT NULL,
  period_type text DEFAULT 'weekly',
  base_amount decimal(10,2) NOT NULL DEFAULT 0,
  commission_rate decimal(5,2) NOT NULL DEFAULT 0,
  commission_amount decimal(10,2) NOT NULL DEFAULT 0,
  commission_type text DEFAULT 'revenue_percentage',
  status text NOT NULL DEFAULT 'pending', -- pending, approved, paid, cancelled
  approved_at timestamptz,
  approved_by uuid REFERENCES public.users(id),
  paid_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS commissions_org_idx ON public.commissions (organization_id);
CREATE INDEX IF NOT EXISTS commissions_crew_idx ON public.commissions (crew_member_id);
CREATE INDEX IF NOT EXISTS commissions_period_idx ON public.commissions (period_start, period_end);
CREATE INDEX IF NOT EXISTS commissions_status_idx ON public.commissions (status);

-- Enable RLS
ALTER TABLE public.commissions ENABLE ROW LEVEL SECURITY;

-- RLS Policy (permissive for now)
DROP POLICY IF EXISTS "commissions access" ON public.commissions;
CREATE POLICY "commissions access" ON public.commissions
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Update trigger
DROP TRIGGER IF EXISTS update_commissions_updated_at ON public.commissions;
CREATE TRIGGER update_commissions_updated_at
  BEFORE UPDATE ON public.commissions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

