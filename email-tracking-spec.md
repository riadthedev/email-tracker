# Email Tracking System - Technical Specification

## Project Overview
Build a simple email tracking system for cold outreach that tracks when recipients open emails. The system uses tracking pixels, stores data in Pocketbase, and integrates with Make.com to automatically update Google Sheets.

## Tech Stack
- **Backend**: Node.js (Express)
- **Database**: Pocketbase (self-hosted on Railway)
- **Hosting**: Railway
- **Frontend**: Simple HTML/CSS/JavaScript page
- **Integration**: Make.com webhooks → Google Sheets

## System Architecture

### Components
1. **Node.js Express Server** - Serves tracking pixels and handles requests
2. **Pocketbase** - Stores email tracking data
3. **Simple Frontend** - UI to generate tracking pixel tags
4. **Webhook System** - Fires to Make.com when emails are opened

### Data Flow
```
User generates pixel tag → Copy/paste into email → 
Recipient opens email → Pixel loads from server → 
Server logs to Pocketbase → Webhook fires to Make → 
Make updates Google Sheets
```

## Detailed Requirements

### 1. Pocketbase Schema

**IMPORTANT: Schema setup is divided into two sections below**

#### Section 1: Create Collections/Tables

**Collection: `email_opens`**

Create this collection with the following fields:

| Field Name | Type | Required | Unique | Indexed | Default | Notes |
|------------|------|----------|--------|---------|---------|-------|
| unique_id | Text | Yes | Yes | Yes | - | Format: "email@example.com_timestamp" |
| recipient_email | Email | Yes | No | Yes | - | Extracted from unique_id |
| timestamp | Date | Yes | No | No | @now | Auto-set on creation |
| open_count | Number | Yes | No | No | 1 | Increments on each open |
| first_opened_at | Date | Yes | No | No | @now | Set once on creation |
| last_opened_at | Date | Yes | No | No | @now | Updated on each open |
| user_agent | Text | No | No | No | - | Optional browser info |
| ip_address | Text | No | No | No | - | Optional IP tracking |

**Indexes to create:**
- Index on `unique_id` (for fast lookups)
- Index on `recipient_email` (for querying by email)

#### Section 2: API Rules for Collections

**Collection: `email_opens`**

**List/Search Rule:**
```
@request.auth.id != ""
```
(Only authenticated users can list records)

**View Rule:**
```
@request.auth.id != ""
```
(Only authenticated users can view individual records)

**Create Rule:**
```
""
```
(Allow anyone to create - needed for tracking pixel to work publicly)

**Update Rule:**
```
""
```
(Allow anyone to update - needed for incrementing open_count publicly)

**Delete Rule:**
```
@request.auth.id != ""
```
(Only authenticated users can delete)

**Business Logic:**
- If `unique_id` already exists, increment `open_count` and update `last_opened_at`
- If new `unique_id`, create new record with `first_opened_at` = current time
- The tracking endpoint (`/track/:uniqueId`) operates without authentication
- The frontend dashboard requires Pocketbase authentication to view data

### 2. Node.js Express Server

**Required Endpoints:**

#### GET `/track/:uniqueId`
- **Purpose**: Serve 1x1 transparent pixel and log email open
- **Process**:
  1. Extract `uniqueId` from URL params
  2. Extract `recipient_email` from `uniqueId` (format: email_timestamp)
  3. Check if record exists in Pocketbase by `unique_id`
  4. If exists: increment `open_count`, update `last_opened_at`
  5. If new: create record with initial data
  6. Fire webhook to Make.com with tracking data
  7. Return 1x1 transparent PNG image
- **Headers**: 
  - `Content-Type: image/png`
  - `Cache-Control: no-store, no-cache, must-revalidate`
- **Response**: Base64 transparent 1x1 PNG

#### POST `/webhook/make`
- **Purpose**: Internal function to fire webhook to Make.com
- **Authentication**: Uses API key passed in request header
- **Payload**:
```json
{
  "recipient_email": "john@example.com",
  "unique_id": "john@example.com_1737484800000",
  "open_count": 1,
  "first_opened_at": "2026-01-21T14:30:00Z",
  "last_opened_at": "2026-01-21T14:30:00Z",
  "timestamp": "2026-01-21T14:30:00Z"
}
```
- **Request Headers to Make.com**:
```javascript
{
  "Content-Type": "application/json",
  "X-API-Key": process.env.MAKE_WEBHOOK_API_KEY
}
```
- **Make.com Webhook URL**: Store as environment variable `MAKE_WEBHOOK_URL`
- **Make.com API Key**: Store as environment variable `MAKE_WEBHOOK_API_KEY`

