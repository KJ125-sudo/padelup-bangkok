# Backend Setup

The first backend target is Supabase. This gives the prototype a Postgres database, auth, row-level security, and realtime support for match chat later.

## Local files added

- `src/lib/env.ts` reads public Expo environment variables.
- `src/lib/supabase.ts` creates the typed Supabase client.
- `src/lib/database.types.ts` defines the first typed database contract.
- `src/hooks/useAuth.tsx` owns session loading, signup, login, and sign out.
- `src/components/AuthScreen.tsx` renders the email/password auth screen.
- `supabase/migrations/0001_initial_schema.sql` creates the foundation tables and RLS policies.
- `supabase/migrations/0002_seed_venues.sql` seeds the Bangkok venue list.

## Required environment variables

Copy `.env.example` to `.env` and set:

```bash
EXPO_PUBLIC_SUPABASE_URL=your-project-url
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Only use the anon key in the Expo app. Service role keys must never go into the app.

## Initial schema

The foundation schema includes:

- `profiles`
- `venues`
- `games`
- `game_players`

## Auth/current user

The app now shows the auth screen until a Supabase session exists. Once signed in, the prototype loads as before and the You page shows the current backend session email plus a sign-out action.

If Supabase email confirmation is enabled, a new user must confirm their email before they can log in. For faster prototype testing, disable email confirmation in Supabase Auth settings or use an email address you can access.

## Player profiles

The You page now creates or loads the signed-in user's `profiles` row from Supabase.

Persisted fields currently used by the app:

- `display_name`
- `initials`
- `level`
- `rating`
- `games_played`
- `preferred_court_id`
- `avatar`

Avatar changes, display name, level, and preferred court are saved back to Supabase. Rating and games played are read from the profile table but still need the later ranking/game-history backend tasks to update them automatically.

The next app task should load venue data from Supabase before replacing local game data with backend reads.

## Venue database

Venue records are now loaded from Supabase through `src/hooks/useVenues.ts`.

Screens currently using backend venues with local fallback:

- Games feed and map
- Host/create flow
- Game detail
- Split preview
- Match chat
- You page preferred court controls

The local `src/data/venues.ts` seed remains as a fallback so the prototype still works if the backend request fails.

## Games create/read

Hosted games are now saved to Supabase.

Implemented pieces:

- `src/hooks/useBackendGames.ts` loads open/full backend games and their participants.
- `app/_layout.tsx` syncs backend games after login.
- `app/(tabs)/create.tsx` calls the backend hosted-game RPC and creates the host row in `game_players`.
- `src/store/useGameStore.ts` merges backend games into the existing local prototype store.

The demo seed games remain in the feed so the prototype still has useful content while the backend database is sparse. Backend-created games are shown first after sync.

The next app task should move join-game behavior to backend `game_players` records with capacity checks.

## Join game

Backend-created games now use the `public.join_game(uuid)` RPC when a player confirms `Join and pay`.

The RPC:

- requires an authenticated user
- locks the game row while joining
- prevents duplicate joins
- prevents joining a full game
- inserts a `game_players` row for the joining user
- marks the game `full` when the join reaches capacity

The app still allows local-only joining for seed demo games so the prototype remains usable while backend data is sparse.

Apply `supabase/migrations/0003_join_game_rpc.sql` before testing backend joins.

## Joined-game tool permissions

Joined-only tools now check participation before rendering or opening.

Implemented pieces:

- `src/hooks/useGameAccess.ts` checks the signed-in user's `game_players` row for backend games.
- `src/utils/id.ts` centralises UUID detection so the app can distinguish backend games from seed demo games.
- `app/game/[id].tsx` shows ticket, reminder, chat, check-in, and split only when the user is a participant.
- `app/game/[id]/pay.tsx` blocks direct split-preview access for non-participants.
- `app/(tabs)/chat.tsx` only lists backend chat threads for games the user has joined or hosted.

Seed demo games still use local joined state so the prototype remains usable.

## Match chat

Backend game chat now persists to Supabase through `chat_messages`.

Implemented pieces:

- `supabase/migrations/0004_chat_messages.sql` creates the messages table and participant-only RLS policies.
- `src/hooks/useBackendChat.ts` loads, sends, and subscribes to backend match messages.
- `app/(tabs)/chat.tsx` uses backend messages for Supabase game threads and keeps local demo messages for seed games.

Apply `supabase/migrations/0004_chat_messages.sql` before testing backend chat.

## Scores and game history

Backend score saving now uses `game_scores`.

Implemented pieces:

- `supabase/migrations/0005_game_scores.sql` creates the score table and participant-only RLS policies.
- `src/hooks/useBackendGames.ts` syncs completed backend games into Game history and loads the current user's saved backend scores.
- `app/(tabs)/profile.tsx` saves scores to Supabase for backend games and keeps local score saving for seed history.
- `src/store/useGameStore.ts` can merge backend completed games and backend score records into the existing prototype state.

Apply `supabase/migrations/0005_game_scores.sql` before testing backend score saves.

## Ratings and ranking

Opposition ratings now save to Supabase and create early ranking events.

Implemented pieces:

- `supabase/migrations/0006_opposition_ratings.sql` creates `game_opposition_ratings`, `rating_events`, and the `submit_opposition_rating` RPC.
- `submit_opposition_rating` can only be called by a participant in a completed game.
- Rating choices create small profile rating adjustments for opposition players:
  - `soft`: `-0.05`
  - `balanced`: `0`
  - `strong`: `+0.05`
- The adjustment is written to `rating_events` so later ranking logic can audit or recalculate it.
- `app/(tabs)/profile.tsx` saves opposition ratings to Supabase for backend games and keeps local demo behavior for seed games.

Apply `supabase/migrations/0006_opposition_ratings.sql` before testing backend opposition ratings.

## Friends and invites

Backend friend relationships and game invites now have a first implementation.

Implemented pieces:

- `supabase/migrations/0007_friends_invites.sql` creates `friendships`, `game_invites`, and RPCs for friend/invite actions.
- `src/hooks/useFriends.ts` loads backend profiles and friendship state, then exposes send/remove/restore/invite actions.
- `app/(tabs)/profile.tsx` uses backend friends/player cards when real profiles exist, with demo players as fallback.
- Removing/restoring backend friends persists through Supabase.
- Inviting a backend player sends a game invite when you have an upcoming backend game; otherwise it sends a friend request.

Apply `supabase/migrations/0007_friends_invites.sql` before testing backend friends/invites.

## Payments

Payment handling now has a backend-state prototype. This is not a real payment provider integration yet.

Implemented pieces:

- `supabase/migrations/0008_mock_payments.sql` creates `payment_records` and the `confirm_mock_payment` RPC.
- `confirm_mock_payment` can only be called by a participant in the game.
- It writes a succeeded mock payment record and updates the participant's `game_players.payment_status` to `paid`.
- `src/hooks/usePayments.ts` loads payment records and confirms a mock backend payment.
- `app/game/[id]/pay.tsx` shows backend payment status/provider reference for backend games and keeps local split confirmation for seed games.
- `app/game/[id].tsx` now reflects backend split state in Game tools, including paid/pending status and the latest backend payment reference.
- The payment screen copy now presents this as backend payment state, with real provider capture still left for a later integration.

Apply `supabase/migrations/0008_mock_payments.sql` before testing backend payment state.

## Notifications and reminders

Game reminders now have backend state for joined backend games. This stores the user's reminder preference only; real push/email/calendar delivery is still a later integration.

Implemented pieces:

- `supabase/migrations/0009_game_reminders.sql` creates `game_reminders` and the `set_game_reminder` RPC.
- `set_game_reminder` can only be called by a participant in the game.
- It stores one reminder preference per user/game, including enabled state and minutes before start.
- `src/hooks/useReminders.ts` loads and updates the current user's reminder state.
- `app/game/[id].tsx` uses backend reminders for Supabase games and keeps local mock reminders for seed games.

Apply `supabase/migrations/0009_game_reminders.sql` before testing backend reminder state.

## Check-in and attendance

Check-in state now persists to Supabase for backend games.

Implemented pieces:

- `supabase/migrations/0010_attendance_check_in.sql` adds participant attendance state to `game_players`.
- `set_game_check_in` lets a signed-in participant check in or remove their own check-in.
- `record_game_no_show` gives the host a backend-only way to mark a missed player and apply a small rating event without exposing a no-show visual in the app.
- `src/hooks/useAttendance.ts` loads and updates backend check-in state.
- `src/hooks/usePlayerProfiles.ts` loads display names, initials, levels, and ratings for backend participant UUIDs.
- `app/game/[id].tsx` gives hosts a `Review attendance` sheet for marking missed backend players.
- The review sheet now shows current player attendance states and disables actions for checked-in or already recorded players.
- Marking missed attendance now requires a confirmation step before applying the backend rating adjustment.
- Backend player names and initials now appear in the game detail player list, host signal, attendance review, and missed-attendance confirmation.
- `src/hooks/useBackendGames.ts` syncs backend check-ins into the Games list.
- `app/(tabs)/index.tsx` and `app/game/[id].tsx` use backend check-in for Supabase games and keep local mock check-in for seed games.

Apply `supabase/migrations/0010_attendance_check_in.sql` before testing backend check-in state.

## Game lifecycle

Backend games now have host-controlled completion and cancellation.

Implemented pieces:

- `supabase/migrations/0011_game_lifecycle.sql` adds `complete_game`, `cancel_game`, and `save_game_score` RPCs.
- `complete_game` and `cancel_game` can only be called by the game host.
- Completing a game moves it into Game history through the existing backend sync path.
- Cancelling a game removes it from the live game feed.
- `supabase/migrations/0016_cancel_refunds.sql` extends cancellation to mark reserved court slots cancelled, succeeded payment records refunded, and paid participants refunded.
- `save_game_score` only accepts scores for completed games, matching the existing opposition rating rule.
- `app/game/[id].tsx` shows host-only lifecycle controls for backend games.
- `src/hooks/useBackendGames.ts` now saves backend scores through the guarded RPC.

Apply `supabase/migrations/0011_game_lifecycle.sql`, `0015_court_slot_reservations.sql`, and `0016_cancel_refunds.sql` before testing backend lifecycle controls with slot release and refund state.

## Game invite responses

Backend game invites can now be accepted or declined by the invitee.

Implemented pieces:

- `supabase/migrations/0012_game_invite_responses.sql` adds the `respond_game_invite` RPC.
- Accepting an invite joins the player through the existing `join_game` capacity checks.
- Declining an invite marks it as declined without joining the player.
- `src/hooks/useFriends.ts` loads pending incoming game invites and exposes response actions.
- `app/(tabs)/profile.tsx` shows pending game invite cards in the You section.

Apply `supabase/migrations/0012_game_invite_responses.sql` before testing invite acceptance.

## Inviting friends to hosted games

The You section now exposes the host-side invite path more clearly.

Implemented pieces:

- Accepted friends now have an `Invite` action directly in the Friends carousel.
- Player cards use relationship-aware actions: `Add friend`, `Pending`, or `Invite`.
- Invites are sent to the user's first upcoming hosted backend game.
- If the user has not hosted a backend game yet, the app prompts them to host one before inviting.

This uses the existing `send_game_invite` and `respond_game_invite` backend flow.

## Played-with player pool

The backend player pool in the You section is now based on completed shared games.

Implemented pieces:

- `src/hooks/useFriends.ts` derives player cards from participants who shared a completed backend game with the current user.
- Existing accepted, pending, and removed friendship rows remain visible even if the shared-game record is not in the current completed-game query.
- `app/(tabs)/profile.tsx` labels this section as `Played with` and keeps `Add friend` as the first step before game invites.

Demo seed players still appear when there is not enough backend history to populate the pool.

## Friend request responses

Incoming backend friend requests now have a visible response path.

Implemented pieces:

- `src/hooks/useFriends.ts` separates pending friend requests into incoming and outgoing requests.
- `src/hooks/useFriends.ts` exposes `respondFriendRequest`, backed by the existing `respond_friend_request` RPC.
- `app/(tabs)/profile.tsx` shows incoming requests in a `Friend requests` section with `Accept` and `Decline`.
- Outgoing pending requests remain visible in `Played with` as `Pending`.

No new migration is required; this uses `supabase/migrations/0007_friends_invites.sql`.

## Hosted game invite picker

Inviting a friend now handles multiple hosted games.

Implemented pieces:

- If the user has one upcoming hosted backend game, `Invite` still sends the invite directly.
- If the user has multiple upcoming hosted backend games, the app opens a picker to choose the game.
- If the user has no hosted backend games, the app prompts them to host one before inviting friends.

No new migration is required; this still uses `send_game_invite`.

## Game detail friend invites

Hosts can now invite friends directly from the hosted game detail page.

Implemented pieces:

- `app/game/[id].tsx` shows `Invite friends` inside host controls for backend games.
- The invite sheet lists accepted backend friends.
- Sending an invite uses the existing `send_game_invite` RPC for the current game.
- Already invited friends show `Sent`, accepted invites show `Joined`, and players already in the game are filtered out.
- Empty state guides the user back to the Played with pool when they have no accepted friends yet.

No new migration is required.

## Backend activity stats

The You dashboard now reads activity from backend participation records.

Implemented pieces:

- `src/hooks/useActivityStats.ts` derives weekly active minutes from completed or checked-in backend games.
- The weekly chart, weekly minutes, weekly games, all-time completed game count, next game label, and check-in ratio now use backend data.
- `app/(tabs)/profile.tsx` keeps the same visual treatment but removes the previous hardcoded `270 minutes` and `24/24` check-ins.

No new migration is required.

## Profile game totals

Backend profile game counts now update from completed game participation.

Implemented pieces:

- `supabase/migrations/0013_profile_game_totals.sql` adds helpers to recalculate `profiles.games_played`.
- `complete_game` now recalculates `games_played` for every participant in the completed game.
- Friend/player cards that read `profiles.games_played` now get a backend-maintained count after games are completed.

Apply `supabase/migrations/0013_profile_game_totals.sql` before testing backend profile totals.

## Rating movement

The You page now exposes recent backend rating changes.

Implemented pieces:

- `src/hooks/useRatingEvents.ts` loads the current user's latest `rating_events`.
- `app/(tabs)/profile.tsx` shows a `Rating movement` card under Reliability.
- The card shows recent delta, event reason, note, and individual rating changes.
- Saving an opposition rating now refreshes the rating movement panel immediately.
- Saving a score refreshes backend game/history and activity stats immediately.

No new migration is required.

## Booking references

Backend games now have a persisted demo booking reference instead of only a UI-generated ticket string.

Implemented pieces:

- `supabase/migrations/0014_game_bookings.sql` creates `game_bookings`, `game_booking_status`, and the `get_or_create_game_booking` RPC.
- Booking rows are visible only to game participants.
- `get_or_create_game_booking` creates one reference per backend game and returns the existing reference on later views.
- `src/hooks/useBooking.ts` loads the participant's backend booking reference.
- `app/game/[id].tsx` shows the backend booking reference in Game tools and keeps the local demo ticket fallback for seed games.

Apply `supabase/migrations/0014_game_bookings.sql` before testing backend booking references.

## Court slot reservations

Hosted backend games now reserve an available venue court slot before the game is created.

Implemented pieces:

- `supabase/migrations/0015_court_slot_reservations.sql` creates `game_court_slots` and `court_slot_status`.
- `create_hosted_game` locks the selected venue row, checks each court for overlapping reserved slots, reserves the first free court, creates the game, and creates the host participant row in one backend operation.
- If all courts are already reserved for the requested time window, the RPC raises `No courts are available for this time`.
- Cancelling a backend game now also marks its reserved court slot as cancelled.
- `src/hooks/useBackendGames.ts` now uses `create_hosted_game` instead of inserting directly into `games`.
- `app/(tabs)/create.tsx` keeps the same UI but now publishes through the backend slot reservation path.
- `src/hooks/useCourtAvailability.ts` reads overlapping reserved slots for the selected venue/time.
- The create flow now shows available court count on the Time, Duration, and Confirm steps, and blocks publish when the slot is fully booked.
- `src/hooks/useCourtSlot.ts` loads the reserved court assignment for a specific backend game.
- `app/game/[id].tsx` now shows the assigned court in the cost summary, Game tools, and ticket sheet.

Apply `supabase/migrations/0015_court_slot_reservations.sql` before testing backend court clash prevention.

## Apply migrations

Once the Supabase CLI is available and a project is linked:

```bash
supabase db push
```

For a hosted project without local CLI setup, paste the SQL files into the Supabase SQL editor in order.
