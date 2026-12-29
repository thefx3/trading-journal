# QA

| When                  | Run                                                  |
| --------------------- | ---------------------------------------------------- |
| During work           | `npm test -- <file>` and `npm run typecheck`         |
| End of a batch        | `npm run check` (types, lint, tests, build)          |
| Looking for dead code | `npx knip@5`, then confirm each result with a search |

`npm test` goes through `scripts/vitest.mjs`: Vitest fails in terminals opened on `c:\` in lower case, as VS Code does.

Automated tests cover domain logic only. There are no component or end-to-end tests, so check UI changes in a browser.

## Browser check

Never use the real project for write tests. Point `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` at a local or disposable Supabase through process variables, which override `.env.local`; do not edit that file. With a local URL, Next.js blocks `/_next/image` (private IP), so chart thumbnails fail to load there: this is expected. Use more than 1000 charts when a change touches reads or the storage cleanup.

Check at 1400 px and 390 px, in both themes when styles change:

1. Signed out, `/journal` redirects to `/login`; signing in returns to the journal.
2. Journal, day, calendar, trades, playbook, profile and settings open without errors or horizontal scroll.
3. New trade: import an image, confirm saving is blocked until it is framed, frame it, save.
4. Existing trade: change the timeframe, save, reopen; the chart is still correct.
5. `/manifest.webmanifest` responds.

Report what was not tested.
