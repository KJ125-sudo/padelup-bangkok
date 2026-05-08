# UX/UI System

## Style name

Athletic Premium Dark.

## Feel

Premium, quick, sporty, adult, clean. Avoid childish sports app energy. Avoid cheap neon. Avoid generic template UI.

## Core surfaces

- Dark hero and onboarding surfaces
- Light app body for content-heavy screens
- Glass overlays for map/detail moments
- Layered white cards with soft depth

## Typography

Target:

- Outfit for general UI
- DM Mono for times, scores, ratings, booking IDs, stats

Fallback:

- System sans for UI
- Monospace for number blocks

## Signature component: scoreboard time

Use as a fixed card block:

```text
19
30
```

It should feel like a scoreboard, not a label.

## Skill pills

All levels use one visual treatment. Do not colour-code every level differently in the first premium pass. The app should feel calmer and more cohesive.

Recommended:

- Light cream background
- Thin border
- Dark text
- Optional lime dot/accent

## Cards

Cards should use:

- Large radius
- Clear hierarchy
- Soft shadow
- Slight pressed state
- Strong left-hand time block
- Content on right

## Map

Map language:

- Teal location accents
- Custom SVG court pins
- Game count badge in DM Mono
- Glass overlay cards

## Motion

Use only where it helps:

- Card stagger on feed load
- Step transitions on create flow
- Overlay slide/fade
- Subtle press state

Do not over-animate.
