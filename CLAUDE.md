# CLAUDE.md — PadelUp Bangkok Build Instructions

You are helping build the PadelUp Bangkok Expo prototype.

The main source of truth is `README.md`. Read it first.

## Build posture

This is a UX/UI-first prototype. The aim is to create a premium mobile app experience before backend functionality is implemented.

Do not treat this as a backend build. Do not over-engineer.

## Design north star

Athletic Premium Dark — Strava × Airbnb × Whoop.

Key visual signatures:

- Lime accent `#c6ff3d`
- Teal location accent `#3dffc6`
- Dark-first premium hero/overlay surfaces
- Clean light app body for content clarity
- DM Mono-style numbers and times
- Outfit-style UI copy and headings
- Stacked scoreboard time on game cards
- Layered cards, subtle shadows, premium spacing
- Smooth, controlled motion

## Critical UX requirement

The stacked game time display is a product signature.

Game card time must appear as:

```text
19
30
```

Do not show time as a normal inline text label on the main game cards.

## Development rules

- Build sprint by sprint
- Do not implement backend services
- Use static dummy data
- Mock system interactions with toasts, modals, and local UI state
- Keep components simple and reusable
- Centralise styles in `src/styles/tokens.ts`
- Do not add new dependencies without explaining why
- Do not edit unrelated files
- Stop after completing each sprint and summarise what changed

## Do not build yet

Unless explicitly instructed, do not build:

- Admin panel
- Real authentication
- Real payments
- Real email
- Real calendar integration
- Real chat backend
- Real map provider
- Real database

## Immediate priority

Sprint 1 is the Games feed UX/UI:

- Premium app shell
- Games tab
- Game card design
- Stacked scoreboard time
- Unified skill pill
- Dummy data rendering
- Filter chips
- Card motion if feasible

