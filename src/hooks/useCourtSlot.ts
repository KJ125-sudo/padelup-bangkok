import { useCallback, useEffect, useState } from 'react';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { isUuid } from '@/src/utils/id';

export type GameCourtSlot = Database['public']['Tables']['game_court_slots']['Row'];

export function useCourtSlot(gameId?: string) {
  const [slot, setSlot] = useState<GameCourtSlot | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isBackendGame = Boolean(gameId && isUuid(gameId));

  const refreshSlot = useCallback(async () => {
    if (!gameId || !isBackendGame) {
      setSlot(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('game_court_slots')
      .select('*')
      .eq('game_id', gameId)
      .maybeSingle();

    if (error) {
      setErrorMessage(error.message);
      setSlot(null);
    } else {
      setSlot(data);
    }

    setIsLoading(false);
  }, [gameId, isBackendGame]);

  useEffect(() => {
    refreshSlot();
  }, [refreshSlot]);

  return {
    courtLabel: slot ? `Court ${slot.court_number}` : null,
    errorMessage,
    isBackendGame,
    isLoading,
    refreshSlot,
    slot
  };
}
