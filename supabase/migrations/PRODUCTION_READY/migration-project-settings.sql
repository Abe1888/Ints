-- Migration to add missing columns to project_settings table
-- This should be run in your Supabase SQL editor

-- Add project_end_date column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'project_settings' 
        AND column_name = 'project_end_date'
    ) THEN
        ALTER TABLE project_settings 
        ADD COLUMN project_end_date DATE;
        
        RAISE NOTICE 'Added project_end_date column to project_settings table';
    ELSE
        RAISE NOTICE 'project_end_date column already exists';
    END IF;
END $$;

-- Add total_days column if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'project_settings' 
        AND column_name = 'total_days'
    ) THEN
        ALTER TABLE project_settings 
        ADD COLUMN total_days INTEGER;
        
        RAISE NOTICE 'Added total_days column to project_settings table';
    ELSE
        RAISE NOTICE 'total_days column already exists';
    END IF;
END $$;

-- Verify the table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'project_settings' 
ORDER BY ordinal_position;

-- Show sample data structure
SELECT * FROM project_settings LIMIT 1;
