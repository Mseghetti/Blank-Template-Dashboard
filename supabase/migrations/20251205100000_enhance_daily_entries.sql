/*
  # Enhance Daily Entries with Matt's Features
  
  Adds new fields for:
  - Shift time tracking (auto-calculate hours)
  - Estimate tracking (went to, closed, pre-quoted)
  - Support for multiple crew members
  - Hourly wage calculation
*/

-- Add new columns to daily_entries
ALTER TABLE public.daily_entries
  ADD COLUMN IF NOT EXISTS shift_start_time time DEFAULT '07:30',
  ADD COLUMN IF NOT EXISTS shift_end_time time DEFAULT '15:30',
  ADD COLUMN IF NOT EXISTS estimates_went_to integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS estimates_closed integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS pre_quoted_jobs integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS lead_tech_count integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS junk_tech_count integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS hourly_wage_earned decimal(10,2);

-- Add comments for documentation
COMMENT ON COLUMN public.daily_entries.shift_start_time IS 'Shift start time for auto-calculating hours';
COMMENT ON COLUMN public.daily_entries.shift_end_time IS 'Shift end time for auto-calculating hours';
COMMENT ON COLUMN public.daily_entries.estimates_went_to IS 'Number of estimates visited (excluding estimate-only jobs)';
COMMENT ON COLUMN public.daily_entries.estimates_closed IS 'Number of estimates closed/converted';
COMMENT ON COLUMN public.daily_entries.pre_quoted_jobs IS 'Number of pre-quoted jobs completed';
COMMENT ON COLUMN public.daily_entries.lead_tech_count IS 'Number of lead techs on the shift';
COMMENT ON COLUMN public.daily_entries.junk_tech_count IS 'Number of junk techs on the shift';
COMMENT ON COLUMN public.daily_entries.hourly_wage_earned IS '22% of revenue per hour calculation';
COMMENT ON COLUMN public.daily_entries.driver IS 'Comma-separated list of lead tech names';
COMMENT ON COLUMN public.daily_entries.junk_tech IS 'Comma-separated list of junk tech names';


