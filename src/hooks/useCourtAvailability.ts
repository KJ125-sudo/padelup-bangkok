import { useCallback, useEffect, useMemo, useState } from 'react';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';

type CourtSlot = Pick<Database['public']['Tables']['game_court_slots']['Row'], 'court_number'>;

export function useCourtAvailability({
  durationMins,
  startsAt,
  venueCourts,
  venueId
}: {
  durationMins: number;
  startsAt: string;
  venueCourts: number;
  venueId?: string;
}) {
  const [reservedCourts, setReservedCourts] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const endsAt = useMemo(() => {
    const date = new Date(startsAt);
    date.setMinutes(date.getMinutes() + durationMins);
    return date.toISOString();
  }, [durationMins, startsAt]);

  const refreshAvailability = useCallback(async () => {
    if (!venueId || !venueCourts || !startsAt || !endsAt) {
      setReservedCourts([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('game_court_slots')
      .select('court_number')
      .eq('venue_id', venueId)
      .eq('status', 'reserved')
      .lt('starts_at', endsAt)
      .gt('ends_at', startsAt);

    if (error) {
      setErrorMessage(error.message);
      setReservedCourts([]);
    } else {
      setReservedCourts([...new Set(((data ?? []) as CourtSlot[]).map((slot) => slot.court_number))]);
    }

    setIsLoading(false);
  }, [endsAt, startsAt, venueCourts, venueId]);

  useEffect(() => {
    refreshAvailability();
  }, [refreshAvailability]);

  const availableCourts = Math.max(venueCourts - reservedCourts.length, 0);

  return {
    availableCourts,
    endsAt,
    errorMessage,
    isFullyBooked: !errorMessage && availableCourts === 0,
    isLoading,
    refreshAvailability,
    reservedCourts,
    startsAt,
    totalCourts: venueCourts
  };
}
