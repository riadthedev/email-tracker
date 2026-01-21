/**
 * Pocketbase Client Setup
 * 
 * Initializes and exports the Pocketbase client for server-side operations.
 * No admin auth needed - tracking endpoint uses public API rules.
 */

const PocketBase = require('pocketbase/cjs');

// Initialize Pocketbase client
const pb = new PocketBase(process.env.POCKETBASE_URL || 'http://127.0.0.1:8090');

/**
 * Get or create an email tracking record
 * @param {string} uniqueId - Format: email@example.com_timestamp
 * @param {string} recipientEmail - The recipient's email address
 * @returns {object} The tracking record
 */
async function trackEmailOpen(uniqueId, recipientEmail) {
  try {
    // Try to find existing record by unique_id field
    const existingRecord = await pb.collection('email_opens')
      .getFirstListItem(`unique_id="${uniqueId}"`);

    // Record exists - increment open count
    const updatedRecord = await pb.collection('email_opens').update(existingRecord.id, {
      open_count: existingRecord.open_count + 1,
      last_opened_at: new Date().toISOString()
    });

    console.log(`✓ Updated tracking for ${recipientEmail} (opens: ${updatedRecord.open_count})`);
    return { record: updatedRecord, isNew: false };

  } catch (error) {
    // Record doesn't exist - create new one
    if (error.status === 404) {
      const now = new Date().toISOString();
      const newRecord = await pb.collection('email_opens').create({
        unique_id: uniqueId,
        recipient_email: recipientEmail,
        timestamp: now,
        open_count: 1,
        first_opened_at: now,
        last_opened_at: now
      });

      console.log(`✓ Created new tracking for ${recipientEmail}`);
      return { record: newRecord, isNew: true };
    }

    // Some other error
    console.error('✗ Pocketbase error:', error.message);
    throw error;
  }
}

module.exports = {
  pb,
  trackEmailOpen
};
