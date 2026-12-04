---
inclusion: always
description: Visual palette, typography, accessibility, and animation guidelines
---

# Design steering — Haunted Harvest Ledger

## Visual direction

Dark, candlelit, warm, and readable. The interface should feel haunted but calm. Data entry clarity comes first; theme comes second.

Use the existing Tailwind tokens instead of ad-hoc hex values.

## Color palette

| Token | Hex | Role |
| --- | --- | --- |
| `night` | `#120b1a` | Page background and dark surfaces |
| `crypt` | `#1d1230` | Card background |
| `fog` | `#f5e9df` | Primary text |
| `muted` | `#c9b8d6` | Secondary text and labels |
| `flame` | `#ff9d3d` | Primary action and highlight |
| `ember` | `#ffcf80` | Emphasized numbers, headings, focus |
| `wand` | `#b98bff` | Secondary accent, ghosts, candles when dim |
| `danger` | `#ff8d8d` | Expenses, losses, errors, offline state |

Usage rules:

- Primary buttons use `flame` background with `night` text.
- Headings and key totals use `ember`.
- Expenses, negative profit, validation errors, and offline status use `danger`.
- Ghosts use `wand`; their glow/opacity changes with overdue age.
- Never place `muted` text on `muted`-like backgrounds.
- Keep adjacent text at WCAG AA contrast even when an icon fades.

## Typography

- Font stack: `system-ui`, `-apple-system`, `Segoe UI`, `Roboto`, `sans-serif`.
- No remote fonts, icon fonts, or webfont downloads.
- Body text uses `text-base` on inputs to avoid iOS zoom.
- Labels use `text-sm`; supporting metadata uses `text-xs`.
- Headings: screen titles `text-2xl`, section titles `text-lg`, card titles `text-base` or smaller.
- Numbers use `tabular-nums` so columns align while values change.
- Amharic uses the same sizes and line heights; give strings room to wrap instead of truncating critical information.

## Layout

- Single-column flow, max width `640px`, centered.
- Bottom navigation has five equal targets and stays reachable with one thumb.
- Use `card` for primary sections and `soft-card` for nested summary blocks.
- Keep form labels above inputs.
- Preserve `env(safe-area-inset-bottom)` for the bottom nav on notched phones.
- Content needs bottom padding so the nav never covers it.

## Accessibility rules

- All text/background combinations must meet WCAG AA contrast.
- Every interactive target must be at least `44 × 44` CSS pixels.
- Every input needs a visible label.
- Icon-only controls need an accessible name via `aria-label`.
- Decorative SVGs use `aria-hidden="true"`.
- Status and toast messages use `role="status"` and `aria-live="polite"`.
- Validation errors are shown inline and linked with `aria-describedby` / `aria-invalid`.
- Current navigation item uses `aria-current="page"`.
- Toggle groups use `aria-pressed`; disclosure buttons use `aria-expanded`.
- Do not rely on color alone: pair red with the word or icon meaning, pair lit candles with a text label, and pair ghosts with overdue day text.
- Keep the app usable at 320 px width.
- Respect `prefers-reduced-motion` and the in-app reduced-motion setting.

## Ghost visual states

The ghost icon conveys overdue age, and its text label carries the exact day count.

| Excess over threshold | Level | Treatment |
| --- | --- | --- |
| 1–6 days | 1 | `opacity-80`, soft `wand` glow |
| 7–30 days | 2 | `opacity-60`, medium glow |
| 31+ days | 3 | `opacity-45`, strongest glow |

Only the icon fades. The label remains `fog` or `muted` on a dark surface and stays readable.

## Candle visual states

Three candles represent monthly profit health and must always have a visible text label.

| Condition | Lit candles | Treatment |
| --- | --- | --- |
| Profit ≥ 25% of income | 3 | `flame` flames, `fog` bodies, `shadow-candle` |
| Profit > 0 | 2 | Same lit treatment for two candles |
| Profit = 0 | 1 | One lit candle, remainder dim |
| Profit < 0 | 0 | All candles dim with `wand/25` and `muted/15` |

Do not use candles for stock or any other signal.

## Animation guidelines

- Animations must be subtle and short:
  - Candle flicker: `2.4s ease-in-out infinite`, opacity/scale only.
  - Ghost hover: `3.2s ease-in-out infinite`, small vertical translate only.
  - Interactive transitions: `150ms` color/background change.
- No flashing, parallax, page transitions, confetti, bouncing numbers, or autoplaying sound.
- Never animate layout in a way that moves a target away from a finger.
- Animations must not block reading or data entry.
- Respect reduced motion in both places:
  - `.reduce-motion` class applied from the user setting.
  - `@media (prefers-reduced-motion: reduce)`.
- In reduced motion, set animation/transition duration to `0.01ms` and iteration count to 1.
- Keep functional state visible without animation: a dim candle is still visibly dim, and an overdue ghost still shows its day count.
