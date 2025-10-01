-- Create visits table
CREATE TABLE IF NOT EXISTS visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id VARCHAR(255) NOT NULL,
    session_id VARCHAR(255) NOT NULL,
    url TEXT,
    referrer TEXT,
    is_new_visitor BOOLEAN,
    user_agent TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create messenger_clicks table
CREATE TABLE IF NOT EXISTS messenger_clicks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id VARCHAR(255) NOT NULL,
    session_id VARCHAR(255) NOT NULL,
    messenger_type VARCHAR(20) NOT NULL CHECK (messenger_type IN ('whatsapp', 'facebook')),
    url TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create daily_stats table for aggregated data
CREATE TABLE IF NOT EXISTS daily_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    website_id VARCHAR(255) NOT NULL,
    date DATE NOT NULL,
    visits INTEGER DEFAULT 0,
    whatsapp_clicks INTEGER DEFAULT 0,
    facebook_clicks INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(website_id, date)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_visits_website_date ON visits(website_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_visits_session ON visits(session_id);
CREATE INDEX IF NOT EXISTS idx_messenger_clicks_website_type ON messenger_clicks(website_id, messenger_type);
CREATE INDEX IF NOT EXISTS idx_messenger_clicks_website_date ON messenger_clicks(website_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_daily_stats_website_date ON daily_stats(website_id, date);
CREATE INDEX IF NOT EXISTS idx_daily_stats_date ON daily_stats(date);

-- Create functions to increment daily stats
CREATE OR REPLACE FUNCTION increment_daily_visits(p_website_id VARCHAR, p_date DATE)
RETURNS VOID AS $$
BEGIN
    INSERT INTO daily_stats (website_id, date, visits)
    VALUES (p_website_id, p_date, 1)
    ON CONFLICT (website_id, date)
    DO UPDATE SET 
        visits = daily_stats.visits + 1,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION increment_daily_whatsapp_clicks(p_website_id VARCHAR, p_date DATE)
RETURNS VOID AS $$
BEGIN
    INSERT INTO daily_stats (website_id, date, whatsapp_clicks)
    VALUES (p_website_id, p_date, 1)
    ON CONFLICT (website_id, date)
    DO UPDATE SET 
        whatsapp_clicks = daily_stats.whatsapp_clicks + 1,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION increment_daily_facebook_clicks(p_website_id VARCHAR, p_date DATE)
RETURNS VOID AS $$
BEGIN
    INSERT INTO daily_stats (website_id, date, facebook_clicks)
    VALUES (p_website_id, p_date, 1)
    ON CONFLICT (website_id, date)
    DO UPDATE SET 
        facebook_clicks = daily_stats.facebook_clicks + 1,
        updated_at = NOW();
END;
$$ LANGUAGE plpgsql;

-- Enable Row Level Security (RLS)
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE messenger_clicks ENABLE ROW LEVEL SECURITY;
ALTER TABLE daily_stats ENABLE ROW LEVEL SECURITY;

-- Create policies for RLS (adjust based on your auth requirements)
-- For now, allowing all operations - you may want to restrict based on user_id
CREATE POLICY "Allow all operations on visits" ON visits FOR ALL USING (true);
CREATE POLICY "Allow all operations on messenger_clicks" ON messenger_clicks FOR ALL USING (true);
CREATE POLICY "Allow all operations on daily_stats" ON daily_stats FOR ALL USING (true);

