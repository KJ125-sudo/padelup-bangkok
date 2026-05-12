import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { isUuid } from '@/src/utils/id';

type Reminder = Database['public']['Tables']['game_reminders']['Row'];

export function useReminder(gameId?: string) {
  const { user } = useAuth();
  const [reminder, setReminder] = useState<Reminder | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isBackendGame = Boolean(gameId && isUuid(gameId));

  const refreshReminder = useCallback(async () => {
    if (!gameId || !user || !isBackendGame) {
      setReminder(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('game_reminders')
      .select('*')
      .eq('game_id', gameId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      setErrorMessage(error.message);
      setReminder(null);
    } else {
      setReminder(data);
    }

    setIsLoading(false);
  }, [gameId, isBackendGame, user]);

  useEffect(() => {
    refreshReminder();
  }, [refreshReminder]);

  const setBackendReminder = useCallback(
    async (enabled: boolean, minutesBefore = 45) => {
      if (!gameId || !isBackendGame) return;

      const { error } = await supabase.rpc('set_game_reminder', {
        p_game_id: gameId,
        p_enabled: enabled,
        p_minutes_before: minutesBefore
      });

      if (error) {
        setErrorMessage(error.message);
        throw error;
      }

      await refreshReminder();
    },
    [gameId, isBackendGame, refreshReminder]
  );

  return {
    errorMessage,
    isBackendGame,
    isEnabled: Boolean(reminder?.enabled),
    isLoading,
    minutesBefore: reminder?.minutes_before ?? 45,
    refreshReminder,
    reminder,
    setBackendReminder
  };
}
