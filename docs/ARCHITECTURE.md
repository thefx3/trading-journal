# Architecture

| Path                                        | Role                                                                                                       |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `src/app/(app)/`                            | Authenticated routes: journal, calendar, trades, playbook, profile, settings                               |
| `src/app/login/`, `src/app/manifest.ts`     | Sign-in; PWA manifest                                                                                      |
| `src/app/actions/`                          | Server Actions: every mutation, plus older mobile feed pages                                               |
| `src/proxy.ts`                              | Session refresh and redirects for protected routes                                                         |
| `src/components/<domain>/`                  | UI by domain: `journal`, `calendar`, `trades`, `playbook`, `settings`, `mobile`, `layout`, `theme`, `auth` |
| `src/components/ui/`                        | Shared primitives                                                                                          |
| `src/lib/supabase/`                         | Server client and all read queries (`queries.ts`)                                                          |
| `src/lib/trading/`                          | Pure domain logic: metrics, filters, dates, sessions, profile, mobile feed                                 |
| `src/lib/images/`                           | Browser-side chart optimization and composition (Canvas)                                                   |
| `src/lib/validation/`                       | Zod schemas for submitted trades                                                                           |
| `src/types/database.ts`                     | Shared domain types, written by hand                                                                       |
| `supabase/migrations/`, `supabase/seed.sql` | Schema history and instruments                                                                             |

Tests sit next to the code they cover (`*.test.ts`).

## Data flow

Server Components call `lib/supabase/queries.ts` → props → client components. Mutations go through Server Actions, which validate input, check the user, write to Storage, call an RPC, then revalidate. There is no Supabase client in the browser and no API route.

Mobile and desktop are separate component trees on some pages (`lg:hidden` / `hidden lg:block`), so a UI change often needs both.

## Chart images

1. `trade-form.tsx` takes PNG/JPEG/WebP files and `optimizeTradeChart` shrinks them.
2. The user frames each chart; `composeTradeChart` renders a white card with `SYMBOL | TIMEFRAME` above and the date below. Standard: 4:3 chart in 1200×1200. Wide: 16:9 chart in 1200×900.
3. Changing date, instrument or timeframe re-renders the image. For saved charts, `extractCapturedChart` first recovers the chart area from the stored composition. Older browser-extension captures share this layout, so this code is required for them.

## PWA

Manifest and Apple metadata only. There is no service worker, so no offline mode, and the only icon is `favicon.ico`.
