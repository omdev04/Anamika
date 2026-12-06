---
name: "Anamika Garments — Medical & Professional Apparel Design System"
description: "Clean, trustworthy medical-professional e-commerce design system for Anamika Garments (Pune), pairing Midnight Navy and Clinical Teal with Soft Mint and Warm White."
---

## Overview

Anamika Garments crafts and sells medical, nursing, dental, student, and industrial apparel across India—anchored by the brand promise of **Style | Comfort | Confidence**. The interface is designed for busy doctors, nurses, paramedical staff, medical students, and hospital procurement teams ordering from desktop or mobile.

The visual direction blends **Corporate / Modern** clarity with **warm editorial restraint**: generous Warm White (`#FAFAF7`) breathing room, crisp Midnight Navy (`#0B1F3A`) structural framing, Clinical Teal (`#0F766E`) primary actions, and Soft Mint (`#E6F4F1`) tonal containers. Product photography sits on clean neutral backdrops with clear size-wise INR pricing, interactive colour swatches, and unambiguous no-return size-check notices.

## Colors

The palette preserves Anamika Garments' specified brand colours verbatim and pairs them with tonal spreads for accessible text, borders, and surface hierarchy:

- **Midnight Navy (`#0B1F3A`):** Header, footer, and primary headings. Conveys clinical authority and trust.
- **Clinical Teal (`#0F766E`):** Primary buttons, links, active states, and highlights.
- **Soft Mint (`#E6F4F1`):** Section backgrounds, category tiles, and tonal feature cards.
- **Warm White (`#FAFAF7`):** Main page background for a human, glare-free reading experience.
- **Charcoal (`#1F2937`):** Primary body copy.
- **Muted Coral (`#E07A5F`):** Sale and offer badges only (paired with deep `#3C0800` text for WCAG AA contrast).

```yaml
colors:
  midnight-navy: "#1A234E"
  clinical-teal: "#0F766E"
  soft-mint: "#A6DCD4"
  blush-lilac: "#E2CFEA"
  on-blush-lilac: "#1A234E"
  warm-white: "#E5E8EE"
  charcoal: "#1F2937"
  muted-coral: "#E07A5F"
  gold-accent: "#C59B27"
  warm-gold: "#E8C56B"
  on-warm-gold: "#1A234E"
  success: "#0F766E"
  on-success: "#FFFFFF"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  light:
    primary: "#1A234E"
    on-primary: "#FFFFFF"
    primary-container: "#E2CFEA"
    on-primary-container: "#1A234E"
    secondary: "#A6DCD4"
    on-secondary: "#0B1F3A"
    secondary-container: "#D8F0EC"
    on-secondary-container: "#0B1F3A"
    tertiary: "#E07A5F"
    on-tertiary: "#3C0800"
    surface: "#E5E8EE"
    surface-container-low: "#F4F5F7"
    surface-container: "#D8F0EC"
    surface-container-highest: "#FFFFFF"
    on-surface: "#1A234E"
    on-surface-variant: "#4B5568"
    outline: "#6B7280"
    outline-variant: "#D1D5DB"
```

## Typography

**Poppins** gives headings, product titles, and navigation a confident, geometric warmth, while **Lato** provides high legibility for product descriptions, size charts, and checkout notices. **Spline Sans Mono** is reserved for SKU codes, order IDs, and tabular measurements.

```yaml
typography:
  display-lg:
    fontFamily: "Poppins"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Poppins"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Poppins"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Poppins"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.15px
  headline-sm:
    fontFamily: "Poppins"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Poppins"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Poppins"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Lato"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Lato"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Lato"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Poppins"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Poppins"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.25px
  label-sm:
    fontFamily: "Poppins"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The desktop web layout uses a **Fixed-Max-Width Grid** (`max-w-7xl`, 1280px) with 12 columns and `24px` gutters, collapsing cleanly to 2-column product grids on tablet and 1–2 column stacks on mobile. Sections alternate between Warm White (`#FAFAF7`) and Soft Mint (`#E6F4F1`) with `48px`–`64px` vertical rhythm.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 56px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on **tonal surface contrast** (`#FAFAF7` -> `#FFFFFF` -> `#E6F4F1`) and **1px crisp hairline borders** (`outline-variant: #D9E5E2`), avoiding heavy drop shadows. Elevated popovers (size chart modal, dropdown menus) use a subtle, diffused navy-tinted shadow (`0 12px 32px -8px rgba(11, 31, 58, 0.12)`).

## Shapes

Corner radii are approachable yet structured: `8px` for buttons and form inputs, `12px` for product cards and banners, `16px` for hero containers, and `9999px` (pill) for colour swatches, category pills, and offer badges.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 16px
  lg: 24px
  xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Transitions are crisp and purposeful (`150ms` ease-out for hover states, colour swatch selection, and button feedback; `250ms` cubic-bezier for drawer/modal entrances). Nothing loops or animates layout properties.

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
```

## Voice & Content Strategy

- **Tone:** Warm, practical, trustworthy, and respectful of medical professionals' time. No AI buzzwords ("elevate", "reimagine", "seamlessly").
- **Currency & Units:** All prices in Indian Rupees (`₹1,050`, `₹600`) with `tabular-nums`. Sizes follow Indian medical apparel standards (`30–48` for aprons, `S/M` to `4XL/5XL` for scrubs & uniforms).
- **Mandatory Business Rule:** Always display the clear, polite notice *"No replacement or return. Please check the size chart before ordering."* on product pages and checkout.
- **Do's and Don'ts:**
  - Do use real Material Symbols Outlined icons (`snake_case` ligatures) and authentic medical photography.
  - Do not use emojis as UI icons.
  - Do not use Muted Coral (`#E07A5F`) for general buttons—reserve it strictly for sale/offer badges.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