#### GET `/` (Frontend)
- **Purpose**: Serve simple HTML page for generating tracking pixels
- **Authentication**: Requires Pocketbase authentication (login only, no signup)
- **User Flow**:
  1. User lands on page → redirected to login if not authenticated
  2. Login with existing Pocketbase credentials (email/password)
  3. After successful auth, show pixel generator interface
- **UI Requirements**:
  - **Login Screen** (shown first if not authenticated):
    - Email input field
    - Password input field
    - "Login" button
    - NO signup option (admin creates users manually in Pocketbase)
    - Error message display for failed login
  - **Authenticated Screen** (shown after login):
    - Input field: Recipient email address
    - Button: "Generate Tracking Pixel"
    - Output: Copyable HTML tag with tracking pixel
    - Display format: 
      ```html
      <img src="https://your-app.railway.app/track/email@example.com_1737484800000" width="1" height="1" style="display:none;" />
      ```
    - Copy button to clipboard
    - Show timestamp in human-readable format
    - Logout button in top-right corner
- **Design Requirements**: 
  - Create a clean, modern, professional design
  - Use good UI/UX principles
  - Responsive design that works on mobile and desktop
  - Pleasant color scheme (suggest using neutral/professional colors)
  - Proper spacing, typography, and visual hierarchy
  - Smooth transitions and feedback (e.g., button hover states, copy success message)
  - Consider using a CSS framework like Tailwind or simple custom CSS
- **Authentication State**: 
  - Store Pocketbase auth token in localStorage
  - Check auth state on page load
  - Redirect to login if token expired or invalid

#### GET `/health`
- **Purpose**: Health check endpoint
- **Response**: `{ "status": "ok", "timestamp": "..." }`

### 3. Frontend Page Specifications

**IMPORTANT: Implement a clean, modern, professional design with good UI/UX**

**File: `public/index.html`**

**Authentication Flow:**
```
User visits page → Check auth status →
  If not authenticated → Show login screen
  If authenticated → Show pixel generator
```

**Login Screen Layout:**
```
┌─────────────────────────────────────┐
│   Email Tracking - Login            │
├─────────────────────────────────────┤
│                                     │
│  Email:                             │
│  [_____________________________]    │
│                                     │
│  Password:                          │
│  [_____________________________]    │
│                                     │
│  [Login]                            │
│                                     │
│  [Error message area]               │
│                                     │
└─────────────────────────────────────┘
```

**Authenticated Screen Layout:**
```
┌─────────────────────────────────────┐
│   Email Tracking Pixel Generator    │
│                          [Logout]   │
├─────────────────────────────────────┤
│                                     │
│  Recipient Email:                   │
│  [_____________________________]    │
│                                     │
│  [Generate Tracking Pixel]          │
│                                     │
│  Generated Tag:                     │
│  ┌───────────────────────────────┐ │
│  │ <img src="..." />             │ │
│  └───────────────────────────────┘ │
│                                     │
│  [Copy to Clipboard]                │
│                                     │
└─────────────────────────────────────┘
```

**Functionality Requirements:**

**Login Screen:**
1. Email and password input fields
2. "Login" button triggers Pocketbase authentication
3. On successful login:
   - Store auth token in localStorage
   - Show pixel generator interface
4. On failed login:
   - Display error message
   - Clear password field
5. NO signup functionality (users created manually by admin)

**Authenticated Screen:**
1. Check auth token on page load
2. If invalid/expired, redirect to login
3. Show logout button in top-right
4. User enters recipient email address
5. Click "Generate" → creates `unique_id` with format `email_timestamp`
6. Display full `<img>` tag with the tracking URL
7. "Copy to Clipboard" button copies the entire tag
8. Show success message when copied
9. Logout button clears auth token and returns to login

**Design Requirements:**
- **Modern and Professional**: Clean layout with good visual hierarchy
- **Responsive**: Works perfectly on mobile, tablet, and desktop
- **Color Scheme**: Use professional colors (blues, grays, or modern neutrals)
- **Typography**: Clear, readable fonts with proper sizing
- **Spacing**: Adequate padding and margins for breathing room
- **Interactive Feedback**: 
  - Button hover states
  - Loading states during login
  - Success/error messages with appropriate styling
  - Smooth transitions
- **Form Design**:
  - Well-styled input fields with proper focus states
  - Clear labels
  - Validation feedback
- **CSS Framework**: Consider using Tailwind CSS or write clean custom CSS
- **Monospace Font**: For the generated tracking tag output

