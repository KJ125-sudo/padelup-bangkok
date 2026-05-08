import { Game } from '@/src/data/games';
import { venues } from '@/src/data/venues';

export function splitTime(time: string) {
  const [hour, minute] = time.split(':');
  return { hour, minute };
}

export function getVenue(venueId: string) {
  return venues.find((venue) => venue.id === venueId);
}

export function getGameCost(game: Game) {
  const venue = getVenue(game.venueId);
  const hourly = venue?.pricePerHour ?? 0;
  const total = Math.round(hourly * (game.durationMins / 60));
  const perPlayer = Math.round(total / game.maxPlayers);
  return { total, perPlayer };
}

export function makeBookingId() {
  return `PU-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}
