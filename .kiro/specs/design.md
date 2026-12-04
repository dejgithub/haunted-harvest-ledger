# Haunted Harvest Ledger — Design

## 1. Architecture overview

```
┌──────────────────────────────────────────────────────────┐
│ React + TypeScript SPA (single-column, bottom navigation) │
│                                                          │
│  Dashboard │ Record │ Debts │ Graveyard │ Settings        │
└───────────────┬──────────────────────────────────────────┘
                │
                ▼
        pure calculation layer
  (balances, FIFO aging, totals, backup validation)
                │
                ▼
        idb repository layer
  (customers, transactions, payments, settings)
                │
                ▼
            IndexedDB
                │
                ▼
     vite-plugin-pwa service worker (precache app shell)
```

- No backend, no fetch to external origins, no auth.
- Navigation is local component state (not a router) to keep the initial bundle small and the UI simple.
- Screens are lazy-loaded with `React.lazy` + `Suspense`; only the Dashboard chunk loads initially.
- Money is stored as integer **cents** (`amountCents`) to avoid floating-point drift and NaN totals.

## 2. File structure

```
.kiro/specs/
  requirements.md
  design.md
  tasks.md
public/
  icon.svg
  icon-192.png
  icon-512.png
  apple-touch-icon.png
scripts/
  generate-icons.mjs
src/
  main.tsx
  App.tsx
  app-types.ts
  index.css
  types.ts
  lib/
    db.ts
    calculations.ts
    backup.ts
    demo.ts
    format.ts
    i18n.ts
    connectivity.ts
  locales/
    en.ts
    am.ts
  components/
    AppShell.tsx
    BottomNav.tsx
    OfflineBadge.tsx
    CandleRow.tsx
    GhostBadge.tsx
    SummaryCard.tsx
    TombstoneCard.tsx
    AmountField.tsx
  screens/
    DashboardScreen.tsx
    RecordScreen.tsx
    DebtsScreen.tsx
    GraveyardScreen.tsx
    SettingsScreen.tsx
  tests/
    calculations.test.ts
    properties.test.ts
    backup.test.ts
README.md
LICENSE
package.json
vite.config.ts
vitest.config.ts
tailwind.config.js
postcss.config.js
tsconfig.app.json
tsconfig.node.json
index.html
```

## 3. Dependencies

| Package | Purpose |
| --- | --- |
| `react`, `react-dom` | UI |
| `idb` | Promise-based IndexedDB access |
| `vite-plugin-pwa` | Manifest + Workbox service worker |
| `tailwindcss`, `postcss`, `autoprefixer` | Styling |
| `vitest`, `fast-check`, `jsdom`, `@testing-library/react` | Tests |

No UI kit, icon font, chart library, or remote font is used. Icons are inline SVGs or locally generated files.

## 4. Data model

```ts
type TransactionType = 'sale' | 'expense' | 'credit_sale';
type Language = 'en' | 'am';

interface Customer {
  id: string;
  name: string;
  createdAt: string; // ISO
}

interface Transaction {
  id: string;
  type: TransactionType;
  amountCents: number; // positive integer
  item: string;
  customerId?: string; // required when type === 'credit_sale'
  date: string; // ISO date (YYYY-MM-DD) in local business terms
  note: string;
  createdAt: string; // ISO timestamp
}

interface Payment {
  id: string;
  customerId: string;
  amountCents: number; // positive integer, <= outstanding balance
  date: string; // YYYY-MM-DD
  note: string;
  createdAt: string; // ISO timestamp
}

interface Settings {
  language: Language;
  overdueDays: number; // 1..365, default 14
  reducedMotion: boolean;
}

interface LedgerData {
  customers: Customer[];
  transactions: Transaction[];
  payments: Payment[];
  settings: Settings;
}

interface BackupFile {
  format: 'haunted-harvest-ledger';
  version: 1;
  exportedAt: string;
  data: LedgerData;
}
```

### IndexedDB schema (version 1)

| Store | Key | Indexes |
| --- | --- | --- |
| `customers` | `id` | `by_name` |
| `transactions` | `id` | `by_date`, `by_type`, `by_customer` |
| `payments` | `id` | `by_customer`, `by_date` |
| `settings` | `key` | — |

`settings` stores a single row: `{ key: 'app', ...settings }`.

## 5. Calculation layer

All calculations are pure functions in `src/lib/calculations.ts`. Components never mutate ledger data directly.

### 5.1 Customer balance

```
balance(customer) = Σ credit_sale.amountCents − Σ payment.amountCents
```

Payments are validated against current balance before save, so balance is clamped to `>= 0`. The property tests assert the identity directly, not just the clamped result.

### 5.2 FIFO aging and overdue status

For each customer:

1. Sort credit sales by `(date, id)` ascending.
2. Sort payments by `(date, id)` ascending.
3. Walk payments across credit sales in FIFO order, filling each sale before moving to the next.
4. `remainingCents` per credit sale = sale amount − allocated payment.
5. `oldestUnpaidDate` = earliest sale with `remainingCents > 0`.
6. `overdueDays = max(0, floor((todayLocal − oldestUnpaidDate) / 86_400_000))`.
7. Customer is overdue when `balance > 0 && overdueDays > settings.overdueDays`.

Ghost intensity uses the excess over the configured threshold:

| Excess days | Level | Visual |
| --- | --- | --- |
| 1–6 | `1` | faint glow, higher opacity |
| 7–30 | `2` | medium glow, lower opacity |
| 31+ | `3` | strong glow, lowest opacity but readable label |

Text next to the ghost always uses theme text colors that meet WCAG AA; only the decorative ghost icon changes opacity/glow.

### 5.3 Dashboard totals

Periods use the browser’s local timezone:

