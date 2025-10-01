const express = require('express');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 3001;

// CORS configuration
const corsOptions = {
  origin: [
    'https://revucapturestaging.netlify.app',
    'https://chrismanwithvanstaging.netlify.app',
    'https://chrisyourmanwithavan.netlify.app',
    'http://localhost:3000',
    'http://localhost:8080'
  ],
  credentials: true,
  methods: ['POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};

app.use(cors(corsOptions));
app.use(express.json());

// Valid API keys
const VALID_API_KEYS = [
  'your-api-key',
  'chris-van-api-key',
  'demo-api-key',
  'rc_live_7f9a2b8c4d1e6f3a9b5c2d8e1f4a7b0c'
];

// API endpoint
app.post('/api/track', (req, res) => {
  try {
    const { websiteId, apiKey, events } = req.body;

    // Validate request format
    if (!websiteId || !apiKey || !events) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid request format' 
      });
    }

    // Validate API key
    if (!VALID_API_KEYS.includes(apiKey)) {
      return res.status(401).json({ 
        success: false, 
        error: 'Invalid API key' 
      });
    }

    // Log the events (in production, you'd save to database)
    console.log('Tracking events received:', {
      websiteId,
      apiKey,
      eventCount: events.length,
      timestamp: new Date().toISOString()
    });

    // Process events
    let processed = 0;
    events.forEach(event => {
      switch (event.type) {
        case 'visit':
          console.log('Visit tracked:', {
            url: event.url,
            isNewVisitor: event.visit?.isNewVisitor,
            referrer: event.visit?.referrer
          });
          processed++;
          break;
        case 'messenger_click':
          console.log('Messenger click tracked:', {
            type: event.messenger?.type,
            url: event.url
          });
          processed++;
          break;
        default:
          console.log('Unknown event type:', event.type);
      }
    });

    res.json({
      success: true,
      message: 'Events processed successfully',
      processed: processed
    });

  } catch (error) {
    console.error('Error in tracking endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`Tracking API server running on port ${PORT}`);
  console.log(`CORS enabled for origins:`, corsOptions.origin);
});
