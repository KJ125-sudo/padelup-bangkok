insert into public.venues (id, name, area, courts, price_per_hour, lat, lng)
values
  ('vava', 'VAVA Padel', 'Phra Khanong', 4, 800, 13.713, 100.591),
  ('tpcb', 'The Padel Club Bangkok', 'Sathorn', 6, 1200, 13.721, 100.529),
  ('republic', 'Padel Republic', 'Ekkamai', 3, 900, 13.726, 100.586),
  ('house', 'Padel House BKK', 'Thonglor', 3, 1000, 13.731, 100.582),
  ('asoke', 'Asoke Padel Center', 'Asoke', 4, 850, 13.738, 100.561),
  ('arena', 'Bangkok Padel Arena', 'Rama 9', 6, 700, 13.754, 100.579),
  ('river', 'Riverside Padel Club', 'Charoenkrung', 2, 950, 13.724, 100.516),
  ('ari', 'Ari Padel Hub', 'Ari', 3, 800, 13.779, 100.544)
on conflict (id) do update
set
  name = excluded.name,
  area = excluded.area,
  courts = excluded.courts,
  price_per_hour = excluded.price_per_hour,
  lat = excluded.lat,
  lng = excluded.lng,
  is_active = true;
