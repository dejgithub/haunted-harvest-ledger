---
inclusion: always
description: Product mission, target users, offline-first rule, and functional-spooky design principle
---

# Product steering — Haunted Harvest Ledger

## Mission

Haunted Harvest Ledger is a paper-replacement ledger for small farmers and shopkeepers. It records sales, expenses, and customer debts, and keeps every record on the device.

The product must stay simple enough for a first-time smartphone user on a low-end Android phone, with no account, no backend, and no reliance on a connection.

## Target users

- Small farmers and village shopkeepers.
- People who currently keep records on paper or in memory.
- Users with unreliable or expensive internet.
- Users on low-end Android phones with limited storage and battery.
- Users who need English or Amharic (`አማርኛ`).
- Users who need to know who owes them money and whether a debt is overdue.

Design for short sessions, large tap targets, clear labels, and immediate feedback. Avoid workflows that require typing more than necessary or navigating deep menus.

## Offline-first principle

The app is **local-first by default**. The network is not part of the data model.

- IndexedDB is the source of truth.
- The app must work fully offline after the first successful load.
- The service worker precaches the app shell, all screens, icons, manifest, CSS, and JS.
- There is no backend, no login, no sync server, and no external API call.
- The status badge must clearly say **Offline mode** when offline and **Online · local only** when online; this prevents users from assuming records are being synced.
- JSON and CSV export are the only ways data leaves the device, and only when the user explicitly downloads a file.
- JSON import replaces local data only after validation and user intent.

When adding a feature, ask: “Does this still work with no network and no server?” If not, do not add it without explicit approval.

## Every spooky element must have a function

Halloween styling is not decoration for its own sake. Each spooky element must communicate real state or trigger a real action.

| Element | Required meaning |
| --- | --- |
| Ghost beside a customer | The debt is overdue; glow/opacity increase with overdue age |
| Tombstone card | A debt is fully settled and belongs in the Graveyard |
| Candles | Monthly profit health; fewer lit candles mean lower profit |
| Candlelit dark theme | Readable, high-contrast background for long manual entry sessions |
| Offline badge | Actual browser connectivity state |
| Subtle flicker/hover | Reinforces “alive” theme without distracting from data entry |

Do not add bats, cobwebs, jumpscares, or decorative motion that do not convey state or aid navigation.

## Scope boundaries

Confirmed decisions:

- **No stock/inventory tracking.** Candles reflect profit only.
- **No manual “close account” action.** The Graveyard lists fully settled debts only.
- No accounts, cloud backup, analytics, ads, remote fonts, or third-party scripts.
- Do not edit or delete individual transactions through the UI unless explicitly requested.

Ask before adding any feature not already requested or confirmed.

## Product behavior rules

- Money amounts are positive, finite, and limited to two decimal places.
- A credit sale requires a customer; other transaction customers are optional.
- Customer balance is derived: `credit sales − payments`, never stored.
- Payments cannot exceed the outstanding balance.
- Overdue status is calculated from the oldest unpaid credit sale using FIFO payment allocation.
- Reporting uses `sale + credit_sale` as income; payments reduce debt and are not counted again as income.
- The dashboard must never show NaN or broken empty states.

## Tone

Friendly, calm, and practical. The Halloween language should be light and helpful, never alarming. A settled debt “rests” in the Graveyard; an overdue debt gets a ghost that reports its age. The user’s financial state is always more important than the theme.
