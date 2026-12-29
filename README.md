# Risknote — trading journal

A focused, visual trading journal built with Next.js 16, React 19, TypeScript, Tailwind CSS and Supabase.

## Prerequisites

- Node.js 20+
- A Supabase project
- Supabase CLI (recommended for local migrations)

## Setup

```bash
npm install
copy .env.example .env.local
npm run dev
```

Fill `.env.local` with the Project URL and publishable key shown in **Supabase → Project Settings → API**:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Never expose the service-role key to the browser.

## Database and Storage

`supabase/migrations` contains the full schema, RLS policies and the private Storage buckets. See [docs/DATABASE.md](docs/DATABASE.md) for an overview.

With a linked Supabase CLI project:

```bash
supabase link --project-ref your-project-ref
supabase db push
supabase db seed
```

Alternatively, run every file in `supabase/migrations` in name order, then `supabase/seed.sql`, in the Supabase SQL editor. Enable email/password authentication in **Authentication → Providers**. Email confirmation may be disabled for faster local testing.

Uploaded charts are private, limited to PNG/JPEG/WebP and 10 MB, and stored as `{user_id}/{trade_id}/{uuid}.{extension}`. Pages receive signed URLs valid for 24 hours.

## Commands

```bash
npm run dev       # local development
npm run lint      # ESLint
npm run typecheck # TypeScript without emitting
npm run test      # unit tests
npm run build     # production build
npm run check     # all of the above
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Database](docs/DATABASE.md)
- [Design](docs/DESIGN.md)
- [Protected features](docs/PROTECTED_FEATURES.md)
- [Decisions](docs/DECISIONS.md)
- [QA](docs/QA.md)
- [Current progress](docs/PROGRESS.md)

Instructions for coding agents are in [AGENTS.md](AGENTS.md).
