/**
 * Make.com Webhook Handler
 * 
 * Fires webhooks to Make.com when emails are opened.
 */

const axios = require('axios');

/**
 * Fire webhook to Make.com with tracking data
 * @param {object} data - The tracking data to send
 * @returns {Promise<boolean>} - True if successful, false otherwise
 */
async function fireWebhook(data) {
    const webhookUrl = process.env.MAKE_WEBHOOK_URL;
    const apiKey = process.env.MAKE_WEBHOOK_API_KEY;

    if (!webhookUrl) {
        console.log('⚠ MAKE_WEBHOOK_URL not configured, skipping webhook');
        return false;
    }

    try {
        const payload = {
            recipient_email: data.recipient_email,
            unique_id: data.unique_id,
            open_count: data.open_count,
            first_opened_at: data.first_opened_at,
            last_opened_at: data.last_opened_at,
            timestamp: new Date().toISOString()
        };

        const headers = {
            'Content-Type': 'application/json'
        };

        // Add API key header if configured
        if (apiKey) {
            headers['x-make-apikey'] = apiKey;
        }

        await axios.post(webhookUrl, payload, { headers });
        console.log(`✓ Webhook fired for ${data.recipient_email}`);
        return true;

    } catch (error) {
        console.error('✗ Webhook error:', error.message);
        return false;
    }
}

module.exports = {
    fireWebhook
};
