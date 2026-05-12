import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';

export type RatingEvent = Database['public']['Tables']['rating_events']['Row'];

function getReasonLabel(reason: string) {
  if (reason === 'opposition_rating') return 'Opposition';
  if (reason === 'no_show') return 'Attendance';
  return reason.replace(/_/g, ' ');
}

export function useRatingEvents() {
  const { user } = useAuth();
  const [events, setEvents] = useState<RatingEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshEvents = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('rating_events')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(6);

    if (error) {
      setErrorMessage(error.message);
      setEvents([]);
    } else {
      setEvents(data ?? []);
    }

    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    refreshEvents();
  }, [refreshEvents]);

  return useMemo(
    () => ({
      errorMessage,
      events: events.map((event) => ({
        ...event,
        label: getReasonLabel(event.reason)
      })),
      isLoading,
      refreshEvents,
      recentDelta: events.reduce((total, event) => total + Number(event.delta), 0)
    }),
    [errorMessage, events, isLoading, refreshEvents]
  );
}
