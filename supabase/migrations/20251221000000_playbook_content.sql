/*
  # Playbook Editable Content
  
  Creates a table to store editable playbook content that can be 
  modified by admin/owner users through the UI.
*/

-- Playbook content table
CREATE TABLE IF NOT EXISTS public.playbook_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  section text NOT NULL,  -- e.g., 'quick_reference', 'objections', 'pricing'
  content_key text NOT NULL,  -- e.g., 'minimum_price', 'full_truck_price'
  content_value text NOT NULL,  -- The actual content/value
  content_type text NOT NULL DEFAULT 'text',  -- 'text', 'number', 'html', 'json'
  display_order integer DEFAULT 0,
  is_active boolean DEFAULT true,
  updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  UNIQUE(organization_id, section, content_key)
);

-- Indexes
CREATE INDEX IF NOT EXISTS playbook_content_org_idx ON public.playbook_content (organization_id);
CREATE INDEX IF NOT EXISTS playbook_content_section_idx ON public.playbook_content (organization_id, section);

-- Enable RLS
ALTER TABLE public.playbook_content ENABLE ROW LEVEL SECURITY;

-- RLS Policy - org members can read, admins/owners can write
DROP POLICY IF EXISTS "playbook_content read access" ON public.playbook_content;
CREATE POLICY "playbook_content read access" ON public.playbook_content
  FOR SELECT USING (
    organization_id IN (
      SELECT organization_id FROM public.users WHERE id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "playbook_content write access" ON public.playbook_content;
CREATE POLICY "playbook_content write access" ON public.playbook_content
  FOR ALL USING (
    organization_id IN (
      SELECT organization_id FROM public.users 
      WHERE id = auth.uid() 
      AND role IN ('admin', 'owner')
    )
  );

-- Insert default content for quick reference section
-- These will be the initial values that Matt can edit

-- Note: This uses a function to get the org_id, or you can run manually after setting up
-- For now, we'll create a helper to insert defaults when a new org is created or on first access

