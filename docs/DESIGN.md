# Design

Quiet, minimal interface called "Épure": white or near-black page, thin lines, one accent colour, and the user's own charts as the only decoration. Source of truth: `src/app/globals.css`.

- Use the semantic tokens, not raw colours: `background`, `panel`, `foreground`, `muted`, `border`, `track`, `selection`.
- Accent: `primary` for text and thin lines, `primary-solid` for filled controls with white text. It marks what is active or selected, and the one main action of a screen.
- `positive` (green) and `negative` (red) are for results, errors and deletions only. `live`, `study` and `practice` always mean the journal mode.
- Every screen supports dark and light themes and the `blue`, `sage` and `amber` palettes.
- Choices look like text: `TextSelect` (dropdown), `ChoiceGroup` (thin underline on the active one), `TextPopover`. No visible box around them.
- Reuse `src/components/ui/` and `layout/page.tsx` before adding styles. Icons: `lucide-react`, only for actions that a word would make heavier.
- One font, Geist. Interface text is in English, with commas rather than dots or bars between items. Write R values with `formatR` or `RValue`.
- Every screen starts with `PageHeader` (inside `Page`, or directly on the mobile home, day and profile): same size, weight and position everywhere, so the title does not move between pages. What is beside it sits on its baseline. Margins: 20 px and 16 px on mobile, 40 px and 24 px on desktop; content is aligned left with the title. The desktop journal has the week as its title instead.
- Section titles are 17 px, semibold, `tracking-[-0.01em]`.
- No scrollbar is drawn anywhere (`globals.css`), asked by the user. Every area must still scroll by wheel, touch and keyboard.
- Mobile starts at 390 px without horizontal scroll, and respects safe areas.

## Logo

An R whose stem is a candle, in `#ededef` and `#8fb0ff` on `#161618`. Source: `src/app/icon.svg`. The favicon, `apple-icon.png` and `public/icons/` are drawn from it; `maskable-512.png` is smaller, for the round icons of Android.

## Screens

- Desktop: top bar with the mode dropdown, five tabs, the market clock and "Add a trade". The mode is in the URL (`?mode=`) and the tabs carry it. Default: All on desktop, Live on mobile.
- Desktop journal: one feed of every traded day, in the same order as the week panel: older above, recent below. It opens at the bottom, on the latest day; scroll up to go back. The panel on the left shows the week of the day being read, Monday to Sunday, and its result; it follows the scroll and jumps to a day, a week or a date. Away from the latest day, a link beside Filters goes back to it: "Today", or "Latest trade" when there is no trade today.
- Calendar: always six weeks, with fixed boxes for the title, the figures and the days, so that only the data changes from one month to the next. Nothing there may depend on the content for its size. The "P&L" switch replaces the charts by the R of each day on green, red or grey (break-even), and the calendar then fits the screen.
- Mobile home: one trade per screen. The month, its result and the week strip follow the scroll. Swiping the strip goes to other weeks, the latest on the right, and the feed opens the latest trade of that week. The Home tab goes back to the latest trade.
- Mobile profile: always three posts per row, 3:4 like Instagram, with a band for date, symbol and result.
- Playbook: "Save offline" opens a list of checkboxes: whole playbook, chapter, section. Ticking saves at once, clearing removes.

## Trades and charts

- One heading per trade (`TradeHeading`): symbol, direction, session, mode when it is not live, result. Charts have no title or date of their own.
- The entry is the chart with the lowest timeframe (`mainChart`). It is the largest one on desktop and the first one shown on mobile, in the profile, in the calendar and in lists.
- `TradeCharts` never uses more than two rows. Up to 3 charts: the entry beside the others. From 4: one other and the entry, then the rest.
- Timeframes in lists and cards are small tags (`TimeframeTags`).
- Show charts with `TradeCharts` (all at once), `ChartCarousel` (one at a time), `ChartLightbox` (full screen) or `ChartCanvas` (one image). They never crop a chart, and they hide the bands of older files, the white background and the blank space around the drawing, so that it fills its card.
- Do not add `opacity`, `transform`, `filter`, `z-index` or `isolation` between a chart image and its panel: the white background would come back.
- Playbook slides are shown as they are, without blending, because they may be in colour.
