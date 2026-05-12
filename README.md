# PadelUp Bangkok

> Find your 4th. Premium pick-up padel for Bangkok.

This repo is the clean starter project for the PadelUp Bangkok prototype. It is intentionally fresh: no old HTML prototype, no legacy UI assumptions, and no backend implementation at this stage.

The priority is to build the UX/UI properly first, then layer in functionality later.

---

## Product intent

PadelUp helps players in Bangkok find open padel games, join groups, host their own matches, replay previous games, and build trusted playing circles.

The app should feel premium, athletic, fast, and social. Not like a booking form. Not like a basic marketplace. More like a polished sports utility for people who play regularly.

Think:

- Strava for sporting intent and rhythm
- Airbnb for clean discovery and card UX
- Whoop for performance/reliability data
- A padel scoreboard for the visual signature

---

## Design direction

### Core style

**Athletic Premium Dark**

The app should use a dark-first brand layer with a clean app body. Use dark surfaces for splash, hero, onboarding, overlays, map moments, and premium highlight areas. Use light surfaces for the main app body where content needs clarity.

### Brand colours

```ts
lime: '#c6ff3d'      // signature brand accent
teal: '#3dffc6'      // map/location/accent secondary
ink: '#07100b'       // premium dark base
charcoal: '#111814'  // card and hero dark
cream: '#f6f7f2'     // light app background
white: '#ffffff'
muted: '#78857d'
line: '#e2e7df'
warning: '#ff7a59'
gold: '#f5c451'
```

### Typography

Use the following direction even if the first build uses system fonts before font loading is added:

- **Outfit** for UI text, headings, buttons, tabs, profile content
- **DM Mono** for times, scores, stats, ratings, booking IDs, map game-count badges

Numbers should feel intentionally designed. The time display is a product signature, not just a data label.

---

## Unforgettable UI signature

### Stacked scoreboard time

Every game card should use a stacked time block:

```text
19
30
```

Rules:

- Hour on top, minutes below
- DM Mono or mono fallback
- Large, confident, scoreboard-style
- Approximately 30% larger than normal card time text
- Aligned as a fixed-width block on the left side of game cards
- Should feel like the visual anchor of the Games feed
- Date/day can sit nearby as small supporting text

This is one of the defining PadelUp design assets. Do not reduce it to a normal timestamp.

---

## Motion direction

Use motion carefully. It should feel premium, not gimmicky.

Desired motion:

- Splash/onboarding: animated court-line SVG drawing in lime
- Games feed: card staggered entry
- Create flow: smooth horizontal step transitions
- Buttons/cards: small press scale and subtle perspective lift
- Map: smooth pin clustering and expand interaction
- Modals/overlays: glassmorphism fade + slide

Avoid cheap bouncing, excessive animation, or anything that slows the user down.

---

## UX principles

1. **Fast to understand**  
   A user should know what games are available within five seconds.

2. **Fast to join**  
   Joining a game should feel obvious and low-friction.

3. **Hosting should feel guided**  
   The create-game flow should be one decision per screen, not a long form.

4. **Reliability should be visible**  
   Ratings, no-shows, check-ins, and played-history should reward good users.

5. **Social trust matters**  
   Users should see who they know, who they have played with, and who is reliable.

6. **Map view should feel useful**  
   The map is for spotting nearby games, not decoration.

---

## App structure

This is an Expo Router starter structure.

```text
app/
  _layout.tsx
  (tabs)/
    _layout.tsx
    index.tsx        # Games feed
    create.tsx       # Host game step flow
    profile.tsx      # You page
    discover.tsx     # Redirects to Games; discovery lives in map toggle
    chat.tsx         # Match chat prototype
  game/
    [id].tsx         # Game detail and join flow
    [id]/pay.tsx     # Payment split prototype

src/
  components/        # Reusable UI components
  data/              # Dummy seed data
  hooks/             # App hooks
  store/             # Zustand state/store
  styles/            # Tokens and theme
  utils/             # Helpers

docs/
  Product and build documentation
```

---

## Sprints

### Sprint 0 — Project setup and design foundation

Goal: make the project ready for a proper premium UX/UI build.

Build:

- Expo Router shell
- Bottom tab structure
- Theme tokens
- Typography plan
- Dummy data model
- Reusable card/button/screen components
- No backend
- No real auth
- No real email/payment/calendar/chat

Success criteria:

- Project runs locally
- Main tabs exist
- Tokens are centralised
- Dummy data is easy to change
- UI direction is clearly visible from the first screen

---

### Sprint 1 — Games feed UX/UI

Goal: make the Games page feel premium and distinctive.

Build:

