# Design

Dense, quiet, data-first interface. Source of truth: `src/app/globals.css`.

- Use the semantic tokens (`background`, `surface`, `surface-raised`, `border`, `muted`, `subtle`, `primary`, `positive`, `negative`), not raw colours.
- Mode colours `live`, `study`, `practice` always mean the journal mode.
- Every screen supports dark and light themes and the `blue`, `sage` and `amber` palettes.
- Reuse `src/components/ui/` and existing classes such as `.surface` before adding styles. Icons: `lucide-react`.
- Interface text is in English. R values are shown in a monospace font with an explicit sign.
- Mobile starts at 390 px without horizontal scroll, and respects safe areas.
