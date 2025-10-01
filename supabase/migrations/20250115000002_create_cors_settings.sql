-- Create CORS settings table
CREATE TABLE IF NOT EXISTS cors_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    origin_url TEXT NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT true,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default allowed origins
INSERT INTO cors_settings (origin_url, description) VALUES
('https://chrismanwithvanstaging.netlify.app', 'Chris Van Services - Staging'),
('https://chrisyourmanwithavan.netlify.app', 'Chris Van Services - Production'),
('http://localhost:3000', 'Development - Port 3000'),
('http://localhost:8080', 'Development - Port 8080')
ON CONFLICT (origin_url) DO NOTHING;

-- Enable Row Level Security
ALTER TABLE cors_settings ENABLE ROW LEVEL SECURITY;

-- Create policy for admin access (adjust based on your auth requirements)
CREATE POLICY "Allow admin access to cors_settings" ON cors_settings FOR ALL USING (true);

-- Create function to get active CORS origins
CREATE OR REPLACE FUNCTION get_active_cors_origins()
RETURNS TABLE(origin_url TEXT) AS $$
BEGIN
    RETURN QUERY
    SELECT cs.origin_url
    FROM cors_settings cs
    WHERE cs.is_active = true
    ORDER BY cs.created_at;
END;
$$ LANGUAGE plpgsql;

