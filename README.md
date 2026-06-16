# whatsapp-bot-flysan

WhatsApp bot for the Flysan / LanchFlights platform, built on the official **Meta WhatsApp Business Cloud API**.

---

## Tech Stack

- **Node.js** + **TypeScript** (ESM, strict mode)
- **Express 5** — webhook server
- **Axios** — Meta Graph API calls
- **Zod** — environment variable validation

---

## Project Structure

```
src/
├── server.ts                  # Entry point + graceful shutdown
├── app.ts                     # Express app factory
├── config/env.ts              # Zod-validated env vars
├── bot/
│   ├── whatsapp.client.ts     # Axios wrapper for Meta Cloud API
│   └── commands/
│       ├── ping.command.ts
│       └── hello.command.ts
├── modules/webhook/
│   ├── webhook.router.ts      # GET + POST /webhook
│   ├── webhook.controller.ts
│   └── webhook.service.ts
├── errors/AppError.ts
└── middleware/errorHandler.ts
```

---

## How It Works

```
User sends WhatsApp message
        ↓
Meta sends POST to /webhook
        ↓
Server parses message + routes to command
        ↓
Server calls Meta API to send reply
```

---

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Fill in `.env`:

| Variable | Description |
|---|---|
| `WHATSAPP_TOKEN` | Meta access token (App Dashboard → WhatsApp → API Setup) |
| `WHATSAPP_PHONE_NUMBER_ID` | Phone Number ID (same page) |
| `WEBHOOK_VERIFY_TOKEN` | Any string you choose — must match what you enter in Meta webhook config |

### 3. Run locally

```bash
npm run dev
```

### 4. Expose to Meta via ngrok

```bash
ngrok http 3000
```

In **Meta App → WhatsApp → Configuration → Webhooks**:
- Webhook URL: `https://<your-ngrok-id>.ngrok.io/webhook`
- Verify token: your `WEBHOOK_VERIFY_TOKEN`
- Subscribe to the **messages** field

---

## Available Commands

| Command | Response |
|---|---|
| `!ping` | `pong 🏓` |
| `!hello` | Greeting + command list |

---

## Scripts

| Script | Description |
|---|---|
| `npm run dev` | Start with hot reload (tsx watch) |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm start` | Run compiled output |
