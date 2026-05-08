export type Venue = {
  id: string;
  name: string;
  area: string;
  courts: number;
  pricePerHour: number;
  preferred?: boolean;
  lat: number;
  lng: number;
};

export const venues: Venue[] = [
  { id: 'vava', name: 'VAVA Padel', area: 'Phra Khanong', courts: 4, pricePerHour: 800, preferred: true, lat: 13.713, lng: 100.591 },
  { id: 'tpcb', name: 'The Padel Club Bangkok', area: 'Sathorn', courts: 6, pricePerHour: 1200, lat: 13.721, lng: 100.529 },
  { id: 'republic', name: 'Padel Republic', area: 'Ekkamai', courts: 3, pricePerHour: 900, lat: 13.726, lng: 100.586 },
  { id: 'house', name: 'Padel House BKK', area: 'Thonglor', courts: 3, pricePerHour: 1000, lat: 13.731, lng: 100.582 },
  { id: 'asoke', name: 'Asoke Padel Center', area: 'Asoke', courts: 4, pricePerHour: 850, lat: 13.738, lng: 100.561 },
  { id: 'arena', name: 'Bangkok Padel Arena', area: 'Rama 9', courts: 6, pricePerHour: 700, lat: 13.754, lng: 100.579 },
  { id: 'river', name: 'Riverside Padel Club', area: 'Charoenkrung', courts: 2, pricePerHour: 950, lat: 13.724, lng: 100.516 },
  { id: 'ari', name: 'Ari Padel Hub', area: 'Ari', courts: 3, pricePerHour: 800, lat: 13.779, lng: 100.544 }
];
