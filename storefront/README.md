# ShelfKeep Storefront Worker (Separate Paid Intake)

This Cloudflare Worker handles Stripe Checkout and private R2 intake lifecycle management for ShelfKeep — kept **completely separate** so the free browser app (`shelfkeep-alpha`) continues enforcing strict `connect-src 'none'` CSP.

## Deployment

1. Install Wrangler CLI if needed: `npm i -g wrangler`
2. Set required secrets (never commit values):
   ```bash
   wrangler secret put STRIPE_SECRET_KEY
   wrangler secret put STRIPE_WEBHOOK_SECRET
   wrangler secret put ALLOWED_ORIGIN
   ```
3. Create the private R2 bucket: `wrangler r2 bucket create shelfkeep-private-intake`
4. Deploy: `wrangler deploy`

## Stripe Test Mode Verification

- Use `sk_test_...` for `STRIPE_SECRET_KEY` while testing.
- Tiers:
  - `standard`: `$9.99` (150-photo Standard Album package)
  - `twin`: `$49.00` (True Physical Twin deposit/base)
  - `restoration`: `$5.00/photo` (clamped quantity `1–500`)
- Optional `referralCode` matching `^[A-Z0-9-]{4,24}$` applies a `$10` credit (minimum charge `$0.50`).

## 14-Day R2 Auto-Delete Lifecycle Rule

1. Cloudflare Dashboard → **R2** → `shelfkeep-private-intake` → **Settings** → **Object Lifecycle Rules**
2. Add rule:
   - Name: `Delete-After-14-Days`
   - Prefix: `orders/`
   - Action: Delete objects
   - Age: `14 days`

## Endpoints

- `GET /api/health` — Returns `{ ok: true, service: "shelfkeep-storefront" }`
- `POST /api/checkout` — Creates a Stripe Checkout session (`{ tier, quantity, referralCode, successUrl, cancelUrl }`)
- `POST /api/upload-intent` — Returns `501` cleanly until R2 presigned-URL signing keys are configured
