---
paths:
  - "src/app/actions/**"
  - "src/lib/supabase/**"
  - "src/lib/validation/**"
  - "src/proxy.ts"
---

# Data layer

- Reads belong in `src/lib/supabase/queries.ts`, mutations in `src/app/actions/`. No Supabase client in the browser.
- Every mutation checks the user and validates input; remove uploaded files if a later step fails.
- Trade reads keep the `RECORDED_TRADE_FILTER`.
- Schema and RPC reference: `docs/DATABASE.md`.
