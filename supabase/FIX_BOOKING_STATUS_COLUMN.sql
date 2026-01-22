-- Fix: Add missing booking_status, lead_status, and no_booking_reason columns to calls table
-- Run this in your Supabase SQL Editor

-- Add new columns to calls table
ALTER TABLE public.calls 
ADD COLUMN IF NOT EXISTS lead_status VARCHAR(50) DEFAULT 'Qualified',
ADD COLUMN IF NOT EXISTS booking_status VARCHAR(50) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS no_booking_reason VARCHAR(50) DEFAULT NULL;

-- Create indexes for the new columns
CREATE INDEX IF NOT EXISTS calls_lead_status_idx ON public.calls(lead_status);
CREATE INDEX IF NOT EXISTS calls_booking_status_idx ON public.calls(booking_status);

-- Migrate existing data based on current status (only if columns were just added)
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
WHERE lead_status IS NULL OR (lead_status = 'Qualified' AND booking_status IS NULL);

-- Add comments for documentation
COMMENT ON COLUMN public.calls.lead_status IS 'Lead qualification status: Qualified, Unqualified, Existing Customer, Spam, Other';
COMMENT ON COLUMN public.calls.booking_status IS 'Booking outcome: Yes, No, Follow Up 1-4';
COMMENT ON COLUMN public.calls.no_booking_reason IS 'Reason for no booking (when booking_status = No): Price, Not available, Went to competitor, No Reason';

