import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { isUuid } from '@/src/utils/id';

type ChatMessageRow = Database['public']['Tables']['chat_messages']['Row'];

export type BackendChatMessage = {
  id: string;
  from: string;
  text: string;
  meta: string;
};

function formatMeta(createdAt: string) {
  return new Date(createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function mapMessage(row: ChatMessageRow, userId?: string): BackendChatMessage {
  return {
    id: row.id,
    from: row.user_id === userId ? 'me' : row.user_id,
    text: row.body,
    meta: row.user_id === userId ? `You / ${formatMeta(row.created_at)}` : formatMeta(row.created_at)
  };
}

export function useBackendChat(gameId?: string) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<BackendChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isBackendGame = Boolean(gameId && isUuid(gameId));

  const refreshMessages = useCallback(async () => {
    if (!gameId || !user || !isBackendGame) {
      setMessages([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('game_id', gameId)
      .order('created_at', { ascending: true });

    if (error) {
      setErrorMessage(error.message);
      setMessages([]);
    } else {
      setMessages((data ?? []).map((message) => mapMessage(message, user.id)));
    }

    setIsLoading(false);
  }, [gameId, isBackendGame, user]);

  useEffect(() => {
    refreshMessages();
  }, [refreshMessages]);

  useEffect(() => {
    if (!gameId || !user || !isBackendGame) return;

    const channel = supabase
      .channel(`chat:${gameId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `game_id=eq.${gameId}`
        },
        (payload) => {
          const nextMessage = mapMessage(payload.new as ChatMessageRow, user.id);
          setMessages((current) => (current.some((message) => message.id === nextMessage.id) ? current : [...current, nextMessage]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [gameId, isBackendGame, user]);

  const sendMessage = useCallback(
    async (body: string) => {
      if (!gameId || !user || !isBackendGame) return;

      const { error } = await supabase.from('chat_messages').insert({
        game_id: gameId,
        user_id: user.id,
        body
      });

      if (error) {
        setErrorMessage(error.message);
        throw error;
      }
    },
    [gameId, isBackendGame, user]
  );

  return {
    errorMessage,
    isBackendGame,
    isLoading,
    messages,
    refreshMessages,
    sendMessage
  };
}
