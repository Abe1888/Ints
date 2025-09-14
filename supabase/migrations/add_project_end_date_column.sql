/*
  Add missing columns to project_settings table
  
  This adds:
  - project_end_date (date, nullable)
  - total_days (integer, nullable)
  
  These columns are needed for project timeline management and duration calculations.
*/

-- Add project_end_date column
ALTER TABLE project_settings 
ADD COLUMN IF NOT EXISTS project_end_date DATE;

-- Add total_days column
ALTER TABLE project_settings 
ADD COLUMN IF NOT EXISTS total_days INTEGER;

-- Add comments to describe the columns
COMMENT ON COLUMN project_settings.project_end_date IS 'The planned end date for the project (optional)';
COMMENT ON COLUMN project_settings.total_days IS 'Total number of days from start to end date (calculated)';

-- Update existing records to set total_days if project_end_date is set in the future
-- This is a one-time update that won't affect current data since project_end_date will be NULL
