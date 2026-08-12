# JARVIS — Phase 1 + Phase 2

Core scaffold plus Gmail, Calendar, Drive, Vercel deploys, and the
website-builder pipeline. Financial/sports data, voice, and browser
automation are still ahead (Phases 3-5).

## Setup

1. `npm install`
2. `cp .env.example .env.local` and fill in Anthropic, GitHub, Supabase,
   Vercel, and Google OAuth - see `docs/CONNECTIONS.md` for exactly where
   each key comes from and how to enable the right Google APIs.
3. Run `lib/db/schema.sql` in your Supabase project's SQL editor.
4. `npm run dev` -> http://localhost:3000
5. Once `GOOGLE_CLIENT_ID`/`SECRET`/`REDIRECT_URI` are set, click the
   "(connect account)" link next to Google in the status panel (or visit
   `/api/auth/google` directly) to authorize Gmail/Calendar/Drive access.

## What's implemented

**Phase 1** - chat UI, bounded tool-calling orchestrator, GitHub tools,
web search, Supabase-backed memory, Level 1-4 permission system with an
approve/cancel confirmation card, audit log.

**Phase 2**
- **Google OAuth** (`lib/auth/google.ts`): full authorization-code flow,
  refresh tokens encrypted at rest (`lib/crypto.ts`, AES-256-GCM keyed by
  `APP_SECRET`) and stored in the new `oauth_tokens` table.
- **Gmail** (`lib/tools/gmail.ts`): search, read, create draft (auto),
  send (Level 3, confirmation required - sending is irreversible).
- **Calendar** (`lib/tools/calendar.ts`): list events, create event
  (Level 3 - may email attendees).
- **Drive** (`lib/tools/drive.ts`): search, read (exports Google Docs as
  text), upload.
- **Vercel** (`lib/tools/vercel.ts`): create project, deploy to production
  (Level 3), check deployment status, fetch logs.
- **Website builder** (`lib/tools/website-builder.ts`): one Level 3 tool
  that runs the full pipeline - create GitHub repo -> commit every file ->
  create linked Vercel project -> deploy - behind a single confirmation.
  Successful builds are recorded in the new `websites`/`deployments` tables.

## What's next (Phase 3)

Financial market data, technical analysis, and watchlists. Same pattern:
new `ToolDefinition`s in `lib/tools/`, registered in
`lib/tools/registry.ts` - orchestrator and UI don't need to change.

## Security notes

- `SUPABASE_SERVICE_ROLE_KEY` and Google refresh tokens are only ever
  read server-side; `lib/db/supabase.ts` and `lib/crypto.ts` both import
  `server-only`, which fails the build if pulled into a client component.
- `gmail_send`, `calendar_create_event`, `vercel_deploy`, and
  `website_builder_deploy` all return `needsConfirmation` instead of
  running - the UI must render the approval card before they execute.
- `.env` / `.env.local` are gitignored. Only `.env.example` (placeholders)
  should ever be committed.
