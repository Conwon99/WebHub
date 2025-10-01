// Supabase configuration
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://aeiyfpwephaxussdlcgb.supabase.co";
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFlaXlmcHdlcGhheHVzc2RsY2diIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTc0MTU4OTIsImV4cCI6MjA3Mjk5MTg5Mn0.WPkTaSUVB0az0aTEcdKsRt3c4Vvg-SfcOoNWtUX_nSM";

// Simple Supabase client using fetch
const supabaseRequest = async (endpoint, options = {}) => {
  const url = `${SUPABASE_URL}/rest/v1/${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      'Prefer': 'return=minimal',
      ...options.headers
    }
  });
  
  if (!response.ok) {
    throw new Error(`Supabase request failed: ${response.status} ${response.statusText}`);
  }
  
  return response;
};

// Valid API keys
const VALID_API_KEYS = [
  'your-api-key',
  'chris-van-api-key',
  'demo-api-key',
  'rc_live_7f9a2b8c4d1e6f3a9b5c2d8e1f4a7b0c'
];

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400'
};

exports.handler = async (event, context) => {
  // Handle preflight requests
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: corsHeaders,
      body: ''
    };
  }

  // Only allow POST requests
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: corsHeaders,
      body: JSON.stringify({ 
        success: false, 
        error: 'Method not allowed' 
      })
    };
  }

  try {
    const data = JSON.parse(event.body);
    
    // Validate request format
    if (!data || !data.websiteId || !data.apiKey || !data.events) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ 
          success: false, 
          error: 'Invalid request format' 
        })
      };
    }

    // Validate API key
    if (!VALID_API_KEYS.includes(data.apiKey)) {
      return {
        statusCode: 401,
        headers: corsHeaders,
        body: JSON.stringify({ 
          success: false, 
          error: 'Invalid API key' 
        })
      };
    }

    // Process events
    let processed = 0;
    const now = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format

    for (const event of data.events) {
      try {
        switch (event.type) {
          case 'visit':
            // Insert visit record
            try {
              await supabaseRequest('visits', {
                method: 'POST',
                body: JSON.stringify({
                  website_id: data.websiteId,
                  session_id: event.sessionId,
                  url: event.url,
                  is_new_visitor: event.visit?.isNewVisitor || false,
                  referrer: event.visit?.referrer || '',
                  user_agent: event.visit?.userAgent || '',
                  timestamp: event.timestamp
                })
              });
              processed++;
            } catch (visitError) {
              console.error('Error inserting visit:', visitError);
            }
            break;

          case 'messenger_click':
            // Insert messenger click record
            try {
              await supabaseRequest('messenger_clicks', {
                method: 'POST',
                body: JSON.stringify({
                  website_id: data.websiteId,
                  session_id: event.sessionId,
                  url: event.url,
                  messenger_type: event.messenger?.type || 'unknown',
                  timestamp: event.timestamp
                })
              });
              processed++;
            } catch (clickError) {
              console.error('Error inserting messenger click:', clickError);
            }
            break;
        }

        // Update daily stats
        const statsUpdate = event.type === 'visit' 
          ? { visits: 1 }
          : event.messenger?.type === 'whatsapp'
            ? { whatsapp_clicks: 1 }
            : { facebook_clicks: 1 };

        try {
          await supabaseRequest('daily_stats', {
            method: 'POST',
            headers: {
              'Prefer': 'resolution=merge-duplicates'
            },
            body: JSON.stringify({
              website_id: data.websiteId,
              date: now,
              ...statsUpdate
            })
          });
        } catch (statsError) {
          console.error('Error updating daily stats:', statsError);
        }

      } catch (eventError) {
        console.error('Error processing event:', eventError);
      }
    }

    return {
      statusCode: 200,
      headers: corsHeaders,
      body: JSON.stringify({
        success: true,
        message: 'Events processed successfully',
        processed: processed
      })
    };

  } catch (error) {
    console.error('Error in tracking endpoint:', error);
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({
        success: false,
        error: 'Internal server error'
      })
    };
  }
};
