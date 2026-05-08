# Start Prompts

## First audit prompt

```text
Read README.md, CLAUDE.md, AGENTS.md, and the docs folder first.

Do not edit anything yet.

Tell me:
1. What this project is
2. What screens need to be built
3. What files currently exist
4. Whether any current files conflict with the README brief
5. Your recommended Sprint 1 implementation plan focused only on UX/UI

Do not build backend functionality. Do not add real email, payment, calendar, chat, auth, or map services.
```

## Sprint 1 build prompt

```text
Proceed with Sprint 1 only.

Focus on the Games feed UX/UI:
- premium layout and visual hierarchy
- stacked scoreboard time card treatment
- unified skill pill style
- filter chips
- open spot/player indicators
- price per player
- polished spacing, shadows, and card styling

Use dummy data only.
Do not build backend, admin, real chat, real payments, real email, real calendar, or real map services.
Stop after Sprint 1 and summarise what changed.
```

## Sprint 2 build prompt

```text
Proceed with Sprint 2 only.

Replace the create screen skeleton with a full-screen guided create-game flow:
1. Choose area
2. Choose court
3. Choose date and time
4. Choose duration
5. Choose skill level
6. Choose players needed from 1 to 4
7. Confirm game

Use local state and dummy data only.
Do not build real booking or availability logic.
Stop after Sprint 2 and summarise what changed.
```
