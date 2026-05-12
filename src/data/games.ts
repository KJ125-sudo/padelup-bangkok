import { getDemoDateOption } from '@/src/utils/date';

export type Game = {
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

const today = getDemoDateOption(0, 'Today');
const tomorrow = getDemoDateOption(1, 'Tomorrow');
const nextSession = getDemoDateOption(2);

export const games: Game[] = [
  { id: 'game-001', venueId: 'vava', dateLabel: today.label, isoDate: today.isoDate, time: '19:30', durationMins: 90, skill: 'Intermediate', playerRatingRequired: 4, hostId: 'pim', playerIds: ['pim', 'tom'], maxPlayers: 4, status: 'open', notes: 'Friendly but decent pace. Bring water.' },
  { id: 'game-002', venueId: 'tpcb', dateLabel: today.label, isoDate: today.isoDate, time: '20:00', durationMins: 60, skill: 'Advanced', playerRatingRequired: 4.5, hostId: 'james', playerIds: ['james', 'alex', 'pim'], maxPlayers: 4, status: 'open', notes: 'Competitive game. Advanced level please.' },
  { id: 'game-003', venueId: 'republic', dateLabel: tomorrow.label, isoDate: tomorrow.isoDate, time: '10:00', durationMins: 90, skill: 'Beginner', playerRatingRequired: 3, hostId: 'niran', playerIds: ['niran'], maxPlayers: 4, status: 'open', notes: 'Beginner-friendly. No pressure.' },
  { id: 'game-004', venueId: 'house', dateLabel: tomorrow.label, isoDate: tomorrow.isoDate, time: '18:00', durationMins: 120, skill: 'Intermediate', playerRatingRequired: 4, hostId: 'ploy', playerIds: ['ploy', 'tom', 'alex'], maxPlayers: 4, status: 'open', notes: 'Two hours, steady rallies, good vibes.' },
  { id: 'game-005', venueId: 'arena', dateLabel: nextSession.label, isoDate: nextSession.isoDate, time: '09:00', durationMins: 90, skill: 'Intermediate', playerRatingRequired: 4, hostId: 'tom', playerIds: ['tom', 'pim'], maxPlayers: 4, status: 'open', notes: 'Morning game before it gets too hot.' }
];

export const pastGames: Game[] = [
  { id: 'past-001', venueId: 'republic', dateLabel: 'Apr 26', isoDate: '2026-04-26', time: '19:30', durationMins: 90, skill: 'Intermediate', playerRatingRequired: 4, hostId: 'me', playerIds: ['me', 'pim', 'tom', 'james'], maxPlayers: 4, status: 'completed', notes: 'Replay candidate.' },
  { id: 'past-002', venueId: 'house', dateLabel: 'Apr 22', isoDate: '2026-04-22', time: '18:00', durationMins: 120, skill: 'Intermediate', playerRatingRequired: 4, hostId: 'ploy', playerIds: ['me', 'ploy', 'alex', 'tom'], maxPlayers: 4, status: 'completed', notes: 'Replay candidate.' }
];
