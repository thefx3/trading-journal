# Design

Dense, quiet, data-first interface. Source of truth: `src/app/globals.css`.

- Use the semantic tokens (`background`, `surface`, `surface-raised`, `border`, `muted`, `subtle`, `primary`, `positive`, `negative`), not raw colours.
- Mode colours `live`, `study`, `practice` always mean the journal mode.
- Every screen supports dark and light themes and the `blue`, `sage` and `amber` palettes.
- Reuse `src/components/ui/` and existing classes such as `.surface` before adding styles. Icons: `lucide-react`.
- Interface text is in English. R values are shown in a monospace font with an explicit sign.
- Mobile starts at 390 px without horizontal scroll, and respects safe areas.

## Trade posts and charts

- One header per trade (`TradePostHeader`): symbol, direction · session · mode, date (desktop only), result in R. Charts have no title or date of their own.
- Show charts with `ChartShot` (with its timeframe badge) or `ChartCanvas`. They never crop a chart, and they hide the bands of older files and the white background.
- Do not add `opacity`, `transform`, `filter`, `z-index` or `isolation` between a chart image and its panel: the white background would come back.
- Desktop journal: the lowest timeframe (the entry) is highlighted. Mobile feed and profile grid: the highest timeframe comes first.
