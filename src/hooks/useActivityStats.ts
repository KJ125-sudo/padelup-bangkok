import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';

type GameRow = Pick<Database['public']['Tables']['games']['Row'], 'id' | 'starts_at' | 'duration_mins' | 'status'>;
type ParticipantRow = Pick<Database['public']['Tables']['game_players']['Row'], 'attendance_status' | 'checked_in_at' | 'game_id'>;

const dayLabels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function getWeekStart(date: Date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function formatNextGameLabel(game?: GameRow) {
  if (!game) return 'None';

  const startsAt = new Date(game.starts_at);
  return startsAt.toLocaleDateString('en-US', { weekday: 'short' }) + ' ' + startsAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function useActivityStats() {
  const { user } = useAuth();
  const [participants, setParticipants] = useState<ParticipantRow[]>([]);
  const [games, setGames] = useState<GameRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshStats = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setErrorMessage(null);

    const { data: participantRows, error: participantError } = await supabase
      .from('game_players')
      .select('game_id,checked_in_at,attendance_status')
      .eq('user_id', user.id);

    if (participantError) {
      setErrorMessage(participantError.message);
      setParticipants([]);
      setGames([]);
      setIsLoading(false);
      return;
    }

    const gameIds = [...new Set((participantRows ?? []).map((participant) => participant.game_id))];

    if (!gameIds.length) {
      setParticipants([]);
      setGames([]);
      setIsLoading(false);
      return;
    }

    const { data: gameRows, error: gamesError } = await supabase
      .from('games')
      .select('id,starts_at,duration_mins,status')
      .in('id', gameIds);

    if (gamesError) {
      setErrorMessage(gamesError.message);
      setParticipants([]);
      setGames([]);
    } else {
      setParticipants(participantRows ?? []);
      setGames(gameRows ?? []);
    }

    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  return useMemo(() => {
    const now = new Date();
    const weekStart = getWeekStart(now);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);

    const participantByGameId = new Map(participants.map((participant) => [participant.game_id, participant]));
    const weeklyEffort = dayLabels.map((day) => ({ day, minutes: 0 }));

    const activeGames = games.filter((game) => {
      const participant = participantByGameId.get(game.id);
      return game.status === 'completed' || Boolean(participant?.checked_in_at);
    });

    for (const game of activeGames) {
      const startsAt = new Date(game.starts_at);
      if (startsAt < weekStart || startsAt >= weekEnd) continue;

      const dayIndex = (startsAt.getDay() + 6) % 7;
      weeklyEffort[dayIndex].minutes += game.duration_mins;
    }

    const weekMinutes = weeklyEffort.reduce((total, item) => total + item.minutes, 0);
    const weekMatches = weeklyEffort.filter((item) => item.minutes > 0).length;
    const completedGames = games.filter((game) => game.status === 'completed');
    const totalGamesPlayed = completedGames.length;
    const totalActiveMinutes = activeGames.reduce((total, game) => total + game.duration_mins, 0);
    const pastPlayableGames = games.filter((game) => game.status === 'completed' || new Date(game.starts_at) <= now);
    const checkIns = participants.filter((participant) => Boolean(participant.checked_in_at)).length;
    const checkInTotal = pastPlayableGames.length;
    const upcomingGame = games
      .filter((game) => ['open', 'full'].includes(game.status) && new Date(game.starts_at) > now)
      .sort((first, second) => new Date(first.starts_at).getTime() - new Date(second.starts_at).getTime())[0];

    return {
      checkIns,
      checkInTotal,
      errorMessage,
      isLoading,
      nextGameLabel: formatNextGameLabel(upcomingGame),
      refreshStats,
      totalActiveMinutes,
      totalGamesPlayed,
      weekMatches,
      weekMinutes,
      weeklyEffort
    };
  }, [errorMessage, games, isLoading, participants, refreshStats]);
}
