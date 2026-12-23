# Turf Booking Client

Next.js 16 frontend for the Turf Booking platform. Provides authentication (email/password + Google OAuth), turf browsing and booking, dashboards for players/owners/admins, and Stripe payment integration.

## Tech Stack

- **Framework**: Next.js 16 (App Router, Turbopack)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4
- **Auth**: Google OAuth (`@react-oauth/google`), JWT via httpOnly cookie + Bearer fallback in `localStorage`
- **Payments**: Stripe checkout

## Project Structure

```
src/
  app/
    page.tsx                      # Home — turf listing with search/area/sort
    login/page.tsx                # Email login + Google sign-in
    register/page.tsx             # Email registration + Google sign-up
    payment/success/page.tsx      # Stripe payment verification
    turfs/[id]/page.tsx           # Turf detail + booking form
    dashboard/
      player/page.tsx             # Player bookings + pay/cancel
      owner/page.tsx              # Owner turfs + booking management
      admin/page.tsx              # Admin users/turfs/payments
  components/
    Navbar.tsx                    # Top navigation with auth state
  lib/
    auth.ts                       # saveToken, getToken, clearToken, authHeaders
```

## Environment Variables

Copy `.env.local` and set:

| Variable | Description | Example |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | API base URL (not used — fetches are proxied via Next.js rewrites) | — |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Google OAuth client ID | `...apps.googleusercontent.com` |

All API calls are relative (`/api/...`) and proxied through Next.js rewrites to the Render server, making the auth cookie first-party.

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start dev server on `http://localhost:3000` |
| `npm run build` | Production build with Next.js |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

## Authentication Flow

1. User logs in via email/password or Google OAuth.
2. Server sets an httpOnly `token` cookie and returns `token` in the JSON body.
3. Client saves the token to `localStorage` (Bearer fallback) and sends it as `Authorization: Bearer <token>` on every API request via `authHeaders()`.
4. `credentials: "include"` is set on all fetches so the httpOnly cookie is sent cross-origin (and first-party via the Next.js proxy).
5. Logout clears both the server cookie and `localStorage`.

## Demo Accounts

| Email | Role | Password |
|-------|------|----------|
| player@turfbook.test | Player | Test@1234 |
| owner@turfbook.test | Owner | Test@1234 |
| admin@turfbook.test | Admin | Test@1234 |

## Deployment

Deploy on Vercel. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in the Vercel environment variables. The API is proxied through Next.js rewrites to `https://turf-booking-server-9ssv.onrender.com`.

## Live Links
- Client: https://turf-booking-client-one.vercel.app
- Server API: https://turf-booking-server-9ssv.onrender.com
- Server repo: https://github.com/Rashad-Stack/turf-booking-server
Free-tier note: first API request after inactivity may take ~30-60s.

## Token Storage Decision
Server issues one JWT for email/password and Google login, sent as httpOnly cookie and in JSON. Client proxies /api/* through Next.js rewrites to Render, so cookie is first-party; localStorage Bearer copy is fallback for browsers dropping cross-site cookies. Middleware accepts cookie or Bearer, then checks role (401/403). Tradeoff: localStorage weaker against XSS than httpOnly cookie alone; token expires 7 days, logout clears both. One-domain production: httpOnly cookie only.

## One Design Decision
No double-booking: database unique constraint on (turfId, date, startTime) + active-booking check. Racing requests: one succeeds, other gets 409 "slot already booked". Cancelled bookings free slot. Database, not UI, is final guard.

## Payment Note
Stripe test mode. BDT prices sent as same number in USD cents (2400 BDT = $24.00 test charge). Card 4242 4242 4242 4242, any future date/CVC. Booking PAID only after server verifies Checkout session with Stripe.
