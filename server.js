/**
 * Email Tracking Server
 * 
 * Express server that serves tracking pixels and logs email opens.
 */

require('dotenv').config();

const express = require('express');
const path = require('path');
const { trackEmailOpen } = require('./lib/pocketbase');
const { fireWebhook } = require('./lib/webhook');

const app = express();
const PORT = process.env.PORT || 3000;

// Base64 encoded 1x1 transparent PNG
const TRANSPARENT_PIXEL = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
);

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// CORS for tracking pixel (allow from any email client)
app.use('/track', (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
    next();
});

/**
 * GET /track/:uniqueId
 * 
 * Serves a 1x1 transparent pixel and logs the email open.
 * Format: email@example.com_1737484800000
 */
app.get('/track/:uniqueId', async (req, res) => {
    const { uniqueId } = req.params;

    // Set headers for the tracking pixel
    res.set({
        'Content-Type': 'image/png',
        'Content-Length': TRANSPARENT_PIXEL.length,
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
    });

    try {
        // Extract recipient email from uniqueId (format: email_timestamp)
        const lastUnderscoreIndex = uniqueId.lastIndexOf('_');
        if (lastUnderscoreIndex === -1) {
            console.error('✗ Invalid uniqueId format:', uniqueId);
            return res.send(TRANSPARENT_PIXEL);
        }

        const recipientEmail = uniqueId.substring(0, lastUnderscoreIndex);

        // Track the email open
        const { record, isNew } = await trackEmailOpen(uniqueId, recipientEmail);

        // Fire webhook to Make.com
        await fireWebhook(record);

    } catch (error) {
        console.error('✗ Error tracking email:', error.message);
        // Still return the pixel even if tracking fails
    }

    // Always return the pixel
    res.send(TRANSPARENT_PIXEL);
});

/**
 * GET /health
 * 
 * Health check endpoint for monitoring.
 */
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: new Date().toISOString()
    });
});

/**
 * Start the server
 */
function startServer() {
    app.listen(PORT, () => {
        console.log(`\n🚀 Email Tracking Server running on http://localhost:${PORT}`);
        console.log(`   Health check: http://localhost:${PORT}/health`);
        console.log(`   Track pixel:  http://localhost:${PORT}/track/email@example.com_${Date.now()}\n`);
    });
}

startServer();
