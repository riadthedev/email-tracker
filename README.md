# Email Tracking System

A simple email tracking system for cold outreach that tracks when recipients open emails. Uses tracking pixels, stores data in Pocketbase, and integrates with Make.com to update Google Sheets.

## Tech Stack

- **Backend**: Node.js (Express)
- **Database**: Pocketbase
- **Frontend**: HTML/CSS/JavaScript
- **Integration**: Make.com webhooks → Google Sheets

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Environment

Copy the example environment file and configure:

```bash
cp .env.example .env
```

Edit `.env` with your values:

```env
PORT=3000
POCKETBASE_URL=http://localhost:8090
POCKETBASE_ADMIN_EMAIL=admin@example.com
POCKETBASE_ADMIN_PASSWORD=your_secure_password
MAKE_WEBHOOK_URL=https://hook.us1.make.com/your-webhook-url
MAKE_WEBHOOK_API_KEY=your_make_api_key
```

### 3. Set Up Pocketbase

Download Pocketbase from [pocketbase.io](https://pocketbase.io/docs/) and run:

```bash
./pocketbase serve
```

Access admin UI at `http://localhost:8090/_/`

#### Create Collection: `email_opens`

Create a new collection with these fields:

| Field | Type | Required | Unique | Notes |
|-------|------|----------|--------|-------|
| unique_id | Text | ✓ | ✓ | Format: `email@example.com_timestamp` |
| recipient_email | Email | ✓ | | |
| timestamp | Date | ✓ | | Auto-set on creation |
| open_count | Number | ✓ | | Default: 1, increments on each open |
| first_opened_at | Date | ✓ | | Set once on creation |
| last_opened_at | Date | ✓ | | Updated on each open |

#### API Rules for `email_opens`

| Rule | Setting |
|------|---------|
| List/Search | `@request.auth.id != ""` |
| View | `@request.auth.id != ""` |
| Create | (empty - allow public) |
| Update | (empty - allow public) |
| Delete | `@request.auth.id != ""` |

#### Create User Account

You can log in to the frontend using your **Pocketbase Admin (Superuser)** credentials.

### 4. Run the Server

```bash
npm start
```

Visit `http://localhost:3000` to access the pixel generator. Login with your admin email and password.

## Usage

1. Log in with your Pocketbase admin credentials
2. Enter the recipient's email address
3. Click "Generate Tracking Pixel"
4. Copy the generated `<img>` tag
5. Paste into your email (use the HTML editor)
6. When the recipient opens the email:
   - A record is created/updated in Pocketbase (using `email_timestamp` as the ID)
   - A webhook fires to Make.com

## Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Frontend interface |
| `/track/:uniqueId` | GET | Tracking pixel (Public access) |
| `/health` | GET | Health check |

## Deployment (Railway)

1. Push code to GitHub
2. Create new project in Railway
3. Deploy Pocketbase (can use Railway Pocketbase template)
4. Deploy this Node.js app
5. Add environment variables in Railway dashboard
6. Update `POCKETBASE_URL` to Railway deployment URL

## Make.com Integration

Configure your Make.com webhook to expect:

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

The webhook includes `X-API-Key` header for authentication.
