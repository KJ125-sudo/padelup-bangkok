import { useCallback, useEffect, useState } from 'react';
import { Game } from '@/src/data/games';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { useGameStore } from '@/src/store/useGameStore';
import { formatLocalISODate } from '@/src/utils/date';

type GameRow = Database['public']['Tables']['games']['Row'];
type GamePlayerRow = Database['public']['Tables']['game_players']['Row'];
type ScoreFormat = Database['public']['Tables']['game_scores']['Row']['format'];
export type OppositionRating = Database['public']['Tables']['game_opposition_ratings']['Row']['rating'];

function formatDateLabel(date: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const target = new Date(date);
  target.setHours(0, 0, 0, 0);

  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';

  return target.toLocaleDateString('en-US', { weekday: 'short' });
}

function mapBackendGame(row: GameRow, players: GamePlayerRow[], userId: string): Game {
  const startsAt = new Date(row.starts_at);
  const playerIds = players.map((player) => (player.user_id === userId ? 'me' : player.user_id));

  return {
    id: row.id,
    venueId: row.venue_id,
    dateLabel: formatDateLabel(startsAt),
    isoDate: formatLocalISODate(startsAt),
    time: startsAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false }),
    durationMins: row.duration_mins,
    skill: row.skill,
    playerRatingRequired: Number(row.player_rating_required),
    hostId: row.host_id === userId ? 'me' : row.host_id,
    playerIds: playerIds.length ? playerIds : row.host_id === userId ? ['me'] : [row.host_id],
    maxPlayers: row.max_players,
    status: row.status === 'cancelled' ? 'completed' : row.status,
    notes: row.notes
  };
}

export function useBackendGamesSync() {
  const { user } = useAuth();
  const setBackendGames = useGameStore((state) => state.setBackendGames);
  const setBackendPastGames = useGameStore((state) => state.setBackendPastGames);
  const setBackendCheckIns = useGameStore((state) => state.setBackendCheckIns);
  const setBackendScores = useGameStore((state) => state.setBackendScores);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshGames = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setErrorMessage(null);

    const { data: gameRows, error: gamesError } = await supabase
      .from('games')
      .select('*')
      .in('status', ['open', 'full', 'completed'])
      .order('starts_at', { ascending: true });

    if (gamesError) {
      setErrorMessage(gamesError.message);
      setIsLoading(false);
      return;
    }

    if (!gameRows?.length) {
      setBackendGames([]);
      setIsLoading(false);
      return;
    }

    const gameIds = gameRows.map((game) => game.id);
    const { data: participantRows, error: participantError } = await supabase.from('game_players').select('*').in('game_id', gameIds);

    if (participantError) {
      setErrorMessage(participantError.message);
      setIsLoading(false);
      return;
    }

    const backendGames = gameRows.map((game) =>
      mapBackendGame(
        game,
        (participantRows ?? []).filter((participant) => participant.game_id === game.id),
        user.id
      )
    );

    setBackendGames(backendGames.filter((game) => game.status !== 'completed'));
    setBackendPastGames(backendGames.filter((game) => game.status === 'completed'));
    setBackendCheckIns(
      (participantRows ?? [])
        .filter((participant) => participant.user_id === user.id && Boolean(participant.checked_in_at))
        .map((participant) => participant.game_id)
    );

    const { data: scoreRows, error: scoreError } = await supabase
      .from('game_scores')
      .select('game_id,score_text')
      .eq('submitted_by', user.id)
      .in('game_id', gameIds);

    if (!scoreError && scoreRows?.length) {
      setBackendScores(Object.fromEntries(scoreRows.map((score) => [score.game_id, score.score_text])));
    }

    setIsLoading(false);
  }, [setBackendCheckIns, setBackendGames, setBackendPastGames, setBackendScores, user]);

  useEffect(() => {
    refreshGames();
  }, [refreshGames]);

  return { errorMessage, isLoading, refreshGames };
}

export async function createBackendGame({
  durationMins,
  maxPlayers,
  notes,
  playerRatingRequired,
  skill,
  startsAt,
  venueId
}: {
  durationMins: number;
  maxPlayers: number;
  notes: string;
  playerRatingRequired: number;
  skill: Game['skill'];
  startsAt: string;
  venueId: string;
}) {
  const { data, error } = await supabase.rpc('create_hosted_game', {
    p_venue_id: venueId,
    p_starts_at: startsAt,
    p_duration_mins: durationMins,
    p_skill: skill,
    p_player_rating_required: playerRatingRequired,
    p_max_players: maxPlayers,
    p_notes: notes
  });

  if (error) throw error;

  const result = data as { game: GameRow; participant: GamePlayerRow };
  return mapBackendGame(result.game, [result.participant], result.participant.user_id);
}

export async function joinBackendGame(gameId: string) {
  const { error } = await supabase.rpc('join_game', { p_game_id: gameId });
  if (error) throw error;
}

export async function saveBackendScore({
  format,
  gameId,
  score
}: {
  format: ScoreFormat;
  gameId: string;
  score: string;
}) {
  const { error } = await supabase.rpc('save_game_score', {
    p_game_id: gameId,
    p_score_text: score,
    p_format: format
  });

  if (error) throw error;
}

export async function saveBackendOppositionRating({ gameId, rating }: { gameId: string; rating: OppositionRating }) {
  const { error } = await supabase.rpc('submit_opposition_rating', {
    p_game_id: gameId,
    p_rating: rating
  });

  if (error) throw error;
}

export async function completeBackendGame(gameId: string) {
  const { error } = await supabase.rpc('complete_game', { p_game_id: gameId });
  if (error) throw error;
}

export async function cancelBackendGame(gameId: string) {
  const { error } = await supabase.rpc('cancel_game', { p_game_id: gameId });
  if (error) throw error;
}
