# Prototype Function Sweep

Date: 2026-05-09

Purpose: confirm the current prototype has a visible demo home for the core user functions before backend work starts.

## Demoed in the app

### Games

- Games feed with filters for all games, today, near me, and open games.
- List/map toggle on the Games screen.
- Joined games sort to the top of the list.
- Joined game cards use a deeper blue treatment, glow, countdown copy, chat action, and check-in action.
- Open games show available spots, player avatars, price per player, and route to game detail.
- Map mode shows venue pins, game counts, venue summary, and a route into the next game.

### Game detail

- Game detail route for each seeded or created game.
- Player list with open spot states.
- Trust/rating summary without exposing no-show visuals.
- Join flow is multi-step: tap join, review match summary, then confirm with `Join and pay`.
- Game tools stay hidden until the user has joined.
- Joined-game tools are demoed: ticket reference, reminder toggle, group chat route, check-in toggle, and split preview.
- Split preview has a local confirm state.

### Host

- Guided create-game flow for area, court, date/time, duration, skill, player count, and confirmation.
- Created games are added to the local feed.
- Date options are generated from the current day so the demo does not drift stale.

### Chat

- Match chat screen with game threads.
- Game detail and joined cards can open the relevant chat thread.
- Quick replies add local messages to the selected thread.

### You

- Profile dashboard with rating, played games, streak-style chart, upcoming games, and game history.
- Avatar creator with local visual options.
- Game history actions for adding scores, rating opposition, and replaying a game.
- Replay creates a new local game after a confirmation step.
- Alerts/preferences/favourite play settings are selectable in local state.
- Friends list supports remove and restore.
- Player cards open profile detail modals and demo invite actions.

## Intentionally local/mock

- Authentication and user accounts.
- Database persistence.
- Real venue availability.
- Payments and split settlement.
- Calendar/reminder integration.
- Realtime chat.
- Push/email notifications.
- Map provider and device geolocation.
- Ranking and rating calculations.
- Ticket QR/check-in verification.
- Friend graph and invitations.

## Backend build targets

- Supabase project setup, environment config, schema migrations, and typed client.
- User accounts, profile records, and avatar persistence.
- Game records, join records, capacity checks, and host ownership.
- Payment intent, join payment, refunds/cancellations, and split status.
- Realtime match chat with membership permissions.
- Reminder and notification jobs.
- Venue/court availability data.
- Check-in state, attendance verification, and ranking effects.
- Score records, opposition ratings, and rating/ranking rules.
- Friends, invites, blocks, and profile visibility.

## Sweep notes

- The hidden Discover tab now redirects to Games, which matches the decision to fold discovery into the Games map toggle.
- Primary app buttons and cards have active handlers or route targets.
- Visible `mock`, `later`, and `local only` text remains only where the prototype needs to be honest about backend services.
- Older planning docs still contain some historical wording from the starter phase; use this sweep as the current functional handoff for backend planning.
