# Protected features

Changing any behaviour below needs the user's explicit approval.

## Calculations

- `result` derives from `realized_r`: > 0 win, < 0 loss, 0 break-even.
- `calculateMetrics`: win rate = wins / (wins + losses + break-even); average R uses the same denominator; profit factor = gross wins / gross losses, `Infinity` with no losses.
- The mobile profile computes its own win rate: trades with R > 0 / all visible trades.
- Weekly overview, daily totals and monthly statistics count **Live** trades only. Weeks start on Monday.
- Day comparison shows R, trade count and win rate for each mode separately, never mixed.
- Trading sessions are defined in New York time (`lib/trading/sessions.ts`).

## Trades

- Modes: `live`, `study`, `practice`.
- An invalid setup forces a bad execution; a bad execution requires a primary error; a good one has none.
- No future dates, evaluated in the user's timezone.
- Up to 5 charts per trade (`MAX_CHARTS`), PNG/JPEG/WebP, 10 MB each. New charts must be framed before saving. Older trades with 6 charts keep them and stay editable.
- Uploads are removed again if saving the trade fails.

## Features

Journal (feed, week panel, filters, mode comparison) · mobile feed · market clock · calendar · trades list and filters · trade create/edit/delete · chart import and framing · playbook · profile grid · image contexts · preferences and themes · storage usage and orphan cleanup · email/password sign-in · installable PWA · offline reading, with playbook chapters chosen by the user.

A selected timeframe filter matches trades that have **every** selected timeframe.

Not implemented: a Statistics page, sharing/community, data import/export, offline changes.

## Data

Existing rows, images and capture metadata are historical data. Never rewrite or delete them in bulk.
