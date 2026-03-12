# Often - PRD & Implementation Notes

## Problem Statement
Build "Often" — a mutual-intent dating app that solves one problem:
"I like someone I see often at a specific place. I want to know if they like me back — safely."

Supported locations (MVP): Offices, Gyms, Colleges

## Core Principles
- Consent over growth
- Safety over engagement
- Privacy over virality
- Calm over dopamine
- Trust over speed

## User Personas
1. **Women (Safe Zone)**: Browse profiles, like anonymously, control if/when chat opens. Always free.
2. **Men (Patient Zone)**: Create profile, verify location, wait to be liked. Accept/decline matches. Pay to view matches (deferred).

## Architecture
- **Frontend**: React (mobile-first, max-width 480px), Framer Motion animations
- **Backend**: FastAPI + MongoDB
- **Auth**: JWT (30-day expiry), Email+Password + Phone OTP
- **AI**: OpenAI GPT-4o vision for face verification (Emergent LLM Key)

## Key Files

### Backend
- `server.py` — Main FastAPI app
- `database.py` — MongoDB connection
- `auth.py` — Auth routes (signup, login, OTP)
- `profiles.py` — Profile + verification routes
- `social.py` — Browse, likes, matches, chat

### Frontend
- `App.js` — Routing with auth-aware redirects
- `contexts/AuthContext.js` — Global auth state
- `pages/Onboarding.js` — 3-screen intro
- `pages/Auth.js` — Signup/login (email+phone)
- `pages/VerifyLocation.js` — Location verification wizard
- `pages/FaceVerify.js` — Selfie vs profile photo AI comparison
- `pages/CreateProfile.js` — Photos + age range + bio prompt
- `pages/Browse.js` — Women only: profile cards + like
- `pages/Waiting.js` — Men: status + pending match accept/decline
- `pages/Matches.js` — Active + pending matches list
- `pages/Chat.js` — Consent-first messaging (women message first)
- `pages/Settings.js` — Profile info, verification status, logout

## Setup Steps (User Flow)
1. Onboarding (3 screens) → Auth (signup/login)
2. Location verification (email domain + optional GPS) → setup_step: "profile"
3. Profile creation (photos + age range + bio) → setup_step: "face"
4. Face verification (selfie vs profile photo via GPT-4o) → setup_step: "complete"
5. Women → /browse, Men → /waiting

## Matching Logic
- Woman likes man → Match created (status: "pending")
- Man sees match on /waiting → Accept or Decline
- On accept → status: "active"  
- Chat opens. Women message first. Men can only reply.

## What's Implemented (2025-02)
- [x] Full onboarding UI (3 screens with framer-motion)
- [x] Email + password signup/login
- [x] Phone OTP signup/login (OTP returned in dev_otp for testing)
- [x] Location verification (email domain validation + GPS)
- [x] Profile creation (photo upload, age range, bio prompt)
- [x] Face verification (GPT-4o vision comparison)
- [x] Women's browse view (profile cards, detail sheet, like)
- [x] Men's waiting view (live stats, pending match accept/decline)
- [x] Matches list (active + pending)
- [x] Chat (consent-first, women message first, real-time polling)
- [x] Report + unmatch from chat
- [x] Settings page (verification status, logout)
- [x] Safety: shadow ban after 3 reports
- [x] Dark theme (Deep Indigo + Warm Ivory + Muted Rose)

## Security Features
- Location domain matching (office/college: email domain, gym: gym name)
- Face verification using AI vision
- One account per email/phone
- No last names, no exact ages, no searchable profiles
- Shadow ban on 3+ reports
- Men cannot browse or message first

## Environment Variables
- Backend: MONGO_URL, DB_NAME, JWT_SECRET, EMERGENT_LLM_KEY, CORS_ORIGINS
- Frontend: REACT_APP_BACKEND_URL

## Prioritized Backlog

### P0 (Critical for production)
- [ ] Real SMS/Email OTP delivery (Twilio/SendGrid)
- [ ] Payments for men (Stripe — view matches, start chat)
- [ ] Push notifications for matches/messages
- [ ] Image upload to S3/CDN (currently base64 in MongoDB)

### P1 (High value)
- [ ] Gym QR code / membership verification
- [ ] Periodic silent re-verification
- [ ] Profile deactivation (when leaving organization)
- [ ] Blocking users (not just unmatching)
- [ ] Read receipts in chat
- [ ] Multiple location support

### P2 (Nice to have)
- [ ] Admin moderation dashboard
- [ ] Enhanced face verification (dedicated service)
- [ ] Screenshot prevention (platform-level)
- [ ] Push notifications
- [ ] Profile visibility settings (pause/resume)
