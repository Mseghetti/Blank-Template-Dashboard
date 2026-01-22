/*
  # Call Status Enhancement
  
  Adds separate Lead Status and Booking Status tracking for calls.
  
  Changes:
  - Add lead_status column (Qualified, Unqualified, Existing Customer, Spam, Other)
  - Add booking_status column (Yes, No, Follow Up 1-4)
  - Add no_booking_reason column (Price, Not available, Went to competitor, No Reason)
  
  Migration strategy:
  - Keep existing 'status' column for backwards compatibility during transition
  - New columns default to sensible values
  - Existing data is migrated based on current status values
*/

-- Add new columns to calls table
ALTER TABLE public.calls 
ADD COLUMN IF NOT EXISTS lead_status VARCHAR(50) DEFAULT 'Qualified',
ADD COLUMN IF NOT EXISTS booking_status VARCHAR(50) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS no_booking_reason VARCHAR(50) DEFAULT NULL;

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS calls_lead_status_idx ON public.calls(lead_status);
CREATE INDEX IF NOT EXISTS calls_booking_status_idx ON public.calls(booking_status);

-- Migrate existing data based on current status
-- Map old statuses to new lead_status and booking_status
UPDATE public.calls
SET 
  lead_status = CASE 
    WHEN status = 'Qualified' THEN 'Qualified'
    WHEN status = 'Unqualified' THEN 'Unqualified'
    WHEN status = 'Booked' THEN 'Qualified'
    WHEN status = 'Pending' THEN 'Qualified'
    WHEN status = 'No Answer' THEN 'Other'
    WHEN status = 'Canceled' THEN 'Other'
    ELSE 'Qualified'
  END,
  booking_status = CASE 
    WHEN status = 'Booked' THEN 'Yes'
    WHEN status = 'Canceled' THEN 'No'
    WHEN status = 'Pending' THEN NULL
    ELSE NULL
  END
WHERE lead_status IS NULL OR lead_status = 'Qualified';

-- Add comments for documentation
COMMENT ON COLUMN public.calls.lead_status IS 'Lead qualification status: Qualified, Unqualified, Existing Customer, Spam, Other';
COMMENT ON COLUMN public.calls.booking_status IS 'Booking outcome: Yes, No, Follow Up 1-4';
COMMENT ON COLUMN public.calls.no_booking_reason IS 'Reason for no booking (when booking_status = No): Price, Not available, Went to competitor, No Reason';

