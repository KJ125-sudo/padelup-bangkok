import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { isUuid } from '@/src/utils/id';

type PaymentRecord = Database['public']['Tables']['payment_records']['Row'];

export function usePayments(gameId?: string) {
  const { user } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isBackendGame = Boolean(gameId && isUuid(gameId));

  const refreshPayments = useCallback(async () => {
    if (!gameId || !user || !isBackendGame) {
      setPayments([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('payment_records')
      .select('*')
      .eq('game_id', gameId)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) {
      setErrorMessage(error.message);
      setPayments([]);
    } else {
      setPayments(data ?? []);
    }

    setIsLoading(false);
  }, [gameId, isBackendGame, user]);

  useEffect(() => {
    refreshPayments();
  }, [refreshPayments]);

  const confirmMockPayment = useCallback(
    async (amount: number) => {
      if (!gameId || !isBackendGame) return null;

      const { error } = await supabase.rpc('confirm_mock_payment', {
        p_game_id: gameId,
        p_amount: amount
      });

      if (error) {
        setErrorMessage(error.message);
        throw error;
      }

      await refreshPayments();
      return true;
    },
    [gameId, isBackendGame, refreshPayments]
  );

  return {
    confirmMockPayment,
    errorMessage,
    isBackendGame,
    isLoading,
    latestPayment: payments[0] ?? null,
    payments,
    refreshPayments
  };
}
