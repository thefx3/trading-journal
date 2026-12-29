# Architecture

| Path                                        | Role                                                                                                                                |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/(app)/`                            | Authenticated routes: journal, calendar, trades, playbook, profile, settings                                                        |
| `src/app/login/`, `src/app/manifest.ts`     | Sign-in; PWA manifest                                                                                                               |
| `src/app/actions/`                          | Server Actions: every mutation, plus the charts loaded while scrolling (`feed.ts`)                                                  |
| `src/proxy.ts`                              | Session refresh and redirects for protected routes                                                                                  |
| `src/components/<domain>/`                  | UI by domain: `journal`, `calendar`, `trades`, `charts`, `playbook`, `settings`, `mobile`, `layout`, `theme`, `auth`                |
| `src/components/ui/`                        | Shared primitives: buttons, fields, text choices, popover, dialog, messages, date pickers                                           |
| `src/hooks/`                                | State kept in the URL (`useUrlQuery`, `useModeFilter`), charts loaded on the way, snap scrolling (`useSnapScroll`)                  |
| `src/lib/supabase/`                         | Server client, all read queries (`queries.ts`), full reads (`fetch-all.ts`), signed URLs (`signed-urls.ts`), session (`session.ts`) |
| `src/lib/trading/`                          | Pure domain logic: metrics, filters, mode filter, chart order, dates, sessions, display format, profile                             |
| `src/lib/images/`                           | Browser-side chart optimization and composition (Canvas), images sent to Storage (`send-images.ts`)                                 |
| `src/lib/validation/`                       | Zod schemas for submitted trades                                                                                                    |
| `src/types/database.ts`                     | Shared domain types, written by hand                                                                                                |
| `supabase/migrations/`, `supabase/seed.sql` | Schema history and instruments                                                                                                      |

Tests sit next to the code they cover (`*.test.ts`).

## Data flow

Server Components call `lib/supabase/queries.ts` → props → client components. Mutations go through Server Actions, which check the user, validate input, call an RPC, then revalidate. There is no Supabase client in the browser and no API route.

- Supabase returns 1000 rows at most, without an error. Any read that can grow goes through `fetchAll`.
- `Trade` holds the columns that the app reads, and queries ask for those only. A new field needs both.
- Signed URLs last 24 hours and are reused for 12, so that the image optimizer and the browser can keep the images. The key includes `trades.updated_at`, because reframing a chart replaces its file.
- Deleting removes the rows first, then the files: a file left behind is harmless.
- Supabase being down is not a sign-out (`isAuthUnavailable`): `proxy.ts` lets the request through and the layout throws. Redirecting to the sign-in page would delete the offline copies.
- New images go straight from the browser to Storage: Vercel refuses requests over 4.5 MB. `sendImages` asks `prepareUploads` for one signed address per file, sends the files, then submits the form with their paths. The save action accepts only paths of this user and this trade or chapter, and removes the files if the save is refused. A reframed chart goes to its own path first; the action then copies it over the saved one.
- Reads check the session with `readSession` (signature only), mutations with `getUser` (asks Supabase).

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

Manifest, icons and `public/sw.js`, a service worker for offline **reading**. It runs in production builds only.

- The network always comes first. A saved copy is served when it fails, when the server is in error (5xx), or after 8 seconds without an answer.
- `OfflineSupport` asks for copies of the journal, the profile, the playbook and the page on screen, at most every 5 minutes each. The images of the journal's first trades, and of any trade, day or chapter that is opened, are all saved at 1080 px, seen or not; the others once they have been seen.
- "Save offline" in the playbook (`OfflineChapters`, `lib/offline/slides.ts`) keeps the chosen chapters or sections in a cache of their own, never emptied to make room. The boxes read that cache: a slide added later makes its chapter incomplete until it is ticked again. Clearing a box also deletes the copies made when the chapter was opened; opening it again makes new ones.
- Forms and settings are never saved: `offline.html` replaces them. Nothing can be written offline, and the trade form refuses to submit.
- Copies hold private data: the sign-in page deletes them (`lib/offline/copies.ts`, same cache names as `sw.js`).
- When the format of a cache changes, raise its version in `sw.js`.
