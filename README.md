# FoodSeva — Surplus food, shared nearby

A community web app where homes, restaurants and events post surplus cooked food and anyone nearby can find and collect it. Non-commercial, no ads, no payments.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite |
| Map | Leaflet + OpenStreetMap (no API key needed) |
| Database | Supabase (Postgres, free plan) |
| Auth | Supabase email OTP (plain fetch, no SDK) |
| Photos | Supabase Storage |
| Hosting | Cloudflare Pages (free) |

---

## Local development

### 1. Prerequisites

- Node.js 18 or later
- A Supabase project (free at supabase.com) with the schema applied

### 2. Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/annaseva.git
cd annaseva
node "C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js" install
# or on Mac/Linux: npm install
```

### 3. Environment

Copy `.env.example` to `.env` and fill in your values:

```
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_...
VITE_DEBUG=true
```

`VITE_DEBUG=true` skips real emails. OTP codes appear in the browser console (F12).

### 4. Database setup

Run these in Supabase SQL Editor in order:

1. `supabase/schema.sql` — tables, RLS policies, functions
2. `supabase/fix-permissions.sql` — schema usage grants
3. `supabase/admin.sql` — admin table and your first admin account

### 5. Run

```bash
node node_modules/vite/bin/vite.js
# opens at http://localhost:5173
```

---

## Project structure

```
src/
  App.jsx          — root, layout, state
  Welcome.jsx      — landing / location screen
  Card.jsx         — listing summary card
  Detail.jsx       — listing detail sheet
  PostFlow.jsx     — 3-step post wizard
  SignIn.jsx       — email OTP sign-in sheet
  Admin.jsx        — reported listing review (admins only)
  Legal.jsx        — food safety, terms, privacy tabs
  MapView.jsx      — Leaflet map wrapper
  icons.jsx        — inline SVG icon set + Diet mark
  store.js         — localStorage data layer (used offline / demo)
  api.js           — Supabase data layer (used when keys are set)
  auth.js          — Supabase auth over fetch + debug mode
  styles.css       — single CSS file, no framework

supabase/
  schema.sql       — full database schema
  fix-permissions.sql — schema usage grants (run if you get 42501)
  admin.sql        — admin table + make yourself admin

public/
  manifest.webmanifest — PWA install manifest
  icon.svg             — app icon
  icon-maskable.svg    — maskable icon for Android
  _redirects           — Cloudflare Pages SPA routing
```

---

## Deployment

See `deploy.md` for step-by-step Cloudflare Pages setup.

**Key points:**
- Build command: `node node_modules/vite/bin/vite.js build`
- Output directory: `dist`
- Set `VITE_DEBUG=false` in Cloudflare Pages environment variables
- Add your production URL to Supabase → Authentication → URL Configuration

---

## Making someone an admin

They must sign in to the app once, then run in Supabase SQL Editor:

```sql
insert into public.admins (user_id)
select id from auth.users where email = 'their@email.com'
on conflict do nothing;
```

---

## Debug mode (local only)

Set `VITE_DEBUG=true` in `.env`. No emails are sent. After entering an email and clicking "Email me a code", open the browser console (F12) to find the OTP code.

Set `VITE_DEBUG=false` for production — real Gmail SMTP is used via Supabase.
