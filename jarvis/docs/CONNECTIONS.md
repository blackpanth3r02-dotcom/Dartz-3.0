# Connections

How to wire up each credential in `.env.local`. Set up the Phase 1 block first —
everything else can wait until you actually build that phase.

## Phase 1 — required to run this scaffold

### Anthropic (Claude)
- **What it does:** the reasoning engine. Every tool call and response goes through this.
- **Get it:** console.anthropic.com → API Keys → Create Key
- **Env var:** `ANTHROPIC_API_KEY`
- **Test:** `curl https://api.anthropic.com/v1/messages -H "x-api-key: $ANTHROPIC_API_KEY" -H "anthropic-version: 2023-06-01" -H "content-type: application/json" -d '{"model":"claude-sonnet-4-6","max_tokens":10,"messages":[{"role":"user","content":"hi"}]}'`

### GitHub
- **What it does:** repo read/write so JARVIS can create sites, commit code, open PRs.
- **Get it:** github.com/settings/personal-access-tokens/new (fine-grained token)
- **Scopes:** Contents (read/write), Pull requests (read/write), Metadata (read) — scoped to the specific repos JARVIS should touch, not your whole account.
- **Env var:** `GITHUB_TOKEN`
- **Security:** never grant org-admin scopes. Rotate every 90 days.

### Supabase
- **What it does:** database for conversations, memory, tasks, audit logs.
- **Get it:** supabase.com → New project → Settings → API
- **Env vars:** `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- **Security:** `SERVICE_ROLE_KEY` bypasses Row Level Security — it must only ever be
  read server-side (already enforced in `lib/db/supabase.ts`, which throws if imported
  from a client component). Run `lib/db/schema.sql` in the Supabase SQL editor to create tables.

### App secret
- **What it does:** signs session cookies once auth is added.
- **Get it:** `openssl rand -base64 32`
- **Env var:** `APP_SECRET`

## Phase 2 — now implemented in this scaffold

### Google OAuth (Gmail, Calendar, Drive)
- **Get it:** console.cloud.google.com → APIs & Services → OAuth consent screen (External, add
  yourself as a test user while in testing mode) → Credentials → Create OAuth client ID (Web application).
- **Authorized redirect URI:** must exactly match `GOOGLE_REDIRECT_URI`, e.g.
  `http://localhost:3000/api/auth/google/callback`.
- **Enable APIs:** Gmail API, Google Calendar API, Google Drive API (APIs & Services → Library).
- **Env vars:** `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`
- **Connect your account:** once the env vars are set, visit `/api/auth/google` in the browser —
  it redirects to Google's consent screen and stores an encrypted refresh token in `oauth_tokens`.
  This is separate from setting the env vars: the env vars let the *app* request access, this step
  grants access for a specific *user*.
- **Scopes requested:** `gmail.readonly`, `gmail.compose`, `gmail.send`, `gmail.modify`,
  `calendar`, `drive`.

### Vercel
- **Get it:** vercel.com/account/tokens
- **Env var:** `VERCEL_TOKEN`
- **Note:** `website_builder_deploy` links the Vercel project directly to a GitHub repo it just
  created — for that to work, install the Vercel GitHub integration once at
  vercel.com/integrations/github and authorize it for the account/org `GITHUB_TOKEN` belongs to.

| Service | Env var(s) | Signup |
|---|---|---|
| Vercel | `VERCEL_TOKEN` | vercel.com/account/tokens |
| Google OAuth | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | console.cloud.google.com |

## Phase 3+ (not wired up yet — add as you build each phase)
| Market data | `MARKET_DATA_API_KEY` | e.g. polygon.io, finnhub.io |
| Options data | `OPTIONS_DATA_API_KEY` | e.g. tradier.com |
| Financial news | `FINANCIAL_NEWS_API_KEY` | e.g. marketaux.com |
| Sports data | `SPORTS_API_KEY`, `SPORTS_API_BASE_URL` | e.g. sportsdata.io |
| Odds | `ODDS_API_KEY` | the-odds-api.com |
| Weather | `WEATHER_API_KEY` | openweathermap.org |
| News | `NEWS_API_KEY` | newsapi.org |
| Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | twilio.com |
| Discord bot | `DISCORD_BOT_TOKEN` | discord.com/developers |
| Telegram bot | `TELEGRAM_BOT_TOKEN` | @BotFather in Telegram |
| Broker | `BROKER_API_KEY`, `BROKER_SECRET_KEY`, `BROKER_BASE_URL` | e.g. alpaca.markets (start in paper mode) |

## General rules this scaffold follows

1. No secret is ever read in a `"use client"` file.
2. The service-role Supabase key only appears in `lib/db/supabase.ts`, imported only by server code (API routes).
3. Tools above permission Level 1 (see `lib/tools/registry.ts`) always return a `needsConfirmation` flag instead of executing — the UI must show a confirmation dialog before the orchestrator calls the tool again with `confirmed: true`.
