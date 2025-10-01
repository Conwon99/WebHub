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

// API key validation
function isValidApiKey(apiKey) {
  return VALID_API_KEYS.includes(apiKey);
}

// Tracking endpoint
app.post('/api/track', (req, res) => {
  console.log('📊 Received tracking data:', req.body);
  
  const { websiteId, apiKey, events } = req.body;
  
  // Validate API key
  if (!isValidApiKey(apiKey)) {
    return res.status(401).json({ 
      success: false, 
      message: 'Invalid API key' 
    });
  }
  
  // Validate request format
  if (!websiteId || !events || !Array.isArray(events)) {
    return res.status(400).json({ 
      success: false, 
      message: 'Invalid request format' 
    });
  }
  
  // Process events
  let processed = 0;
  events.forEach(event => {
    switch (event.type) {
      case 'visit':
        console.log(`👁️  Visit from ${event.visit?.referrer || 'direct'}`);
        processed++;
        break;
      case 'messenger_click':
        if (event.messenger?.type === 'whatsapp') {
          console.log('📱 WhatsApp click tracked');
        } else if (event.messenger?.type === 'facebook') {
          console.log('💬 Facebook Messenger click tracked');
        }
        processed++;
        break;
      default:
        console.log(`❓ Unknown event type: ${event.type}`);
    }
  });
  
  res.json({ 
    success: true, 
    processed: processed,
    timestamp: new Date().toISOString()
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    message: 'RevuCapture API is running'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 RevuCapture API server running on port ${PORT}`);
  console.log(`📡 Tracking endpoint: http://localhost:${PORT}/api/track`);
  console.log(`🏥 Health check: http://localhost:${PORT}/api/health`);
});