- Today: local midnight → now
- Week: Monday 00:00 → now
- Month: first day of month 00:00 → now

For each period:

```
incomeCents  = Σ sale.amountCents + Σ credit_sale.amountCents
expenseCents = Σ expense.amountCents
profitCents  = incomeCents − expenseCents
```

`profitCents` may be negative; `incomeCents`, `expenseCents`, and `totalOwedCents` are always `>= 0` and finite.

`totalOwedCents = Σ max(0, balance(customer))`.

Top items group `sale` + `credit_sale` by trimmed, case-insensitive item name. Ranking is by total amount, with count shown. Top 5 are displayed.

### 5.4 Candle indicators

Three candles represent monthly profit health:

| Condition | Lit candles |
| --- | --- |
| `profit > 0 && profit >= income / 4` | 3 |
| `profit > 0` | 2 |
| `profit === 0` | 1 |
| `profit < 0` | 0 (all dim) |

A visible text label (`t('dashboard.profitCandles')`) explains the indicator. No stock/inventory signal is used, per the confirmed decision.

## 6. UI design

### 6.1 Theme tokens (Tailwind)

| Token | Color | Use |
| --- | --- | --- |
| `night` | `#120b1a` | page background |
| `crypt` | `#1d1230` | card background |
| `fog` | `#f5e9df` | primary text |
| `muted` | `#c9b8d6` | secondary text (passes AA on `crypt`) |
| `flame` | `#ff9d3d` | primary accent/buttons |
| `ember` | `#ffcf80` | highlighted text on dark |
| `wand` | `#b98bff` | secondary accent |
| `danger` | `#ff8d8d` | expense/negative values |

Buttons use `flame` with `night` text (contrast > 4.5:1). Focus rings use `ember`.

### 6.2 Layout

- Single column, max width `640px`, centered.
- Sticky header with app title, sync badge, and language toggle.
- Bottom nav: Dashboard, Record, Debts, Graveyard, Settings.
- All tap targets `min-h-11 min-w-11` (44 px).
- Forms use large inputs (`text-base` to prevent iOS zoom), labels above fields, and inline errors.
- Subtle transitions only (`150ms`), globally disabled by `.reduce-motion` and `prefers-reduced-motion`.

### 6.3 Screen responsibilities

| Screen | Content |
| --- | --- |
| Dashboard | Period summary cards, total owed, candle row, top items |
| Record | Transaction type tabs, transaction form, recent transactions list |
| Debts | Customer cards with balance, ghost badge, “Record payment” inline form |
| Graveyard | Tombstone cards for settled debts |
| Settings | Language, overdue days, reduced motion, export/import, demo data |

## 7. Internationalization

- `src/locales/en.ts` and `src/locales/am.ts` export typed dictionaries with the same keys.
- `TranslationKey` is derived from `en.ts`; `am.ts` is checked with `satisfies Record<TranslationKey, string>`.
- `t(key, vars)` performs `{name}` interpolation.
- No user-facing string is written directly in JSX; every label, error, aria-label, and empty state uses `t(...)`.
- Missing Amharic keys fall back to English and `console.warn` in dev.
- Language choice is persisted in settings.

## 8. Backup and import

- `createBackup(data)` returns a `BackupFile` with `format`, `version: 1`, `exportedAt`, and `data`.
- `parseBackup(text)` validates format/version and all record shapes with a small hand-written validator (no Zod dependency).
- `exportJson(data)` triggers a Blob download named `haunted-harvest-ledger-YYYY-MM-DD.json`.
- `exportCsv(data)` writes one CSV with a `record_type` column and rows for `customer`, `transaction`, and `payment`. Values are RFC-4180 escaped.
- `replaceAllData(data)` runs clear + put operations inside one `idb` transaction so import is atomic.
- Round-trip property compares `parsed.data` to the original `LedgerData` after normalizing array order by `id`.

## 9. Demo data

`src/lib/demo.ts` builds data relative to the current date so the video always shows:

- 15 transactions
- 4 customers (Aster, Biruk, Chala, Desta)
- 2 overdue customers (Aster, Biruk) at the default 14-day threshold
- 1 settled customer (Desta) in the Graveyard
- 3 partial/full payments

Loading demo data replaces existing data only after an `window.confirm` prompt translated via `t('settings.confirmDemo')`.

## 10. Performance plan

- Initial chunk: app shell + dashboard only; other screens lazy-loaded.
- `React.lazy` placeholders are simple skeleton text, not heavy spinners.
- No external fonts/images; icons are inline SVG or small local PNGs.
- Workbox precaches hashed assets at build time; runtime requests stay same-origin.
- Gzip budget checked with `vite build` output and documented in README.

## 11. Testing strategy

| File | Tests |
| --- | --- |
| `calculations.test.ts` | balance, partial/full payment, overpayment rejection, FIFO overdue, dashboard periods, candles, empty state |
| `properties.test.ts` | 4 fast-check invariants from requirements |
| `backup.test.ts` | CSV escaping, JSON validation failure, round trip |

Invariant details:

1. `balance = creditSales − payments` for arbitrary valid records.
2. `apply(t); reverse(t)` restores the exact previous balance.
3. `income`, `expenses`, `totalOwed`, and each balance are finite and `>= 0` for arbitrary valid sequences.
4. `parseBackup(JSON.stringify(createBackup(data))).data` deep-equals normalized `data`.

Profit is excluded from the “never negative” rule because negative profit is a valid business state; it must still always be finite.

## 12. Deployment notes

- `vite.config.ts` sets `base: './'` for GitHub Pages compatibility.
- Netlify/Vercel: build command `npm run build`, publish directory `dist`.
- GitHub Pages: deploy `dist` with Pages Actions; relative asset base ensures correct paths.
- PWA service worker is generated only in production builds (`mode === 'production'`).