- Premium game cards
- Stacked scoreboard time display
- Unified skill pill style
- Open spot indicators
- Player avatars/initials
- Price per player
- Date/day grouping or strong visual hierarchy
- Filter chips
- Card stagger animation
- Empty state

Do not build:

- Real search
- Real map logic
- Backend filtering

Success criteria:

- Games feed looks like the flagship screen
- Time display is instantly recognisable
- Cards feel athletic, premium, and easy to scan

---

### Sprint 2 — Create game step flow

Goal: replace form-style hosting with a guided full-screen flow.

Steps:

1. Choose area
2. Choose court
3. Choose date and time
4. Choose duration
5. Choose skill level
6. Choose players needed, starting at 1 and adjustable up to 4
7. Confirm game

UX rules:

- One decision per screen
- Large touch targets
- Smooth transitions
- Clear progress indicator
- Confirm screen should feel like a booking summary/ticket preview

Do not build:

- Real court availability
- Real venue booking
- Real payment

Success criteria:

- Hosting a game feels guided and premium
- User never sees a long form
- The flow can later support vouchers, ratings, and preferred courts

---

### Sprint 3 — You page / profile UX

Goal: make the user profile feel like a personal playing hub.

Build:

- Player header with rating
- Games played stats
- Reliability/player rating number
- Progress to next rating increase
- Upcoming games section
- Past games section
- Replay past game flow
- Preferred court section
- Game alerts toggle
- Friends section
- Player cards and profile detail modal
- Rewards/progress summary
- Avatar creator

Replay flow:

- User picks a past game
- Previous court, duration, skill level, and player setup are carried forward
- Replay is confirmed before a new local game is created
- New replay games are added back into the Games feed

Success criteria:

- The You page feels useful, not just decorative
- Replay flow clearly reduces friction
- Rating/reliability becomes part of the product experience

---

### Sprint 4 — Game detail, reminders, and chat prototype

Goal: make individual game pages feel trustworthy and actionable.

Build:

- Game detail screen
- Player list/player cards for known players
- Multi-step join game CTA
- Confirmation ticket with unique booking ID
- Add-to-calendar/reminder mock CTA
- Group chat route once joined
- Check-in action for upcoming joined games
- Split preview and local confirmation state

Do not build:

- Real email
- Real calendar integration
- Real chat backend
- Real check-in enforcement

Success criteria:

- Joining/creating a game gives the user confidence
- Mock booking ticket looks credible
- Future backend functionality has clear UI spaces

---

### Sprint 5 — Map view prototype

Goal: give users a strong location-based way to discover games.

Build:

- Toggle between list and map on Games page
- Custom SVG court pins
- Pin count badge showing number of games at that court
- Local demo map frame for Bangkok venues
- Court overlay with game cards
- Teal accent for map/location elements
- Smooth cluster expand interaction, mocked if needed

Do not build:

- Real GPS permissions
- Real map provider integration unless explicitly approved
- Real geolocation services

Success criteria:

- Map view feels like a proper product feature
- Court pins are visually distinctive
- User can understand games near them quickly

---

### Sprint 6 — Admin prototype, later only

Goal: create a separate admin experience after the user app UX is strong.

Do not start this until the user-facing UX is approved.

Future admin features:

- Password-protected admin entry, mocked
- Bookings list
- User list
- User edit/block controls
- No-show tracking
- Monthly games dashboard
- Active users dashboard
- Most active user
- Most booked court
- Area heat map/mock zone map

---

## Feature backlog

Later functionality to design/build after UX/UI foundation:

- Booking confirmation email mock
- Unique ticket/booking ID
- Calendar/reminder integration
- Group chat
- Check-in by other players only
- No-show logic
- Auto-ban after three no-shows
- Player reliability rating
- Game score entry
- Opposition rating
- Rating visibility toggle
- Preferred court alerts
- Favourite times/locations
- Rewards score
- Free court voucher after 5 games at same court
- Avatar builder
- Admin site

---

## Guardrails for Claude Code / Codex

When using an AI coding tool:

- Read `README.md`, `CLAUDE.md`, and `AGENTS.md` first
- Do not rebuild the project from scratch once implementation starts
- Do not add backend services unless explicitly requested
- Do not add real payments, real chat, real email, real calendar, real auth, or real map provider without approval
- Use dummy data and mocked interactions
- Focus on UX/UI polish first
- Build in sprints
- Stop after each sprint and ask for review
- Do not over-engineer
- Do not create Frankenstein

---

## Local setup

```bash
npm install
npx expo start
```

Press `i` for iOS simulator, `a` for Android, or scan the QR with Expo Go.

---

## First prompt for Codex / Claude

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
