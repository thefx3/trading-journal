---
paths:
  - "src/**/*.test.ts"
---

# Tests

- Vitest runs in Node without a DOM: test pure logic with small synthetic fixtures, never real trades.
- Import with relative paths; the `@/` alias is not configured for runtime imports in Vitest.
- Do not loosen an assertion to make a test pass.
