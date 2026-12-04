# Haunted Harvest Ledger — Tasks

Legend: `[x]` = completed, `[ ]` = verification remaining. Tasks are ordered by dependency.

## 1. Specification

- [x] Write `requirements.md` with EARS-style acceptance criteria (FR-1 … FR-8, NFR-1 … NFR-3, TEST-1 … TEST-2).
- [x] Record confirmed scope decisions: profit-only candles; settled-debts-only Graveyard.
- [x] Write `design.md` with architecture, data model, calculations, i18n, PWA, testing, and performance plan.
- [x] Write `tasks.md` with ordered implementation checklist.

## 2. Project scaffold

- [x] Create `package.json` with React, Vite, TypeScript, Tailwind, idb, vite-plugin-pwa, Vitest, fast-check, jsdom, and Testing Library.
- [x] Add `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.config.ts`, `tailwind.config.js`, `postcss.config.js`, and `index.html`.
- [x] Add `LICENSE` (MIT) and `.gitignore`.
- [x] Install dependencies and verify TypeScript compilation succeeds.
- [x] Add `npm run test`, `npm run typecheck`, `npm run build`, `npm run icons`, and `npm run preview` scripts.

## 3. Core types and IndexedDB

- [x] Create `src/types.ts` and `src/app-types.ts`.
- [x] Create `src/lib/db.ts` with idb schema version 1 and stores/indexes from `design.md`.
- [x] Implement `getAllData`, `saveTransaction`, `saveCustomerIfMissing`, `savePayment`, `updateSettings`, `replaceAllData`, and `clearAll`.
- [x] Ensure payment save validates `0 < amountCents <= currentBalance`.
- [x] Ensure `replaceAllData` clears and repopulates all stores in one atomic transaction.

## 4. Calculation and backup logic

- [x] Create `src/lib/calculations.ts` with pure balance, FIFO aging, overdue, dashboard totals, top items, and candle functions.
- [x] Normalize money handling to integer cents and guard all sums against NaN.
- [x] Create `src/lib/backup.ts` with `createBackup`, `parseBackup`, `exportJson`, `exportCsv`, and CSV escaping.
- [x] Validate JSON backups before any data is replaced.

## 5. Translations and theme

- [x] Create `src/locales/en.ts` and `src/locales/am.ts` with typed keys for every visible string.
- [x] Implement `src/lib/i18n.ts` with `t(key, vars)`, Amharic fallback, and dev warning.
- [x] Build Tailwind theme tokens and global CSS in `src/index.css`.
- [x] Add `.reduce-motion` rules plus `@media (prefers-reduced-motion: reduce)`.

## 6. App shell and shared components

- [x] Create `src/App.tsx` with state-based navigation and lazy-loaded screens.
- [x] Create `AppShell`, `BottomNav`, `OfflineBadge`, `SummaryCard`, `CandleRow`, `GhostBadge`, `TombstoneCard`, and `AmountField`.
- [x] Wire connectivity events for the “Offline mode” / “Online · local only” indicator.
- [x] Apply 44×44 px minimum tap targets and accessible labels to all icon controls.

## 7. Screens

- [x] Build `DashboardScreen`: today/week/month income, expenses, profit; total owed; candles; top items; empty state.
- [x] Build `RecordScreen`: type tabs, transaction form, validation, save confirmation, recent transactions.
- [x] Build `DebtsScreen`: customer balances, overdue ghost badges with age levels, inline partial/full payment form.
- [x] Build `GraveyardScreen`: settled debts as tombstone cards with name, totals, and settlement date; empty state.
- [x] Build `SettingsScreen`: language, overdue days, reduced motion, JSON/CSV export, JSON import, demo-data seeding with confirmation.

## 8. Demo data

- [x] Create `src/lib/demo.ts` with 15 transactions, 4 customers, 3 payments, 2 overdue debts, and 1 settled debt using relative dates.
- [x] Wire “Load demo data” in Settings to `replaceAllData` after translated confirmation.
- [ ] Verify the seeded dashboard and Graveyard visually in a browser.

## 9. PWA and offline behavior

- [x] Configure `vite-plugin-pwa` with manifest, colors, display `standalone`, relative start URL/scope, and generated icons.
- [x] Add `scripts/generate-icons.mjs` and generate `icon.svg`, `icon-192.png`, `icon-512.png`, and `apple-touch-icon.png`.
- [x] Configure Workbox precache + offline fallback to `index.html`.
- [x] Inspect generated `dist/sw.js` and confirm all screens, icons, manifest, and CSS/JS are precached.
- [ ] Verify install prompt availability and offline reload in a browser.

## 10. Tests

- [x] Add `src/tests/calculations.test.ts` for balance, partial/full payment, overpayment rejection, FIFO overdue, periods, candles, and empty data.
- [x] Add `src/tests/properties.test.ts` with fast-check for the four required invariants.
- [x] Add `src/tests/backup.test.ts` for JSON validation, CSV escaping, and export→import round trip.
- [x] Run `npm run test` and fix failures.

## 11. Documentation and final verification

- [x] Write `README.md` with setup, usage, offline behavior, deployment steps (Netlify/Vercel/GitHub Pages), testing, and MIT license note.
- [x] Re-run `npm run typecheck`, `npm run test`, and `npm run build` after the dependency repair.
- [x] Confirm no application `fetch`/XHR calls remain; built output contains only framework-internal URL strings.
- [x] Confirm initial gzip size is within the 250 KB budget (~64 KB gzip for the initial route).
- [ ] Confirm reduced motion, language toggle, ghost intensity, candles, and offline badge behave as specified.

## Requirement coverage map

| Requirement | Tasks |
| --- | --- |
| FR-1 Record transactions | 7 (RecordScreen), 3 (save/validation) |
| FR-2 Customer debts | 3, 4, 6 (GhostBadge), 7 (DebtsScreen) |
| FR-3 Dashboard | 4, 6 (CandleRow), 7 (DashboardScreen) |
| FR-4 Export/import | 4, 7 (SettingsScreen) |
| FR-5 Language toggle | 5, 7 |
| FR-6 Graveyard | 4, 6 (TombstoneCard), 7 (GraveyardScreen) |
| FR-7 Settings | 5, 7, 8 |
| FR-8 PWA/offline | 6 (OfflineBadge), 9 |
| NFR-1 Performance | 2, 6, 9, 11 |
| NFR-2 Accessibility | 5, 6, 11 |
| NFR-3 Privacy/deploy | 1, 9, 11 |
| TEST-1 / TEST-2 | 10 |
