/*
  # Call Intake Logging Module
  
  Creates tables for tracking phone call interactions with customers.
  Includes audit trail for all changes.

  Tables:
  - calls: Main call log entries
  - call_audit: Audit trail for all changes to calls
  
  Features:
  - Multi-tenant via organization_id
  - Optional customer linking via customer_id
  - Full audit trail
  - Soft delete support
  - Tags as array
  - RLS policies for access control
*/

-- Create calls table
CREATE TABLE IF NOT EXISTS public.calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.customers(id) ON DELETE SET NULL,
  caller_name TEXT,
  phone VARCHAR(32),
  call_timestamp TIMESTAMPTZ DEFAULT now(),
  call_type VARCHAR(50),  -- 'Phone Call', 'Booking Request', 'Text', 'Email', 'Referral'
  source VARCHAR(50),     -- 'Website', 'Manual', 'Referral', 'Google', 'Yelp'
  assigned_to UUID REFERENCES public.users(id) ON DELETE SET NULL,
  status VARCHAR(50) DEFAULT 'Pending',  -- 'Pending', 'Qualified', 'Unqualified', 'Booked', 'Canceled', 'No Answer'
  outcome TEXT,           -- Short outcome / notes
  notes TEXT,             -- Detailed notes
  followup_at TIMESTAMPTZ,
  tags TEXT[],            -- Array of tags like ['priority', 'commercial', 'repeat']
  created_by UUID NOT NULL REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by UUID REFERENCES public.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_deleted BOOLEAN DEFAULT FALSE
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS calls_org_idx ON public.calls(organization_id);
CREATE INDEX IF NOT EXISTS calls_timestamp_idx ON public.calls(call_timestamp DESC);
CREATE INDEX IF NOT EXISTS calls_phone_idx ON public.calls(phone);
CREATE INDEX IF NOT EXISTS calls_status_idx ON public.calls(status);
CREATE INDEX IF NOT EXISTS calls_assigned_idx ON public.calls(assigned_to);
CREATE INDEX IF NOT EXISTS calls_followup_idx ON public.calls(followup_at) WHERE followup_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS calls_customer_idx ON public.calls(customer_id) WHERE customer_id IS NOT NULL;

-- Create call_audit table for tracking all changes
CREATE TABLE IF NOT EXISTS public.call_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID NOT NULL REFERENCES public.calls(id) ON DELETE CASCADE,
  action VARCHAR(20) NOT NULL,  -- 'create', 'update', 'delete', 'restore'
  user_id UUID NOT NULL REFERENCES public.users(id),
  changes JSONB,                -- Stores the changed fields and their old/new values
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS call_audit_call_idx ON public.call_audit(call_id);
CREATE INDEX IF NOT EXISTS call_audit_user_idx ON public.call_audit(user_id);
CREATE INDEX IF NOT EXISTS call_audit_created_idx ON public.call_audit(created_at DESC);

-- Enable RLS
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_audit ENABLE ROW LEVEL SECURITY;

-- RLS Policies for calls table
DROP POLICY IF EXISTS "members read calls" ON public.calls;
CREATE POLICY "members read calls"
  ON public.calls
  FOR SELECT
  USING (
    organization_id = (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "members create calls" ON public.calls;
CREATE POLICY "members create calls"
  ON public.calls
  FOR INSERT
  WITH CHECK (
    organization_id = (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "members update calls" ON public.calls;
CREATE POLICY "members update calls"
  ON public.calls
  FOR UPDATE
  USING (
    organization_id = (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    organization_id = (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  );

-- Only admin/manager can delete (soft delete via is_deleted flag)
DROP POLICY IF EXISTS "managers delete calls" ON public.calls;
CREATE POLICY "managers delete calls"
  ON public.calls
  FOR DELETE
  USING (
    organization_id = (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
    AND (
      SELECT role FROM public.users WHERE id = auth.uid()
    ) IN ('admin', 'owner', 'manager')
  );

-- RLS Policies for call_audit table
DROP POLICY IF EXISTS "members read call_audit" ON public.call_audit;
CREATE POLICY "members read call_audit"
  ON public.call_audit
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.calls c
      WHERE c.id = call_audit.call_id
      AND c.organization_id = (
        SELECT organization_id FROM public.users WHERE id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "members create call_audit" ON public.call_audit;
CREATE POLICY "members create call_audit"
  ON public.call_audit
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.calls c
      WHERE c.id = call_audit.call_id
      AND c.organization_id = (
        SELECT organization_id FROM public.users WHERE id = auth.uid()
      )
    )
  );

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_calls_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for automatic updated_at
DROP TRIGGER IF EXISTS calls_updated_at ON public.calls;
CREATE TRIGGER calls_updated_at
  BEFORE UPDATE ON public.calls
  FOR EACH ROW
  EXECUTE FUNCTION public.update_calls_updated_at();

-- Add comments for documentation
COMMENT ON TABLE public.calls IS 'Phone call intake log for tracking all customer interactions';
COMMENT ON TABLE public.call_audit IS 'Audit trail for all changes to call records';
COMMENT ON COLUMN public.calls.call_type IS 'Type of call: Phone Call, Booking Request, Text, Email, Referral';
COMMENT ON COLUMN public.calls.source IS 'Source of the call: Website, Manual, Referral, Google, Yelp';
COMMENT ON COLUMN public.calls.status IS 'Call status: Pending, Qualified, Unqualified, Booked, Canceled, No Answer';
COMMENT ON COLUMN public.calls.tags IS 'Array of tags for categorization';
COMMENT ON COLUMN public.calls.is_deleted IS 'Soft delete flag for GDPR compliance';
