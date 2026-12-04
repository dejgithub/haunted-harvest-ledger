# Haunted Harvest Ledger — Requirements

## 1. Scope

Haunted Harvest Ledger is an offline-first, installable, mobile-friendly web app for small farmers and shopkeepers to record sales, expenses, and customer debts on a low-end Android phone. All data stays on the device in IndexedDB. There is no backend, no account system, and no external API call.

The app ships as a static site and works fully offline after the first install/load. The visual theme is Halloween/candlelit, but every spooky element conveys real state (overdue age, settled debts, profit health, offline status).

### Clarifications confirmed with the user

- **Stock/inventory is intentionally out of scope.** Candle indicators dim based on profit only. No stock fields or stock screens are added.
- **Manual account closing is intentionally out of scope.** The Graveyard lists customers whose credit-sale balance is fully settled (zero). No “close account” action is added.

### Definitions

- **Transaction**: a `sale`, `expense`, or `credit_sale` with amount, item/crop, optional customer, date, and note. A `credit_sale` requires a customer because a debt needs an owner.
- **Customer balance**: `sum(credit_sale.amount for customer) - sum(payment.amount for customer)`, derived never stored.
- **Overdue**: a customer has balance > 0 and the oldest unallocated credit-sale date is older than the configured `overdueDays`.
- **Settled debt**: a customer with at least one credit sale whose balance is exactly 0.
- **Income/profit reporting**: income = `sale + credit_sale` amounts in the period; expenses = `expense` amounts in the period; profit = income − expenses. Payments reduce debt and are not counted as new sales income.

## 2. EARS template used

Each acceptance criterion uses one of these EARS forms:

- **Ubiquitous**: The system shall …
- **Event-driven**: When <event>, the system shall <response>.
- **State-driven**: While <state>, the system shall <response>.
- **Unwanted**: If <error condition>, the system shall <response>.
- **Optional**: Where <feature is enabled>, the system shall <response>.

---

## 3. Functional requirements

### FR-1 — Record transactions

1. **[Ubiquitous]** The system shall provide a simple form to record a `sale`, `expense`, or `credit_sale`.
2. **[Ubiquitous]** The transaction form shall include amount, item/crop, customer, date, and note fields.
3. **[Event-driven]** When a user submits a valid transaction, the system shall persist it to IndexedDB with a stable unique ID and a created timestamp.
4. **[Event-driven]** When the selected type is `credit_sale`, the system shall require a customer name or an existing customer selection.
5. **[Ubiquitous]** The system shall accept only positive, finite amounts with at most two decimal places.
6. **[Unwanted]** If a submitted amount is invalid, the system shall show an inline error and shall not persist the transaction.
7. **[State-driven]** While saving a transaction, the system shall show a short, non-blocking confirmation.

### FR-2 — Customer debt tracking

1. **[Ubiquitous]** The system shall derive each customer’s balance from credit sales minus payments.
2. **[Event-driven]** When a credit sale is saved for a new customer name, the system shall create that customer locally.
3. **[Event-driven]** When a payment is recorded for a customer, the system shall store it with amount, date, and optional note.
4. **[Event-driven]** When a payment is saved, the system shall reduce the customer’s displayed balance by the payment amount.
5. **[Ubiquitous]** The system shall allow a partial payment smaller than the balance and a full payment equal to the balance.
6. **[Unwanted]** If a payment exceeds the current balance, the system shall reject it with an inline error.
7. **[Ubiquitous]** The system shall calculate overdue status using FIFO allocation of payments against credit sales.
8. **[Event-driven]** When a customer’s oldest unpaid credit sale is older than `overdueDays`, the system shall mark that customer overdue.
9. **[Ubiquitous]** The system shall show a ghost icon beside overdue customers.
10. **[State-driven]** As overdue age increases, the system shall make the ghost progressively more faded and more glowing while keeping the adjacent text at WCAG AA contrast.
11. **[Ubiquitous]** The system shall expose the overdue day count in the ghost’s accessible label.

### FR-3 — Dashboard

1. **[Ubiquitous]** The system shall show income, expenses, and profit for today, this week, and this month.
2. **[Ubiquitous]** The system shall show the total owed to the user across all customers with positive balances.
3. **[Ubiquitous]** The system shall show top-selling items ranked by total `sale` + `credit_sale` amount, with transaction counts.
4. **[Event-driven]** When dashboard data changes, the system shall recalculate all summary cards from local data.
5. **[Ubiquitous]** The system shall show three candle indicators whose brightness decreases as monthly profit decreases.
6. **[Ubiquitous]** The system shall label the candle row clearly so it communicates profit health, not decoration.
7. **[Unwanted]** If there are no transactions yet, the system shall show an empty-state message instead of NaN or broken charts.

### FR-4 — Export and import

