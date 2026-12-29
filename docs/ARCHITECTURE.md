# Architecture

| Path                                        | Role                                                                                                                 |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/app/(app)/`                            | Authenticated routes: journal, calendar, trades, playbook, profile, settings                                         |
| `src/app/login/`, `src/app/manifest.ts`     | Sign-in; PWA manifest                                                                                                |
| `src/app/actions/`                          | Server Actions: every mutation, plus the charts loaded while scrolling (`feed.ts`)                                   |
| `src/proxy.ts`                              | Session refresh and redirects for protected routes                                                                   |
| `src/components/<domain>/`                  | UI by domain: `journal`, `calendar`, `trades`, `charts`, `playbook`, `settings`, `mobile`, `layout`, `theme`, `auth` |
| `src/components/ui/`                        | Shared primitives: buttons, fields, text choices, popover, dialog, messages, date pickers                            |
| `src/hooks/`                                | State kept in the URL (`useUrlQuery`, `useModeFilter`), charts loaded on the way, snap scrolling (`useSnapScroll`)   |
| `src/lib/supabase/`                         | Server client and all read queries (`queries.ts`)                                                                    |
| `src/lib/trading/`                          | Pure domain logic: metrics, filters, mode filter, chart order, dates, sessions, display format, profile              |
| `src/lib/images/`                           | Browser-side chart optimization and composition (Canvas)                                                             |
| `src/lib/validation/`                       | Zod schemas for submitted trades                                                                                     |
| `src/types/database.ts`                     | Shared domain types, written by hand                                                                                 |
| `supabase/migrations/`, `supabase/seed.sql` | Schema history and instruments                                                                                       |

Tests sit next to the code they cover (`*.test.ts`).

## Data flow

Server Components call `lib/supabase/queries.ts` → props → client components. Mutations go through Server Actions, which validate input, check the user, write to Storage, call an RPC, then revalidate. There is no Supabase client in the browser and no API route.

Mobile and desktop are separate component trees on some pages (`lg:hidden` / `hidden lg:block`), so a UI change often needs both.

The mode, the filters, the selected day and the month live in the URL. Changing them does not call the server.

Both journal feeds, desktop and mobile, receive every trade without chart URLs. Each trade keeps its final height, so any day can be reached at once, and `useLoadedTrades` fetches the signed URLs around the trade being read.

On the mobile home, the feed and the week strip are two `useSnapScroll` scrollers that drive each other. The hook reports only what the user scrolls, never what `goTo` does: this is what prevents a loop. The Home tab, when the feed is already open, calls `requestLatestTrade` instead of navigating.

## Chart images

1. `trade-form.tsx` takes PNG/JPEG/WebP files and `optimizeTradeChart` shrinks them.
2. The user frames each chart; `cropTradeChart` stores the framed area only: no title, date or margins (`is_composed = false`).
3. Symbol, timeframe and date are HTML, so changing them never touches a file. Older charts (`is_composed = true`) have a title and a date in white bands: `ChartCanvas` hides them, and `extractCapturedChart` + `recomposeTradeChart` reframe them with blank bands.
4. Once an image has loaded, `ChartCanvas` finds the area that is drawn (`lib/images/chart-bounds.ts`) and enlarges it to fill its card. The result is cached for the visit; the file is never changed. If the pixels cannot be read, the chart shows with its white space.

## PWA

Manifest and Apple metadata only. There is no service worker, so no offline mode, and the only icon is `favicon.ico`.
