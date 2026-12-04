# Haunted Harvest Ledger

An offline-first, installable web app for small farmers and shopkeepers to record sales, expenses, and customer debts. It runs entirely in the browser: no backend, no account, no external API calls. Data is stored in IndexedDB on the device.

The Halloween theme is functional: overdue debts show age-sensitive ghosts, settled debts rest in the Graveyard, dashboard candles reflect profit health, and the status badge clearly shows **Offline mode**.

## Features

- Record `sale`, `expense`, and `credit_sale` transactions with amount, item/crop, optional customer, date, and note.
- Track customer balances, accept partial/full payments, and flag debts overdue after a configurable number of days.
- See today/week/month income, expenses, and profit; total owed; and top-selling items.
- Export all data as JSON or CSV; import JSON backups.
- Switch between English and Amharic (`አማርኛ`).
- Installable PWA with a service worker and full offline support.
- Reduced-motion setting and WCAG AA-friendly, 44 px tap targets.
- Demo data for video walks through Settings → **Load demo data**: 15 transactions, 4 customers, 2 overdue debts, and 1 settled debt.

> Scope note: inventory/stock tracking and manual “close account” actions are intentionally not included. Candles reflect profit only, and the Graveyard lists fully settled debts.

## Setup

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open the URL shown by Vite (usually `http://localhost:5173`).

To regenerate the local PWA icons after changing `scripts/generate-icons.mjs`:

```bash
npm run icons
```

## Usage

1. Open **Record** and save a sale, expense, or credit sale.
2. Open **Debts** to see customer balances and record partial or full payments.
3. Open **Dashboard** for period totals, total owed, profit candles, and top items.
4. Open **Graveyard** to see fully settled debts.
5. Open **Settings** to change language, set the overdue threshold, reduce motion, export/import backups, or load demo data.

The app works fully offline after the first successful load. If the browser is offline, the status badge reads **Offline mode**; while online it reads **Online · local only** to make clear there is no server sync.

Backups never leave the device unless you download or share them yourself. Importing a JSON backup replaces existing local data after validation.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Typecheck and build the production static site into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run unit and property-based tests |
| `npm run check:i18n` | Check English/Amharic key parity and translated UI text |
| `npm run typecheck` | Run TypeScript checks only |
| `npm run icons` | Regenerate local PNG icons |

## Testing

```bash
npm run test
```

Tests cover balance/payment calculations, FIFO overdue classification, dashboard totals and candles, backup validation and CSV escaping, plus fast-check properties for:

- `balance = total credit sales − total payments`
- apply-then-reverse restores the original balance
- totals stay finite and non-negative for valid inputs
- JSON export → import is an exact round trip

### OpenCode save hook

A local OpenCode plugin lives in `.opencode/plugins/haunted-harvest-save-hook/`. It registers a V2 `tool.execute.after` hook for `write`, `edit`, and `patch` calls that touch `src/**/*.ts(x)`. After each such save it runs:

1. `npm run check:i18n` — verifies that English and Amharic have the same keys, non-empty values, matching `{placeholders}`, and that every key passed to `translate`/`t`/`notify` (or written as a dotted key) exists in both dictionaries. It also flags inline JSX text and visible string-literal attributes that should use `translate(language, key)`.
2. `npm run test` — runs the unit and fast-check property-based suites.

If either check fails, the hook posts the failure output back into the OpenCode session as a synthetic message, so the agent sees it on its next step. Successful runs are logged to the server console only. The plugin loads automatically; no extra configuration is needed.

You can run the same checks manually with:

```bash
npm run check:i18n
npm run test
```

## Deployment

The build output is a static site in `dist/`. The Vite config uses relative asset paths (`base: './'`), so it works on Netlify, Vercel, and GitHub Pages.

### Netlify

- Build command: `npm run build`
- Publish directory: `dist`

### Vercel

- Framework preset: Vite
- Build command: `npm run build`
- Output directory: `dist`

### GitHub Pages

Build and publish the `dist` folder with the official Pages Actions workflow. No SPA rewrite is required because navigation is in-app state, not URL routing.

After the first online visit, the service worker caches the app shell so all screens work offline.

## Performance and privacy

- Initial route loads only the app shell plus Dashboard; other screens are lazy-loaded.
- No remote fonts, images, analytics, or third-party scripts.
- Production initial payload is well under the 250 KB gzip budget.
- All records stay in the browser’s IndexedDB. There is no sign-in and no cloud sync.

## Spec

Detailed EARS requirements, design notes, and the ordered task list are in `.kiro/specs/`.

## License

MIT. See [LICENSE](LICENSE).