**Pocketbase Authentication Integration:**
```javascript
// Initialize Pocketbase client
const pb = new PocketBase('http://localhost:8090');

// Login function
async function login(email, password) {
  try {
    const authData = await pb.collection('users').authWithPassword(email, password);
    localStorage.setItem('pb_auth', JSON.stringify(authData));
    showPixelGenerator();
  } catch (error) {
    showError('Invalid email or password');
  }
}

// Check auth status
function checkAuth() {
  const authData = localStorage.getItem('pb_auth');
  if (authData && pb.authStore.isValid) {
    showPixelGenerator();
  } else {
    showLogin();
  }
}

// Logout function
function logout() {
  pb.authStore.clear();
  localStorage.removeItem('pb_auth');
  showLogin();
}
```

### 4. Environment Variables

Create `.env` file with:
```
PORT=3000
POCKETBASE_URL=http://localhost:8090
POCKETBASE_ADMIN_EMAIL=admin@example.com
POCKETBASE_ADMIN_PASSWORD=your_secure_password
MAKE_WEBHOOK_URL=https://hook.us1.make.com/your-webhook-url
MAKE_WEBHOOK_API_KEY=your_make_api_key
NODE_ENV=production
```

**Notes:**
- `MAKE_WEBHOOK_API_KEY` is sent in the `X-API-Key` header when firing webhooks to Make.com
- Pocketbase admin credentials are used for server-side operations
- Frontend uses regular user accounts (created manually in Pocketbase admin panel)

### 5. Project Structure

```
email-tracking/
├── package.json
├── .env
├── .gitignore
├── server.js (main Express app)
├── public/
│   ├── index.html (frontend with Pocketbase auth and good design)
│   ├── styles.css (optional - if not using Tailwind CDN)
│   └── pocketbase.umd.js (Pocketbase JavaScript SDK - include from CDN)
├── lib/
│   ├── pocketbase.js (Pocketbase client setup for server)
│   └── webhook.js (Make.com webhook handler with API key)
└── pb_data/ (Pocketbase data directory)
```

**Important Notes:**
- Frontend uses Pocketbase JavaScript SDK via CDN: `https://cdn.jsdelivr.net/npm/pocketbase@latest/dist/pocketbase.umd.js`
- Use Tailwind CSS via CDN or write custom CSS for styling - make it look professional and modern
- Focus on creating a clean, user-friendly interface with good UX

### 6. Implementation Steps

**Step 1: Setup Project**
```bash
npm init -y
npm install express pocketbase dotenv axios
```

**Step 2: Setup Pocketbase**
- Download Pocketbase binary
- Run `./pocketbase serve`
- Access admin UI at `http://localhost:8090/_/`
- Create admin account
- **Section 1: Create Collections/Tables**
  - Create `email_opens` collection with fields as specified above
  - Set up indexes on `unique_id` and `recipient_email`
- **Section 2: Set API Rules**
  - Configure API rules for `email_opens` collection as specified
  - Create rule: Allow public access
  - Update rule: Allow public access
  - List/View/Delete rules: Require authentication
- **Create User Account(s)**
  - In Pocketbase admin, go to "Users" collection
  - Manually create user account(s) for accessing the frontend
  - Use email/password authentication
  - **DO NOT** enable public user registration

**Step 3: Build Express Server**
- Create `server.js` with all endpoints
- Implement tracking pixel logic
- Setup Pocketbase client for server-side operations
- Implement webhook firing with API key header

**Step 4: Build Frontend**
- Create `index.html` with Pocketbase authentication
- Implement login screen (no signup)
- Add pixel generator interface (shown after auth)
- Implement copy to clipboard
- Add logout functionality
- **Design a clean, modern, professional interface**
- Use Tailwind CSS (CDN) or custom CSS for styling
- Ensure responsive design for mobile and desktop
- Add proper hover states, transitions, and user feedback

**Step 5: Deploy to Railway**
- Connect GitHub repo
- Add environment variables (including `MAKE_WEBHOOK_API_KEY`)
- Deploy both Node.js app and Pocketbase
- Set Pocketbase URL in environment to Railway deployment URL

**Step 6: Configure Make.com Webhook**
- In Make.com, create webhook that expects `X-API-Key` header
- Copy webhook URL and API key to Railway environment variables
- Test webhook authentication

**Step 7: Test Complete Workflow**
- Login to frontend with created user credentials
- Generate tracking pixel
- Send test email to yourself
- Open email and verify pixel loads
- Check Pocketbase for new record
- Verify webhook fires to Make with API key
- Confirm Google Sheets updates
- Test multiple opens (verify open_count increments)
- Test logout and re-login

## Key Implementation Details

### Transparent 1x1 Pixel
```javascript
// Base64 encoded transparent 1x1 PNG
const transparentPixel = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);
```

### Unique ID Generation (Frontend)
```javascript
function generateUniqueId(email) {
  const timestamp = Date.now();
  return `${email}_${timestamp}`;
}
```

