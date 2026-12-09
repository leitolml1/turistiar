---
name: "TempoTrip Editorial Travel"
description: "Modern editorial travel guide design system with warm light surfaces, deep teal & sienna accents, Instrument Serif destination titles, Plus Jakarta Sans UI, and JetBrains Mono for schedules and budgets."
---

## Overview

TempoTrip combines the clarity of a precision itinerary planner with the warmth of a modern editorial travel guide. Designed for travelers planning multi-day city trips in natural language, the interface balances calm, paper-like light surfaces with crisp hairline borders, category-coded activity cards, and real-time budget telemetry.

- **Brand Personality:** Editorial, intelligent, calm, and actionable.
- **Design Style:** Modern Editorial Minimalism — generous whitespace, warm light surfaces, hairline borders, and high-contrast typographic hierarchy without visual clutter.

## Colors

The palette pairs a deep editorial teal (`primary`) with a warm sienna (`tertiary`) for seasonal warmth, set against crisp paper-white cards (`surface-container-lowest`) and soft alabaster backgrounds (`surface`). Activity categories and budget thermometer states use distinct semantic hues.

```yaml
colors:
  success: "#15803D"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#B45309"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  cat-culture: "#4338CA"
  cat-culture-bg: "#EEF2FF"
  cat-food: "#B45309"
  cat-food-bg: "#FFFBEB"
  cat-outdoor: "#15803D"
  cat-outdoor-bg: "#F0FDF4"
  cat-nightlife: "#7E22CE"
  cat-nightlife-bg: "#FAF5FF"
  cat-cafe: "#9A3412"
  cat-cafe-bg: "#FFF7ED"
  cat-transit: "#475569"
  cat-transit-bg: "#F1F5F9"
  light:
    primary: "#003A3E"
    on-primary: "#FFFFFF"
    primary-container: "#0F5257"
    on-primary-container: "#C6FAFF"
    secondary: "#4D6264"
    on-secondary: "#FFFFFF"
    secondary-container: "#D0E7E9"
    on-secondary-container: "#1F3436"
    tertiary: "#50290C"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFEDE4"
    on-tertiary-container: "#4D2609"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFFFFF"
    on-background: "#191C1C"
    surface: "#FFFFFF"
    surface-dim: "#F4F4F5"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAFAFA"
    surface-container: "#F4F4F5"
    surface-container-high: "#E4E4E7"
    surface-container-highest: "#D4D4D8"
    on-surface: "#191C1C"
    surface-variant: "#E4E4E7"
    on-surface-variant: "#404849"
    outline: "#71717A"
    outline-variant: "#E4E4E7"
    inverse-surface: "#2E3131"
    inverse-on-surface: "#EFF1F1"
    inverse-primary: "#96D0D6"
  dark:
    primary: "#96D0D6"
    on-primary: "#00363A"
    primary-container: "#0F5257"
    on-primary-container: "#C6FAFF"
    secondary: "#B4CBCD"
    on-secondary: "#1F3436"
    secondary-container: "#384D4F"
    on-secondary-container: "#D0E7E9"
    tertiary: "#F8B991"
    on-tertiary: "#4D2609"
    tertiary-container: "#6B3F20"
    on-tertiary-container: "#FFDBC7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111414"
    on-background: "#E1E3E3"
    surface: "#111414"
    surface-dim: "#111414"
    surface-bright: "#373A3A"
    surface-container-lowest: "#0C0F0F"
    surface-container-low: "#191C1C"
    surface-container: "#1D2020"
    surface-container-high: "#282A2B"
    surface-container-highest: "#323535"
    on-surface: "#E1E3E3"
    surface-variant: "#404849"
    on-surface-variant: "#BFC8C9"
    outline: "#899293"
    outline-variant: "#404849"
    inverse-surface: "#E1E3E3"
    inverse-on-surface: "#2E3131"
    inverse-primary: "#2B676C"
```

## Typography

TempoTrip uses a three-font editorial system: **Instrument Serif** gives destination titles and hero statements the authority of a printed travel journal; **Plus Jakarta Sans** keeps UI controls, descriptions, and navigation clean and legible; **JetBrains Mono** renders schedules, transit durations, and USD budgets with tabular precision.

```yaml
typography:
  display-lg:
    fontFamily: "Instrument Serif"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 62px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Instrument Serif"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

Desktop layouts use a **Fixed-Max-Width Grid** (max 1280px) for the conversational search home and a **60/40 Split View** for the itinerary workspace (60% vertical timeline, 40% sticky synchronized map). On mobile (`390px`), the itinerary collapses to a single-column layout with `Timeline / Mapa` tabs and a sticky budget header. All spacing follows an 8px base rhythm with 4px half-steps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

TempoTrip uses **low-contrast hairline outlines** (`outline-variant`) paired with **tonal surface layering** (`surface` → `surface-container-low` → `surface-container-lowest`). Cards sit flush on the canvas with crisp 1px borders and subtle hover elevation rather than heavy drop shadows. Sticky headers and floating map controls use a soft, diffused shadow to separate from scrolling timeline content.

## Shapes

Corners are refined and approachable — soft enough to feel editorial, structured enough for dense schedule cards. Pills (`full`) are reserved for suggestion chips, weather badges, and category tags.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and purposeful: switching days, swapping a stop for its budget alternative, or hovering a timeline card to center the map pin uses short ease-out transitions without layout thrashing.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, knowledgeable local concierge — clear, practical, and free of hype.
- **Capitalisation:** Sentence case for UI labels, descriptions, and badges; Title Case for city/destination names and neighborhood titles.
- **Button and action labels:** Verb-led outcomes (`"Optimizar Presupuesto"`, `"Compartir Itinerario"`, `"Generar Itinerario"`, `"Cambiar por opción económica"`).
- **Numbers, dates, and units:** Tabular numerals (`tabular-nums`) for all USD amounts (`$320 USD`), times (`10:00 – 12:00`), and transit durations (`12 min`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
