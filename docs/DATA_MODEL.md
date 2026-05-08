# Data Model

The first build uses dummy data only.

## Venue

```ts
type Venue = {
  id: string;
  name: string;
  area: string;
  courts: number;
  pricePerHour: number;
  preferred?: boolean;
  lat: number;
  lng: number;
};
```

## Player

```ts
type Player = {
  id: string;
  name: string;
  initials: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
  rating: number;
  gamesPlayed: number;
  preferredCourt: string;
  hasPlayedWithMe: boolean;
};
```

## Game

```ts
type Game = {
  id: string;
  venueId: string;
  dateLabel: string;
  isoDate: string;
  time: string;
  durationMins: number;
  skill: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
  playerRatingRequired: number;
  hostId: string;
  playerIds: string[];
  maxPlayers: number;
  status: 'open' | 'full' | 'completed';
  notes: string;
};
```

## Booking ticket, later

```ts
type BookingTicket = {
  bookingId: string;
  gameId: string;
  userId: string;
  createdAt: string;
};
```
