# Deploy to Vercel (live URL)

## 1. Database (Neon — free)

1. Go to [https://neon.tech](https://neon.tech) and create a project.
2. Copy the **pooled** connection string (`?sslmode=require`).
3. In Vercel → Project → **Settings → Environment Variables**, add:
   - `DATABASE_URL` = your Neon pooled URL

## 2. Vercel project

1. [https://vercel.com/new](https://vercel.com/new) → Import `harshsgagr-tech/cbs-family-business-club`
2. Framework: **Next.js** (auto-detected)
3. Add environment variables (Production + Preview):

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon pooled Postgres URL |
| `NEXTAUTH_SECRET` | `openssl rand -hex 32` |
| `AUTH_SECRET` | same as `NEXTAUTH_SECRET` |
| `NEXT_PUBLIC_SITE_URL` | `https://YOUR-PROJECT.vercel.app` (update after first deploy) |
| `NEXT_PUBLIC_DEFAULT_TZ` | `America/New_York` |
| `NEXT_PUBLIC_REQUIRE_CBS_EMAIL` | `false` or `true` |
| `ADMIN_EMAILS` | `hagrawal27@gsb.columbia.edu` |
| `CRON_SECRET` | random string |
| `GOOGLE_WEBHOOK_TOKEN` | random string |
| `OPENAI_API_KEY` | optional, for `/admin/chat` |

4. Deploy. After the first deploy, set `NEXT_PUBLIC_SITE_URL` to the real `.vercel.app` URL and redeploy.

## 3. Google sign-in (optional)

In [Google Cloud Console](https://console.cloud.google.com/) → OAuth client → add redirect URI:

`https://YOUR-PROJECT.vercel.app/api/auth/callback/google`

Then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on Vercel.

Without Google OAuth, use **dev sign-in** only in local `NODE_ENV=development` — production needs Google OAuth or extend `DEV_AUTH=true` (not recommended for public).

## 4. Seed sample events (once)

```bash
DATABASE_URL="your-neon-url" npx tsx prisma/seed.ts
```

## 5. Share

Your public site: `https://YOUR-PROJECT.vercel.app`  
Admin: `https://YOUR-PROJECT.vercel.app/admin` (Google sign-in or configured auth)
