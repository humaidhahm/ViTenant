# ViTenant — VIT Roommate Finder

A privacy-first anonymous roommate finder web app for VIT students.

## Features

- 🎭 **Anonymous Aliases** — Auto-generated campus aliases (e.g. `VIT_Falcon_27`)
- ✅ **VIT-Only Auth** — Restricted to `@vitstudent.ac.in` emails via magic link
- 🏠 **Room Listings** — Free-text room configuration, bed tracking system
- 📬 **Join Requests** — Send intro messages (max 5/day rate limit)
- 💬 **Anonymous Chat** — 1-to-1 chat with only aliases visible, powered by Pusher
- 🛡️ **Moderation** — Report users, block users, auto-ban after 5 reports
- 🔒 **Private Audit Logs** — IP, user-agent, and action logged privately

## Tech Stack

- **Frontend/Backend**: Next.js 15 (App Router), TypeScript, Tailwind CSS
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth v4 (Email magic link, no passwords)
- **Realtime**: Pusher
- **Deployment**: Vercel-ready

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Set up environment variables

Copy `.env.local` and fill in:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/vitenant"
NEXTAUTH_SECRET="generate with: openssl rand -base64 32"
NEXTAUTH_URL="http://localhost:3000"

EMAIL_SERVER_HOST="smtp.gmail.com"
EMAIL_SERVER_PORT="587"
EMAIL_SERVER_USER="your@gmail.com"
EMAIL_SERVER_PASSWORD="your-app-password"
EMAIL_FROM="noreply@vitenant.app"

PUSHER_APP_ID="..."
PUSHER_KEY="..."
PUSHER_SECRET="..."
PUSHER_CLUSTER="ap2"
NEXT_PUBLIC_PUSHER_KEY="..."
NEXT_PUBLIC_PUSHER_CLUSTER="ap2"
```

### 3. Set up the database

```bash
npm run db:push        # Push schema to your database
npm run db:generate    # Generate Prisma client
```

### 4. Run locally

```bash
npm run dev
```

Visit http://localhost:3000

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page |
| `/login` | Sign in with VIT email |
| `/signup` | Create account |
| `/verify-email` | Email verification notice |
| `/dashboard` | User dashboard |
| `/listings` | Browse room listings |
| `/listings/create` | Post a new listing |
| `/listings/[id]` | Listing detail + join request |
| `/requests` | Manage join requests |
| `/chat` | Conversations list |
| `/chat/[conversationId]` | Chat window |
| `/settings/privacy` | Profile & alias settings |

## Database Schema

- `User` — alias, email (private), profile info
- `Listing` — room config, bed tracking, location
- `JoinRequest` — pending/accepted/rejected requests
- `Conversation` + `Message` — anonymous chat
- `Report` + `Block` — moderation
- `AuditLog` — private security logs
- `JoinRequestRateLimit` — 5 requests/day enforcement

## Deploying to Vercel

1. Push to GitHub
2. Import repo to Vercel
3. Add all environment variables
4. Deploy

## Security

- Domain-restricted signup (VIT only)
- No real names/photos stored publicly
- Rate limiting on join requests  
- Auto-ban system for reported users
- All actions audit-logged with IP
- HTTPS enforced in production
