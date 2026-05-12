import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { isUuid } from '@/src/utils/id';

export type GameBooking = Database['public']['Tables']['game_bookings']['Row'];

export function useBooking(gameId?: string, enabled = true) {
  const { user } = useAuth();
  const [booking, setBooking] = useState<GameBooking | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isBackendGame = Boolean(gameId && isUuid(gameId));

  const refreshBooking = useCallback(async () => {
    if (!gameId || !user || !isBackendGame || !enabled) {
      setBooking(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase.rpc('get_or_create_game_booking', { p_game_id: gameId });

    if (error) {
      setErrorMessage(error.message);
      setBooking(null);
    } else {
      setBooking(data as GameBooking);
    }

    setIsLoading(false);
  }, [enabled, gameId, isBackendGame, user]);

  useEffect(() => {
    refreshBooking();
  }, [refreshBooking]);

  return {
    booking,
    errorMessage,
    isBackendGame,
    isLoading,
    reference: booking?.reference ?? null,
    refreshBooking
  };
}
