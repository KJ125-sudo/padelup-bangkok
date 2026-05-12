import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { isUuid } from '@/src/utils/id';

type GamePlayer = Database['public']['Tables']['game_players']['Row'];
export type GameAttendanceRow = Pick<GamePlayer, 'attendance_status' | 'checked_in_at' | 'game_id' | 'no_show_recorded_at' | 'user_id'>;

export async function setBackendCheckIn(gameId: string, checkedIn: boolean) {
  const { error } = await supabase.rpc('set_game_check_in', {
    p_game_id: gameId,
    p_checked_in: checkedIn
  });

  if (error) throw error;
}

export async function recordBackendMissedAttendance(gameId: string, userId: string) {
  const { error } = await supabase.rpc('record_game_no_show', {
    p_game_id: gameId,
    p_user_id: userId
  });

  if (error) throw error;
}

export async function loadBackendGameAttendance(gameId: string): Promise<GameAttendanceRow[]> {
  const { data, error } = await supabase
    .from('game_players')
    .select('game_id,user_id,attendance_status,checked_in_at,no_show_recorded_at')
    .eq('game_id', gameId);

  if (error) throw error;
  return data ?? [];
}

export function useAttendance(gameId?: string) {
  const { user } = useAuth();
  const [participant, setParticipant] = useState<Pick<GamePlayer, 'attendance_status' | 'checked_in_at' | 'no_show_recorded_at'> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isBackendGame = Boolean(gameId && isUuid(gameId));

  const refreshAttendance = useCallback(async () => {
    if (!gameId || !user || !isBackendGame) {
      setParticipant(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('game_players')
      .select('attendance_status,checked_in_at,no_show_recorded_at')
      .eq('game_id', gameId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      setErrorMessage(error.message);
      setParticipant(null);
    } else {
      setParticipant(data);
    }

    setIsLoading(false);
  }, [gameId, isBackendGame, user]);

  useEffect(() => {
    refreshAttendance();
  }, [refreshAttendance]);

  const setCheckIn = useCallback(
    async (checkedIn: boolean) => {
      if (!gameId || !isBackendGame) return;

      try {
        await setBackendCheckIn(gameId, checkedIn);
        await refreshAttendance();
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Could not update check-in');
        throw error;
      }
    },
    [gameId, isBackendGame, refreshAttendance]
  );

  return {
    attendanceStatus: participant?.attendance_status ?? 'pending',
    checkedInAt: participant?.checked_in_at ?? null,
    errorMessage,
    isBackendGame,
    isCheckedIn: participant?.attendance_status === 'checked_in' || Boolean(participant?.checked_in_at),
    isLoading,
    noShowRecordedAt: participant?.no_show_recorded_at ?? null,
    refreshAttendance,
    setCheckIn
  };
}
