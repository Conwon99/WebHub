-- Add website_id column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN website_id TEXT;

-- Add a comment to explain the column
COMMENT ON COLUMN public.profiles.website_id IS 'Website ID used for analytics tracking, should match data-website-id in tracking script';
