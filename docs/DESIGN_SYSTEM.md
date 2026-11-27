# Design System — Wordpace

## Philosophy

Combine editorial typography, modern SaaS usability, professional educational interfaces, and cinematic motorsport aesthetics. Favour restraint over decoration.

**Do:**
- Intentional whitespace
- Strong typography hierarchy
- Asymmetrical editorial layouts
- Thin, subtle borders
- Consistent spacing
- Responsive layouts
- Accessible interactions
- Restrained accent colours
- Smooth, meaningful micro-interactions

**Don't:**
- Generic AI-generated dashboard designs
- Excessive cards and rounded containers
- Excessive gradients and glowing borders
- Random decorative icons or emoji cars
- Placeholder buttons that do nothing
- Excessive animation that interferes with typing

---

## Colour palette

| Token | Hex | Usage |
|-------|-----|-------|
| `midnight` | `#0B0B0C` | Page background |
| `surface` | `#151517` | Card / surface background |
| `surface-elevated` | `#1C1C1F` | Elevated cards, tags, badges |
| `white` | `#FFFFFF` | Primary text, headings |
| `muted` | `#999999` | Secondary text, labels |
| `lime` | `#C6F432` | Primary accent, CTAs, active states |
| `subtle` | `rgba(255,255,255,0.08)` | Borders, dividers |
| `border-muted` | `#2A2A2E` | Secondary structural borders |

Use Tailwind token names (`bg-midnight`, `text-lime`, `border-subtle`) in class strings. Import from `src/styles/tokens.ts` only when needed in runtime logic.

---

## Typography

| Token | Family | Usage |
|-------|--------|-------|
| `font-display` | Space Grotesk | Headings, logo, display text |
| `font-body` | Inter | Body text, UI labels, navigation |
| `font-mono` | JetBrains Mono | Typing passages, code, metrics |
| `font-serif` | Instrument Serif | Editorial accents, taglines |

### Scale

| Class | Size | Usage |
|-------|------|-------|
| `text-hero` | 80px | Hero headline |
| `text-display` | 48px | Page titles |
| `text-heading` | 36px | Section headings |
| `text-subheading` | 24px | Sub-sections |
| `text-base` | 16px | Body text |
| `text-sm` | 14px | Labels, nav items |
| `text-xs` | 12px | Captions, metadata |

---

## Components

### Button

Variants: `primary`, `secondary`, `ghost`
Sizes: `sm`, `md`, `lg`

```tsx
import { Button } from '@/components/ui/Button'

<Button variant="primary" size="lg">Start writing</Button>
<Button variant="secondary">Enter arena</Button>
```

---

## Spacing

Use Tailwind's default spacing scale plus custom extensions: `18` (4.5rem), `22` (5.5rem), `26` (6.5rem), `30` (7.5rem).

---

## Animation

| Token | Duration | Usage |
|-------|----------|-------|
| `animate-fade-in` | 600ms | Entry fade |
| `animate-slide-up` | 600ms | Entry slide + fade |

Transitions use `transition-colors`, `transition-all`, or `transition-transform` with Tailwind defaults.

---

## Borders

Use `border-subtle` for all structural dividers. Never use visible/coloured borders for decoration.

---

## Authentication & Community UI Patterns (Phase 5)

### Authentication Split Layout
- 50/50 split on desktop displays (`md:grid-cols-2`).
- Left side: Editorial brand narrative with `bg-surfaceElevated`, Space Grotesk headline, and security policy explainers.
- Right side: Clean minimal input hierarchy with `bg-midnight` form fields, `border-subtle` focus states, and password visibility toggles.
- Passphrase Meter: Dynamic indicator rewarding passphrases exceeding the 15-character security threshold.

### Community & Dashboard Cards
- Personalized greetings with initial avatars colored in `text-lime` and `border-lime/30`.
- Metric summary cards with tabular JetBrains Mono typography for Net WPM, accuracy, and count totals.
- Social friend list rows featuring status pills, accept/decline actions, and user blocking controls.