1. **[Event-driven]** When the user taps “Export JSON”, the system shall download a complete backup containing customers, transactions, payments, settings, and a schema version.
2. **[Event-driven]** When the user taps “Export CSV”, the system shall download a single CSV containing every customer, transaction, and payment record with a `record_type` column.
3. **[Event-driven]** When the user selects a valid JSON backup, the system shall replace local data with the imported data atomically.
4. **[Unwanted]** If the JSON file is malformed, has an unsupported version, or fails validation, the system shall reject it without changing existing data.
5. **[Ubiquitous]** The system shall treat a JSON export followed by a JSON import as an exact round trip of the application data.

### FR-5 — Language toggle

1. **[Ubiquitous]** The system shall support English and Amharic (`አማርኛ`).
2. **[Event-driven]** When the user changes language, the system shall update every visible UI string immediately.
3. **[Ubiquitous]** The system shall keep all UI strings in translation files, not inline in components.
4. **[Unwanted]** If a translation key is missing in Amharic, the system shall fall back to English and log the missing key in development.

### FR-6 — Graveyard

1. **[Ubiquitous]** The system shall provide a Graveyard screen.
2. **[Ubiquitous]** The Graveyard shall list every settled debt as a tombstone card showing customer name, total credit sales, total paid, and settlement date.
3. **[State-driven]** While a customer has a positive balance, the system shall not show that customer in the Graveyard.
4. **[Unwanted]** If there are no settled debts, the Graveyard shall show a friendly empty-state message.

### FR-7 — Settings

1. **[Ubiquitous]** The system shall provide a settings screen with language, overdue-day threshold, reduced-motion toggle, and demo-data seeding.
2. **[Event-driven]** When the user changes the overdue-day threshold, the system shall persist it and immediately refresh overdue badges.
3. **[Optional]** Where reduced motion is enabled, the system shall disable nonessential CSS animations and transitions.
4. **[Event-driven]** When the user taps “Load demo data”, the system shall populate about 15 transactions, 4 customers, and 2 overdue debts.
5. **[Unwanted]** If demo data is loaded while data already exists, the system shall ask for confirmation before replacing it.

### FR-8 — Offline-first PWA

1. **[Ubiquitous]** The system shall be installable as a PWA with a manifest, icons, and a service worker.
2. **[Ubiquitous]** The system shall precache the app shell so all screens work after the first load without a network.
3. **[State-driven]** While the browser is offline, the system shall show a clear “Offline mode” indicator.
4. **[State-driven]** While online, the system shall show that the app is local-only and not syncing to a server.
5. **[Ubiquitous]** The system shall make no external API calls.
6. **[Unwanted]** If the service worker cannot install, the system shall still allow the app to run from IndexedDB with an online connection.

---

## 4. Non-functional requirements

### NFR-1 — Performance

1. **[Ubiquitous]** The production app shall load interactively in under 3 seconds on a slow 3G-like connection after caching.
2. **[Ubiquitous]** The production JavaScript and CSS payload shall stay under 250 KB gzipped for the initial route.
3. **[Ubiquitous]** The system shall avoid external fonts, remote images, and third-party scripts.

### NFR-2 — Accessibility and mobile usability

1. **[Ubiquitous]** All text/background combinations shall meet WCAG AA contrast.
2. **[Ubiquitous]** Interactive targets shall be at least 44×44 CSS pixels.
3. **[Ubiquitous]** The layout shall use a single-column flow on narrow screens.
4. **[Ubiquitous]** All icon-only controls shall have accessible labels.
5. **[Optional]** Where reduced motion is enabled, the system shall remove candle flicker and ghost pulse animations.

### NFR-3 — Privacy and deployment

1. **[Ubiquitous]** The system shall store all user data only in the browser’s IndexedDB.
2. **[Ubiquitous]** The system shall require no user account and no server.
3. **[Ubiquitous]** The system shall build to static files deployable on Netlify, Vercel, or GitHub Pages.
4. **[Ubiquitous]** The repository shall include an MIT license.

---

## 5. Testing requirements

### TEST-1 — Unit tests

1. **[Ubiquitous]** The system shall include unit tests for customer balance, overdue classification, and dashboard totals.
2. **[Ubiquitous]** Unit tests shall cover partial payment, full payment, rejected overpayment, and empty data.

### TEST-2 — Property-based tests with fast-check

1. **[Ubiquitous]** The system shall verify: `customer balance = total credit sales − total payments`.
2. **[Ubiquitous]** The system shall verify: applying then reversing any transaction restores the original balance.
3. **[Ubiquitous]** The system shall verify: totals are never negative or NaN for any sequence of valid inputs.
4. **[Ubiquitous]** The system shall verify: JSON export followed by JSON import returns identical application data.

## 6. Out of scope

- Inventory/stock tracking and low-stock warnings
- Manual “close account” action
- Backend sync, accounts, login, or cloud backup
- External APIs, analytics, ads, or remote fonts
- Editing/deleting individual transactions through the UI
