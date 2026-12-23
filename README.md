# KrishiHaat — Farm-to-Home Harvest Pre-Order Platform (Client)

KrishiHaat is a harvest pre-order marketplace that connects **verified Bangladeshi farmer groups** with city families. Buyers reserve this season's harvest before it is picked, pay securely, and track every order from confirmation to doorstep delivery. Operators (farmers / farmer groups) publish harvest batches with real harvest dates and live availability, and admins keep the marketplace trustworthy by verifying operators and managing the crop catalog.

- **Live site:** `https://krishihaat-client.vercel.app` _(replace with your deployed URL)_
- **API server:** `https://krishihaat-server.onrender.com/api` _(replace with your deployed URL)_
- **Server repository:** `../KrishiHaat-server`

---

## Table of contents

- [Demo accounts](#demo-accounts)
- [Key features](#key-features)
- [AI features](#ai-features)
- [Tech stack](#tech-stack)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Available scripts](#available-scripts)
- [Project structure](#project-structure)
- [Roles & permissions](#roles--permissions)
- [Payments](#payments)
- [Business rules](#business-rules)
- [Deployment notes](#deployment-notes)

---

## Demo accounts

All demo accounts are created by `npm run seed` in the server project.

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| Admin | `admin@krishihaat.com` | `Admin@123` | Full platform access |
| Operator (verified) | `operator@krishihaat.com` | `Operator@123` | Barind Mango Growers — can publish batches |
| Operator (verified) | `farmer@krishihaat.com` | `Operator@123` | Sundarban Bee Collective |
| Operator (verified) | `greendelta@krishihaat.com` | `Operator@123` | Green Delta Farmers |
| Operator (verified) | `fisheries@krishihaat.com` | `Operator@123` | Meghna Fresh Fisheries |
| Operator (unverified) | `newoperator@krishihaat.com` | `Operator@123` | Hill Tracts Growers — blocked until an admin verifies |
| Buyer | `buyer@krishihaat.com` | `Buyer@123` | Nusrat Jahan — 14 demo orders |
| Buyer | `tanvir@krishihaat.com` | `Buyer@123` | Tanvir Ahmed — 10 demo orders |

The login page has one-tap **demo autofill** buttons for Buyer (`tanvir@krishihaat.com`), Operator (`operator@krishihaat.com`) and Admin (`admin@krishihaat.com`).

---

## Key features

### Public marketplace
- Warm, responsive landing page with Motion-powered hero, live stats, six latest available harvests, "How KrishiHaat Works" and themed trust sections.
- Harvest marketplace (`/batches`) with server-side search, category & district filters, sorting (`newest`, `harvest-asc`, `price-asc`, `price-desc`) and 9-per-page pagination. Every filter is reflected in the URL so links are shareable; changing a filter resets to page 1.
- Batch detail page with harvest progress bar, minimum order, delivery charge, operator summary and verified-farm badge, buyer reviews, AI storage & recipe tips, and a live price summary while ordering.
- Sold-out batches show a `SOLD OUT` badge and a disabled order form with a friendly reason. Closed / delivered / cancelled batches explain why pre-orders are closed.
- Logged-out buyers are sent to `/login?callbackUrl=/batches/[id]` and returned to the batch after signing in.
- Operators and admins viewing a batch see "Only buyers can place orders." instead of the form.
- Dedicated payment result pages for success, failure, cancellation and **refund pending** (paid after the last kilograms were taken by another buyer).
- Custom `not-found.tsx` with a farm illustration, skeleton loaders and Sonner toasts throughout.

### Authentication & profiles
- BetterAuth email/password auth with MongoDB adapter, plus optional Google login (button appears only when `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true` and Google credentials are set).
- Registration includes a 64-district dropdown, operator **Farm / Group Name**, password rules (min 6 chars, upper + lower case) and role selection between Buyer and Operator. Admin accounts can never be self-registered.
- **Google sign-up** carries the chosen Buyer / Operator role through the OAuth flow (`additionalData.khSignupRole` → server-trusted OAuth state) and applies it only when a brand-new account is created. Existing accounts keep their stored role on later Google logins.
- **Become an Operator**: buyers (including Google-registered buyers) can switch their own account to an unverified operator from `/dashboard/profile` by entering a farm / group name (`POST /api/users/become-operator`). An admin still verifies the farm before batches can be listed; admins cannot use this path.
- Login respects `callbackUrl` but never sends a user into another role's dashboard — it falls back to their own dashboard. Already signed-in users who open `/login` or `/register` are redirected to their dashboard (or a role-safe `callbackUrl`) instead of seeing the form again.
- Shared `/dashboard/profile` page lets every role update name, photo (upload or URL), phone, district, address and (operators only) farm name. Changes appear in the navbar and dashboard top bar immediately, without logging out.

### Buyer dashboard
- Overview stats: total orders, active orders, total kg purchased, total spent, next-harvest countdown strip and recent orders.
- Overview analytics (derived from the buyer's own `/orders/my` data):
  - **Monthly spending** — Recharts bar chart for the last 8 months, current month highlighted in amber, with tooltip totals.
  - **Spending by crop** — interactive donut with centre total and legend rows (crop, amount, share %); crops beyond the top 5 are grouped as "Other crops".
  - **Orders by status** — single stacked horizontal bar with a colour-dot legend and counts.
  - **Most bought crops** — horizontal progress bars ranked by kilograms across paid pre-orders.
  - **On the way to you** — confirmed / dispatched pre-orders with a 3-step Confirmed → Dispatched → Delivered tracker.
- My Orders with status tabs (All / Confirmed / Dispatched / Delivered / Cancelled / Failed), desktop table + mobile cards, a review dialog for delivered, paid orders and a **Download invoice** action for paid orders (PDF generated by the API, downloaded as a file with loading state and success/error toasts; unpaid, failed and refund-pending orders do not show the action).
- Payment history with VALID / FAILED / CANCELLED filters.

### Operator dashboard
- Verification banner and a gated Add Batch page until an admin verifies the account.
- MongoDB aggregation stats: total batches, open batches, total kg sold and total revenue from VALID payments.
- Overview analytics from `GET /api/operator/dashboard` (`charts`, `topBatches`, `openBatches`):
  - **Monthly revenue** — Recharts bar chart for the last 8 months from VALID payments, current month highlighted in amber.
  - **Revenue by crop** — interactive donut with centre total and legend rows (crop, revenue, share %).
  - **Kg sold per batch** — horizontal progress bars for the top batches by booked kilograms.
  - **Open batches** — booking progress cards (harvest date, price/kg, booked vs left bar, Sold out badge) with the standard primary "Add a batch" action.
- All dashboard charts reuse the site's existing theme colours (`--chart-1..5` tokens for donuts/bars, `primary → #e79a2d` progress fill from the batch cards, existing status badge colours), so light and dark modes stay consistent with the rest of KrishiHaat.
- Add Batch form: active crops only, future harvest date, positive numbers, read-only operator identity, automatic `availableKg = totalKg` and `status = open`. Cover image can be uploaded from the device (JPG/PNG/WEBP/GIF, max 3 MB) or pasted as a URL.
- AI description writer and AI price suggestion buttons (graceful "not configured" message when no Gemini key is present).
- My Batches table/cards with edit (open batches only, total kg cannot drop below sold kg), delete (only when there are no confirmed orders), and lifecycle buttons with confirmation modals:
  - `open → dispatched` (confirmed orders become dispatched)
  - `open → cancelled` (confirmed paid orders become cancelled + refund pending, pending orders cancelled)
  - `dispatched → delivered` (dispatched orders become delivered)
- Per-batch buyer list with delivery details, order status, paid kg, revenue and stock summary.

### Admin dashboard
- Platform overview with aggregation stats (total users, operators + pending verifications, batches, revenue) and two Recharts visualisations (revenue by crop category, revenue share donut).
- Crop management CRUD with category filter, search, activate/deactivate, image upload or URL, and delete blocked when a crop is used by any batch (with a "Deactivate instead" action).
- Users & Operators: role tabs (`?role=` deep link), search, Verify / Unverify operator with confirmation.
- Read-only view of every batch with status tabs and links to public batch pages.
- Transactions table with status tabs, search and totals for VALID revenue.

### UX
- Sticky public navbar with active-link highlighting, avatar dropdown (name, role badge, dashboard, logout) and a mobile drawer.
- Collapsible dashboard sidebar + mobile sheet, persisted collapse preference, reload-safe sessions, wrong-role **Access restricted** screen, logged-out redirects with callback.
- Route-level loading states: `app/(public)/loading.tsx` renders a hero + marketplace-card skeleton inside the live public header/footer, and `app/dashboard/loading.tsx` renders a header, stat-card, table and side-panel skeleton inside the dashboard shell. `/batches/[id]` keeps its own product-detail skeleton, with inline skeletons for batch cards, stat cards and tables.
- Dark / light theme toggle (`next-themes`), Fraunces + Plus Jakarta Sans typography, custom cream / forest-green / harvest-amber palette.

---

## Image uploads

Operators (batch cover images), admins (crop images) and every role (profile photo) can upload an image from their device or paste a direct image URL. Uploads go to `POST /api/uploads/image` on the Express server, which forwards the base64 image to **ImgBB** and returns the hosted URL; the `IMGBB_API_KEY` stays on the server and is never exposed to the browser. Accepted formats are JPG, PNG, WEBP and GIF up to 3 MB. The 3 MB cap keeps the base64-encoded JSON body under Vercel's 4.5 MB Function request limit while that server is hosted on Vercel.

If `IMGBB_API_KEY` is not set on the server, the upload button returns a friendly error toast while pasting a direct image URL continues to work.

---

## AI features

KrishiHaat uses **Google Gemini** through the server (`@google/genai`) so the API key never reaches the browser.

1. **Moju — AI Harvest Assistant** (`/ai-assistant`): a chat assistant with its own `modules/ai` system instructions. On every message the server injects **live open-batch data** from MongoDB (crops, prices, districts, available kg, harvest dates) so recommendations always reference real, orderable batches. It answers in English or Bangla.
2. **AI storage & recipe tips** on every batch detail page, generated for that crop.
3. **AI description writer** and **AI price suggestion** for operators on the Add Batch page.

If `GEMINI_API_KEY` is not set, the server returns a friendly 503 and the UI shows: _"AI features are not configured yet. Please add GEMINI_API_KEY to the server .env file."_ Rate-limit and upstream failures are also surfaced as friendly messages.

---

## Tech stack

**Framework & UI**
- Next.js `16.5.1` (App Router, Turbopack, React 19)
- TypeScript, Tailwind CSS v4
- shadcn/ui on **Base UI** primitives (`@base-ui/react`)
- Motion (`framer-motion`) animations
- Recharts (admin, operator and buyer analytics)
- Lucide icons, Sonner toasts, `next-themes`

**Auth & data**
- BetterAuth `1.7` with `@better-auth/mongo-adapter` and MongoDB
- JWT plugin (EdDSA) — the client requests a short-lived JWT from `/api/auth/token` and sends it as `Authorization: Bearer <token>` to the Express API
- Express + Mongoose API in the sibling `KrishiHaat-server` project (Vercel serverless-ready via its Express framework, or any long-running Node host)
- PDF invoices generated on demand by `pdfkit` in the Express API and saved as browser downloads from My Orders

---

## Getting started

### 1. Start MongoDB

Use a local MongoDB or the bundled in-memory server from the server project:

```bash
cd ../KrishiHaat-server
npm install
npm run db      # MongoDB on mongodb://127.0.0.1:27017/KrishiHaatdb
```

### 2. Seed demo data

```bash
cd ../KrishiHaat-server
npm run seed
```

### 3. Start the API server

```bash
cd ../KrishiHaat-server
npm run dev     # http://localhost:5000
```

### 4. Start the client

```bash
cd KrishiHaat-client
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

---

## Environment variables

Create `.env.local` in `KrishiHaat-client` (Next.js also reads `.env`; every `.env*` file except `.env.example` is git-ignored):

```env
BETTER_AUTH_SECRET=replace_with_a_long_random_secret
BETTER_AUTH_URL=http://localhost:3000

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000/api

MONGODB_URI=mongodb://127.0.0.1:27017/KrishiHaatdb

# Optional Google login
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
```

> **Never commit real secrets.** `.env.local` is git-ignored; `.env.example` is the safe template.

To enable **Google login**, create a Google Cloud OAuth 2.0 **Web application** client and add the authorized redirect URI `<client-url>/api/auth/callback/google` (for local development: `http://localhost:3000/api/auth/callback/google`), plus the matching JavaScript origin (`http://localhost:3000`). Then set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`, and restart the dev server (or rebuild for production) because `NEXT_PUBLIC_*` values are inlined at build time.

For production, set `BETTER_AUTH_URL` and `NEXT_PUBLIC_APP_URL` to your deployed client URL, point `NEXT_PUBLIC_API_URL` at the deployed server, and add the deployed origins to the server's `CLIENT_URL` / trusted origins.

---

## Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm start` | Start the production server |
| `npm run lint` | ESLint (0 errors) |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run format` | Prettier |

---

## Project structure

```
app/
  (public)/            Public layout, home, batches, about, AI assistant, payment results
  (auth)/              Login & register pages
  dashboard/           Role-aware dashboard shell + buyer / operator / admin / profile pages
  api/auth/[...all]/   BetterAuth handler (+ JWT token endpoint)
components/
  ai/                  AI assistant chat
  auth/                Google auth button
  batches/             Marketplace explorer, batch detail, tips
  dashboard/           Shared dashboard UI, hooks, buyer/operator analytics charts (charts.tsx), operator & admin components
  payment/             Payment result view
  ui/                  Base UI + shadcn primitives
lib/                   Auth, API client, invoice download helper, constants, types, helpers
```

---

## Roles & permissions

| Area | Buyer (`user`) | Operator | Admin |
| --- | --- | --- | --- |
| Browse batches / AI assistant | ✅ | ✅ | ✅ |
| Place orders & pay | ✅ | ❌ | ❌ |
| Buyer dashboard | ✅ | — | — |
| Publish / manage own batches | ❌ | ✅ (verified only) | ❌ |
| Crop CRUD | ❌ | ❌ | ✅ |
| Verify operators / all transactions | ❌ | ❌ | ✅ |

The Express API enforces the same rules with `verifyToken`, `verifyUser`, `verifyOperator` and `verifyAdmin` middlewares (401 vs 403 semantics).

---

## Payments

Checkout is initiated server-side and the total is **always calculated on the server** (`kg × price + delivery`). The default flow uses the **real SSLCommerz sandbox** (`PAYMENT_MODE=sslcommerz` with `SSLCOMMERZ_STORE_ID` / `SSLCOMMERZ_STORE_PASSWORD` in the server `.env`; sandbox defaults are `testbox` / `qwerty789`). The buyer is redirected to SSLCommerz EasyCheckout, then back to the API's success / fail / cancel callbacks, which validate the transaction with SSLCommerz before touching stock.

For offline local testing the server also has a **development-only demo gateway** at `/api/payments/mock-gateway?tranId=...`, rendered when `PAYMENT_MODE=mock` is set explicitly. It shows a KrishiHaat-branded checkout where you can pay, simulate a failure or cancel. There is no automatic fallback to mock: without `PAYMENT_MODE=mock` (or whenever `NODE_ENV=production`) the server stays on `sslcommerz`, the mock route returns `404`, and the forgeable mock validation is never used.

Stock is only decremented after a **VALID** payment using an atomic conditional update, guarded by an atomic order claim so duplicate callbacks can never decrement twice. If the batch sold out in the meantime, the payment is kept as VALID and the order becomes `cancelled` with payment status `refund_pending`; the buyer sees a dedicated refund-pending success page.

**PDF invoices:** buyers can download an A4 invoice for any paid order from **My Orders**. The Next.js client requests `GET /api/orders/:id/invoice` from the Express API with the Bearer token, turns the PDF response into a blob download with the server-provided filename (`KrishiHaat-Invoice-<tranId>.pdf`) and shows Sonner success/error toasts. The server generates the PDF on demand with `pdfkit`; invoices are buyer-only, restricted to paid `confirmed` / `dispatched` / `delivered` orders and never expose another buyer's order.

---

## Business rules (summary)

- Batches can only be created from an active crop by a verified operator, with a future harvest date.
- Orders require an open batch, a harvest date that has not passed, whole kilograms, `minOrderKg ≤ qty ≤ availableKg`.
- `totalAmount` is computed server-side.
- Batch lifecycle: `open → dispatched → delivered`, or `open → cancelled` (cancelling refunds confirmed paid orders and cancels pending ones). `delivered` and `cancelled` are final.
- Editing is only allowed while a batch is open and total kg cannot fall below the sold kg.
- A batch can only be deleted when it has no confirmed orders.
- A crop used by any batch can be deactivated but never deleted.

---

## Deployment notes

### Vercel (client) + Vercel (server)

1. **Deploy the API first** (`KrishiHaat-server`, also on Vercel — see the server README's *Deployment notes → Option A*). Keep `src/app.js` as the detected Express entrypoint; no build command is needed. Note its production URL, e.g. `https://<server>.vercel.app`.
2. **Import `KrishiHaat-client` into Vercel**: Root Directory `./`, Framework Preset **Next.js**, branch `master`, install `npm install`, build `npm run build`. Add these Production environment variables:

| Variable | Value |
| --- | --- |
| `BETTER_AUTH_SECRET` | long random secret (for an existing Atlas DB, reuse the current local secret so existing encrypted BetterAuth data stays readable) |
| `BETTER_AUTH_URL` | `https://<your-client>.vercel.app` (no trailing slash) |
| `NEXT_PUBLIC_APP_URL` | `https://<your-client>.vercel.app` |
| `NEXT_PUBLIC_API_URL` | `https://<your-server>.vercel.app/api` |
| `MONGODB_URI` | the same MongoDB Atlas database the API uses |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | optional, only for Google login |
| `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED` | `true` only when both Google credentials are set |

3. Deploy the client. Then go back to the server's Vercel project and make sure `CLIENT_URL` and `BETTER_AUTH_URL` both equal the final client URL (`https://<your-client>.vercel.app`), and `SERVER_URL` equals the final server URL. **Redeploy the server** after changing any environment variable.
4. Add the deployed client domain in **Google Cloud → OAuth 2.0 Client → Authorized JavaScript origins** and **Authorized redirect URIs** (`https://<your-client>.vercel.app/api/auth/callback/google`), if Google login is enabled.
5. Confirm MongoDB Atlas **Network Access** allows `0.0.0.0/0` (or Vercel's egress IPs), then verify on production: `/api/health`, login, `/batches`, operator batch creation, a test order, SSLCommerz sandbox callback and invoice download.

Notes:

- `BETTER_AUTH_URL` must be identical on the client and server, and `NEXT_PUBLIC_API_URL` must match the server's `SERVER_URL` + `/api`. A mismatch breaks JWT verification.
- **Do not test auth on Vercel preview URLs** — the JWT issuer/audience are tied to the exact production URL. Use the production deployment.
- `NEXT_PUBLIC_*` variables are inlined at build time, so **redeploy** after changing `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL` or `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED`.
- Server-only secrets — `SSLCOMMERZ_*`, `GEMINI_API_KEY`, `IMGBB_API_KEY` — belong on the **server** project only, never in the client. Never commit `.env` / `.env.local`.
- The server README covers the full API env table, the `sin1` region, cold starts, Atlas access and the 3 MB image-upload cap (Vercel's 4.5 MB request-body limit).

### Shared checklist

1. Deploy the server first, then set `NEXT_PUBLIC_API_URL` to its `/api` URL.
2. Add the deployed client URL to the server's `CLIENT_URL` (comma-separated list supported) and `BETTER_AUTH_URL` so CORS and JWT verification allow it.
3. Set `SERVER_URL` on the server to the deployed API URL — the SSLCommerz `success/fail/cancel` callback URLs are derived from it, and the gateway redirects the buyer's browser there after checkout without needing extra CORS origins.
4. Set `NODE_ENV=production` on the deployed API and keep `PAYMENT_MODE=sslcommerz` with sandbox credentials for the graded demo. The mock gateway is development-only: with `NODE_ENV=production` it is always disabled, `PAYMENT_MODE=mock` is ignored, and a missing `PAYMENT_MODE` or missing SSLCommerz credentials never falls back to mock (payments simply fail closed).

---

Built with care for Bangladeshi farmers and the families who eat their harvest. 🌾
