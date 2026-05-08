export type Player = {
  id: string;
  name: string;
  initials: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';
  rating: number;
  gamesPlayed: number;
  preferredCourt: string;
  hasPlayedWithMe: boolean;
};

export const me: Player = {
  id: 'me',
  name: 'Connor R.',
  initials: 'CR',
  level: 'Intermediate',
  rating: 4.5,
  gamesPlayed: 24,
  preferredCourt: 'VAVA Padel',
  hasPlayedWithMe: true
};

export const players: Player[] = [
  { id: 'pim', name: 'Pim S.', initials: 'PS', level: 'Intermediate', rating: 4.75, gamesPlayed: 38, preferredCourt: 'VAVA Padel', hasPlayedWithMe: true },
  { id: 'tom', name: 'Tom W.', initials: 'TW', level: 'Intermediate', rating: 4.25, gamesPlayed: 21, preferredCourt: 'Padel Republic', hasPlayedWithMe: true },
  { id: 'james', name: 'James L.', initials: 'JL', level: 'Advanced', rating: 5, gamesPlayed: 52, preferredCourt: 'The Padel Club Bangkok', hasPlayedWithMe: true },
  { id: 'niran', name: 'Niran K.', initials: 'NK', level: 'Beginner', rating: 3.75, gamesPlayed: 8, preferredCourt: 'Ari Padel Hub', hasPlayedWithMe: false },
  { id: 'ploy', name: 'Ploy R.', initials: 'PR', level: 'Intermediate', rating: 4, gamesPlayed: 16, preferredCourt: 'Padel House BKK', hasPlayedWithMe: true },
  { id: 'alex', name: 'Alex M.', initials: 'AM', level: 'Advanced', rating: 4.5, gamesPlayed: 31, preferredCourt: 'Asoke Padel Center', hasPlayedWithMe: true }
];
