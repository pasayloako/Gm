const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware
app.use(helmet({
    contentSecurityPolicy: false, // Allows your frontend styles/scripts
}));
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'https://yourdomain.onrender.com'],
    credentials: true
}));
app.use(express.json());

// Rate limiting to prevent abuse
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
    message: { status: false, error: 'Too many requests, please try again later.' }
});
app.use('/api/', limiter);

// Serve your static files (HTML, CSS, JS)
app.use(express.static(path.join(__dirname, 'public')));

// ============ YOUR SECURE API PROXY ============
const EXTERNAL_API_URL = 'https://pasayloakomego.onrender.com/api/toolbot';

app.get('/api/chat', async (req, res) => {
    const userQuery = req.query.query || req.query.q || '';
    
    if (!userQuery) {
        return res.status(400).json({
            status: false,
            error: 'Missing query parameter',
            example: '/api/chat?query=Hello'
        });
    }

    try {
        // Forward request to the external API (SECURELY from backend)
        const response = await fetch(`${EXTERNAL_API_URL}?query=${encodeURIComponent(userQuery)}`);
        
        if (!response.ok) {
            throw new Error(`External API responded with status ${response.status}`);
        }
        
        const data = await response.json();
        
        // Send back to frontend (you can add your own security headers here)
        res.json({
            status: true,
            response: data.response || data.reply || "I couldn't process that request.",
            operator: data.operator || "JayBohol",
            system: "SECURED SELOV-API",
            timestamp: new Date().toISOString()
        });
        
    } catch (error) {
        console.error('Proxy Error:', error);
        res.status(500).json({
            status: false,
            error: 'AI service temporarily unavailable',
            response: 'Sorry, I\'m having trouble connecting right now. Please try again in a moment.'
        });
    }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// Serve your main HTML file
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`
    ╔════════════════════════════════════════╗
    ║   🔒 SECURE API PROXY RUNNING          ║
    ╠════════════════════════════════════════╣
    ║   Local:    http://localhost:${PORT}     ║
    ║   API:      http://localhost:${PORT}/api/chat?query=hi ║
    ║   Health:   http://localhost:${PORT}/api/health ║
    ╚════════════════════════════════════════╝
    `);
});
