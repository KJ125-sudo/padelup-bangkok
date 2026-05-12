import { useCallback, useEffect, useState } from 'react';
import { Game } from '@/src/data/games';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { useGameStore } from '@/src/store/useGameStore';
import { isUuid } from '@/src/utils/id';

type GamePlayer = Database['public']['Tables']['game_players']['Row'];

export function useGameAccess(game?: Game) {
  const { user } = useAuth();
  const joinedGameIds = useGameStore((state) => state.joinedGameIds);
  const [participant, setParticipant] = useState<Pick<GamePlayer, 'role' | 'payment_status'> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isBackendGame = Boolean(game?.id && isUuid(game.id));
  const isLocalParticipant = Boolean(game?.playerIds.includes('me') || (game?.id && joinedGameIds.includes(game.id)));

  const refreshAccess = useCallback(async () => {
    if (!game || !user || !isBackendGame) {
      setParticipant(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('game_players')
      .select('role,payment_status')
      .eq('game_id', game.id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      setErrorMessage(error.message);
      setParticipant(null);
    } else {
      setParticipant(data);
    }

    setIsLoading(false);
  }, [game, isBackendGame, user]);

  useEffect(() => {
    refreshAccess();
  }, [refreshAccess]);

  const isParticipant = isBackendGame ? Boolean(participant || isLocalParticipant) : isLocalParticipant;

  return {
    canUseJoinedTools: isParticipant,
    errorMessage,
    isBackendGame,
    isLoading,
    isParticipant,
    paymentStatus: participant?.payment_status ?? null,
    refreshAccess,
    role: participant?.role ?? null
  };
}