### Pocketbase Open Count Logic
```javascript
// Check if record exists
const existingRecord = await pb.collection('email_opens')
  .getFirstListItem(`unique_id="${uniqueId}"`);

if (existingRecord) {
  // Increment count
  await pb.collection('email_opens').update(existingRecord.id, {
    open_count: existingRecord.open_count + 1,
    last_opened_at: new Date().toISOString()
  });
} else {
  // Create new record
  await pb.collection('email_opens').create({
    unique_id: uniqueId,
    recipient_email: email,
    open_count: 1,
    first_opened_at: new Date().toISOString(),
    last_opened_at: new Date().toISOString()
  });
}
```

### Make.com Webhook Fire
```javascript
const axios = require('axios');

async function fireWebhook(data) {
  try {
    await axios.post(process.env.MAKE_WEBHOOK_URL, data, {
      headers: { 
        'Content-Type': 'application/json',
        'X-API-Key': process.env.MAKE_WEBHOOK_API_KEY
      }
    });
    console.log('Webhook fired successfully');
  } catch (error) {
    console.error('Webhook error:', error.message);
  }
}
```

## Google Sheets Structure (for Make.com integration)

**Columns:**
1. **Email** - Recipient email address
2. **Company** - Company name (manual entry)
3. **Status** - "Not Sent" / "Sent" / "Opened"
4. **Last Opened** - Timestamp of last open
5. **Open Count** - Number of times opened

**Make.com Workflow:**
1. Trigger: Webhook (receives data from Railway)
2. Action: Search Google Sheets row by email
3. Action: Update row with new status, timestamp, and open count

## Security Considerations

1. **CORS**: Enable CORS for tracking pixel endpoint
2. **Rate Limiting**: Implement basic rate limiting to prevent abuse
3. **Environment Variables**: Never commit `.env` to git
4. **Pocketbase Admin**: Use strong password, consider disabling public access
5. **HTTPS**: Railway provides HTTPS by default

## Testing Checklist

**Authentication Tests:**
- [ ] Access frontend without login → redirected to login screen
- [ ] Login with valid credentials → access granted to pixel generator
- [ ] Login with invalid credentials → error message displayed
- [ ] Auth token persists across page refreshes
- [ ] Logout clears auth and returns to login screen
- [ ] Expired token redirects to login

**Pixel Generation Tests:**
- [ ] Generate tracking pixel from authenticated frontend
- [ ] Copy pixel tag to clipboard
- [ ] Verify unique_id format is correct (email_timestamp)

**Email Tracking Tests:**
- [ ] Paste pixel into Gmail compose
- [ ] Send email to test address
- [ ] Open email and verify pixel loads
- [ ] Check Pocketbase for new record
- [ ] Verify webhook fires to Make with correct API key header
- [ ] Confirm Google Sheets updates with correct data

**Multi-Open Tests:**
- [ ] Open same email multiple times
- [ ] Verify open_count increments correctly
- [ ] Verify last_opened_at updates
- [ ] Verify first_opened_at remains unchanged

**Different Recipients Tests:**
- [ ] Test with different email addresses
- [ ] Verify each gets unique tracking ID
- [ ] Verify data is stored separately in Pocketbase

## Future Enhancements (Not in MVP)

- Dashboard to view all tracked emails
- Link click tracking
- Email client detection
- Geographic tracking
- Batch pixel generation (CSV upload)
- Chrome extension for auto-injection
- Analytics and reporting

## Expected Deliverables

1. Working Node.js Express server
2. Pocketbase setup with schema
3. Simple frontend for pixel generation
4. Webhook integration with Make.com
5. Documentation for Railway deployment
6. `.env.example` file with required variables
7. Basic error handling and logging

## Notes for AI Coding Agent

- Keep code simple and well-commented
- Use async/await for all Pocketbase operations
- Include error handling for all external calls (especially auth)
- Add console.log statements for debugging
- Follow REST conventions for endpoints
- Use ES6+ syntax
- Include a README.md with setup instructions
- **Create a professional, modern, clean design for the frontend**
- **Use good UI/UX principles - the interface should look polished and be easy to use**
- Consider using Tailwind CSS via CDN for quick, responsive styling
- **DO NOT implement signup functionality - users are created manually by admin**
- Store Pocketbase auth token in localStorage for persistence
- Check auth status on every page load
- Clear auth state completely on logout
- Send Make.com API key in `X-API-Key` header for all webhook requests
- Pocketbase API rules allow public create/update for tracking endpoint, but require auth for viewing data
- Add smooth transitions, proper spacing, and good visual hierarchy
- Ensure all interactive elements (buttons, inputs) have proper hover and focus states
