# GumballZ Hub

Next.js storefront for digital tools, license keys and Coiz, with Supabase-backed products, purchases, key status and admin tools.

## Local development

```powershell
npm.cmd install
npm.cmd run dev
```

Open <http://localhost:3000>.

## Main routes

- `/` — Neo-Brutalist home, category links, featured products and quick key lookup.
- `/store` — searchable and filterable tool/key/Coiz catalog.
- `/store/coiz` — existing Coiz and Minecraft top-up flow.
- `/keys` — free and premium keys plus status lookup.
- `/docs` — searchable-by-section product and activation guides.
- `/admin` — allowlisted administrator dashboard.

`/tools` redirects to `/store?category=tool` for existing bookmarks.

`/keys` is the key-sales menu, with separate pages for Mod Menu, Roblox, and desktop app licenses (`/keys/mod-menu`, `/keys/roblox`, `/keys/apps`). `/licenses` remains an alias for app-license sales. The app-license catalog can be enabled and priced in Admin > Settings; desktop activation screens use the same server catalog and automatically activate after a confirmed payment.

## Fresh Supabase setup

1. Create an empty Supabase project. Remove old tables yourself if you are replacing an existing database.
2. Run `supabase_all_in_one.sql` in Supabase SQL Editor. It contains the current schema, product catalog, wallet top-ups and wallet checkout, rate limits, site visit counters, and restrictive RLS setup. It preserves table data, but refreshes policies and triggers. Review the policy changes before running it on a project with custom policies.
3. Fill `vercel.env.template` with your own values, then add those variables to Vercel. Set `ADMIN_EMAILS` to the comma-separated allowlist of existing Supabase Auth users.
4. Keep `SUPABASE_SERVICE_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) and payment/provider secrets on the server. Never expose them with a `NEXT_PUBLIC_` prefix.
5. Rotate the previously committed Yeulink token and configure the replacement as `YEULINK_TOKEN`.

### Wallet payment webhooks

- Store products and premium key packages can be paid from the signed-in account wallet. The required RPC functions are included in `supabase_all_in_one.sql`.
- Configure payOS with the webhook URL `https://<your-domain>/api/webhook/payos`. Set the server-only `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, and `PAYOS_CHECKSUM_KEY` from your payOS payment channel. The app creates signed payment links and verifies the signed webhook before matching the order amount and settling the transaction.
- For SePay, configure HMAC-SHA256 and set `SEPAY_WEBHOOK_SECRET` (recommended). If HMAC is not configured, set `SEPAY_API_KEY` to the exact key configured on the webhook. At least one must be configured.
- If MoMo IPN is enabled, set `MOMO_ACCESS_KEY` and `MOMO_SECRET_KEY`; the webhook rejects callbacks without a valid MoMo HMAC-SHA256 signature.
- Set `VNPAY_HASH_SECRET` to the VNPay checksum secret if VNPay IPN is enabled.
- Wallet top-ups are credited only after a verified incoming payment matches the requested amount; the ledger trigger prevents duplicate credits.
- If a customer pays from a bank that is not connected to automatic confirmation, they can submit a manual review request on the payment page. The request appears in Admin → Dashboard; verify the incoming bank statement before approving. Approval triggers the normal purchase/key or wallet-credit flow, and the signed-in customer sees the pending/review result in `/account`.
- Configure `CRON_SECRET` in the Vercel Production environment. The hourly schedule in `vercel.json` requires Pro or Enterprise; Hobby supports only daily cron runs. Pending payments are marked expired after 15 minutes, then pending or expired transactions are deleted after 12 hours on the next cron run.
- API rate limits use hashed client IPs in Supabase and return `429` with a `Retry-After` header when a limit is reached. Make sure the deployed platform provides a trusted `x-real-ip` or `x-forwarded-for` header. The cleanup endpoint removes rate-limit buckets older than three days.
- Minecraft plugin requests to `/api/minecraft/check-order` must send `x-api-key` (or `Authorization: Bearer ...`); API keys are not accepted in query strings.

### Desktop app activation licenses

- A buyer can download an app, enter its Machine ID in the activation screen, pay the fixed 299,000 VND QR order, and let the app poll for its signed license. `/licenses` also lets buyers purchase a key for a chosen app and Machine ID in the browser.
- The SePay, PayOS and iPhone notification hooks already match the generated `TOOL...` payment reference and exact amount. iPhone notification text should be confirmed against a real OCB notification before using the Shortcut as the only transaction feed; a verified SePay/PayOS webhook is preferred.
- Add `GZ_AI_STUDIO_LICENSE_PRIVATE_KEY` and `GZ_TIKTOK_SHOP_LICENSE_PRIVATE_KEY` as **server-only** Vercel environment variables. Each is the base64 encoding of the existing PEM signing key. The first matches `muse-ai-studio-source/license-issuer/private-key.pem`; the second matches `GumballZ-TikTok-Shop-Manager/license-issuer/private-key.pem`. The app validates the matching public key, so the wrong signing key is rejected. Never put either private key in `NEXT_PUBLIC_*`, client code, or Git.
- In Admin > Settings, set each app's sale toggle and price. The default is 299,000 VND per app; new orders use the saved price, while orders already placed keep their original amount. Admin cannot edit or reveal signing private keys.
- Set `RATE_LIMIT_HMAC_SECRET` to a random 32-byte secret (for example, `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"`). The license order/status APIs fail closed if it or the Supabase rate-limit RPC is missing.
- After adding the variables, redeploy the website and build the desktop apps with their corresponding embedded public keys. The signing keys stay on the server; no payment or license signing is performed by the iPhone Shortcut.
- Do not rotate either signing key without rebuilding the corresponding app and planning how to handle existing licenses.

The older individual SQL files are kept for reference; use `supabase_all_in_one.sql` for the current consolidated setup. Review `SECURITY_AUDIT.md` before deployment, especially provider webhook verification and transaction ownership checks.

## Useful scripts

```powershell
npm.cmd run lint
npm.cmd run build
```
