-- Job Recordings table for storing audio analysis results

CREATE TABLE IF NOT EXISTS public.job_recordings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  daily_entry_id uuid REFERENCES public.daily_entries(id) ON DELETE SET NULL,
  
  -- Recording info
  entry_date date NOT NULL,
  driver text,
  truck_num integer,
  
  -- Analysis results
  transcript text,
  summary text,
  highlights text[], -- Array of positive points
  improvements text[], -- Array of areas to improve
  tips text[], -- Array of pro tips
  customer_interaction text,
  safety_notes text,
  score integer CHECK (score >= 1 AND score <= 10),
  score_reason text,
  
  -- Job context at time of recording
  total_revenue decimal(10,2),
  total_jobs integer,
  hours_worked decimal(6,2),
  
  -- Metadata
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS job_recordings_org_idx ON public.job_recordings (organization_id);
CREATE INDEX IF NOT EXISTS job_recordings_date_idx ON public.job_recordings (entry_date);
CREATE INDEX IF NOT EXISTS job_recordings_driver_idx ON public.job_recordings (driver);
CREATE INDEX IF NOT EXISTS job_recordings_score_idx ON public.job_recordings (score);

-- Enable RLS
ALTER TABLE public.job_recordings ENABLE ROW LEVEL SECURITY;

-- RLS Policies (permissive for now)
DROP POLICY IF EXISTS "job_recordings_access" ON public.job_recordings;
CREATE POLICY "job_recordings_access" ON public.job_recordings
  FOR ALL USING (true) WITH CHECK (true);

