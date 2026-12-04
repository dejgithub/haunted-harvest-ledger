---
inclusion: always
description: Stack, repository layout, and TypeScript conventions for Haunted Harvest Ledger
---

# Technical steering — Haunted Harvest Ledger

## Stack

- **React 18** with **TypeScript** and **Vite**
- **Tailwind CSS 3** with PostCSS and Autoprefixer
- **idb** for IndexedDB access
- **vite-plugin-pwa** / Workbox for manifest and service worker generation
- **Vitest** with **fast-check** for unit and property-based tests
- Static deployment target: Netlify, Vercel, or GitHub Pages

No backend, no runtime API client, no authentication library, no UI kit, no chart library, and no remote font.

## Commands

| Command | Use |
| --- | --- |
| `npm run dev` | Local development |
| `npm run typecheck` | TypeScript checks only |
| `npm run test` | Run Vitest suite |
| `npm run check:i18n` | Verify English/Amharic key parity and translated UI text |
| `npm run build` | Typecheck + production build |
| `npm run preview` | Preview `dist/` locally |
| `npm run icons` | Regenerate PNG icons from `scripts/generate-icons.mjs` |

## Folder structure

```text
.kiro/
  specs/                 # requirements.md, design.md, tasks.md
  steering/              # product.md, tech.md, design.md
.opencode/
  plugins/               # local OpenCode plugins, including the save hook
public/                  # locally generated icons and static assets
scripts/                 # icon generation and i18n checker scripts
src/
  App.tsx                # app shell, navigation, data loading, toasts
  app-types.ts           # shared screen props/notify types
  main.tsx               # React root + service worker registration
  index.css              # Tailwind layers and theme utilities
  types.ts               # domain models and constants
  components/            # reusable UI pieces
  lib/                   # pure logic, db, backup, i18n, formatting, demo data
  locales/               # en.ts and am.ts translation dictionaries
  screens/               # lazy-loaded screens
  tests/                 # Vitest tests
dist/                    # generated static site; never edit manually
```

## Data architecture

- IndexedDB database: `haunted-harvest-ledger`, version 1.
- Stores: `customers`, `transactions`, `payments`, `settings`.
- `settings` is a single row with key `app`.
- Imports clear and repopulate all stores in one `idb` transaction.
- Money is stored as integer `amountCents`, never as floating-point currency.
- Dates are stored as local business dates in `YYYY-MM-DD` format.
- Timestamps are ISO strings.
- Derived values — balances, totals, overdue status, candles — are computed in `src/lib/calculations.ts` and never persisted.

## TypeScript conventions

- Strict mode is on. Do not use `any` or unchecked casts to silence errors.
- `tsconfig.app.json` targets the browser source; `tsconfig.node.json` targets Vite/Vitest config files.
- `moduleResolution: "Bundler"`, `jsx: "react-jsx"`, `noUnusedLocals`, and `noUnusedParameters` are enabled.
- Use `interface` for domain records and component props.
- Use `type` for unions, aliases, literal types, and derived types.
- Use `import type` for type-only imports.
- Domain types live in `src/types.ts`; screen-shared types live in `src/app-types.ts`.
- Keep calculation, backup, formatting, and demo-data modules pure and free of React imports.
- Components default-export; library modules use named exports.
- Keep UI strings out of components: call `translate(language, key, vars)`.
- Translation keys are derived from `src/locales/en.ts`; `am.ts` must implement every key with a non-empty value and matching `{placeholders}`.
- Prefer `Number.isSafeInteger` and finite checks for numeric input.
- Parse user amounts with `parseAmountToCents`; do not parse currency with `Number()` directly.
- Do not add runtime dependencies for small helpers; keep the initial bundle under 250 KB gzip.

## Testing conventions

- Tests live in `src/tests/*.test.ts`.
- Use Vitest globals (`describe`, `it`, `expect`) without extra imports only where configured.
- Use fast-check for invariants over valid generated inputs.
- Keep tests deterministic: pass explicit `now` dates to calculation functions when time matters.
- Required invariants: balance identity, apply/reverse, finite non-negative totals, JSON export/import round trip.
- The local OpenCode save hook runs `check:i18n` and `test` after `write`, `edit`, or `patch` changes any `src/**/*.ts(x)` file and reports failures into the originating session.
- Keep visible strings in translation keys; inline JSX text and visible string-literal attributes are i18n-check failures.

## PWA conventions

- Service worker generation is production-only.
- Precache all hashed assets, icons, manifest, and `index.html`.
- Use relative asset paths (`base: './'`) so GitHub Pages subpaths work.
- `registerSW({ immediate: true })` runs in `src/main.tsx`.
- Do not introduce requests to external origins; framework-internal error strings are acceptable, but runtime fetches are not.
