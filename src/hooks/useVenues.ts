import { useEffect, useState } from 'react';
import { Venue, venues as fallbackVenues } from '@/src/data/venues';
import { supabase } from '@/src/lib/supabase';

function mapVenue(row: {
  id: string;
  name: string;
  area: string;
  courts: number;
  price_per_hour: number;
  lat: number;
  lng: number;
}): Venue {
  return {
    id: row.id,
    name: row.name,
    area: row.area,
    courts: row.courts,
    pricePerHour: row.price_per_hour,
    lat: row.lat,
    lng: row.lng
  };
}

export function useVenues() {
  const [venues, setVenues] = useState<Venue[]>(fallbackVenues);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadVenues() {
      setIsLoading(true);
      setErrorMessage(null);

      const { data, error } = await supabase
        .from('venues')
        .select('id,name,area,courts,price_per_hour,lat,lng')
        .eq('is_active', true)
        .order('area', { ascending: true })
        .order('name', { ascending: true });

      if (!isMounted) return;

      if (error) {
        setErrorMessage(error.message);
        setVenues(fallbackVenues);
      } else if (data?.length) {
        setVenues(data.map(mapVenue));
      } else {
        setVenues(fallbackVenues);
      }

      setIsLoading(false);
    }

    loadVenues();

    return () => {
      isMounted = false;
    };
  }, []);

  return { errorMessage, isLoading, venues };
}
