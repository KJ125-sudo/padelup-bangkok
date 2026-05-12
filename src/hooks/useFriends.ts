import { useCallback, useEffect, useMemo, useState } from 'react';
import { Player } from '@/src/data/players';
import { useAuth } from '@/src/hooks/useAuth';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';

type Friendship = Database['public']['Tables']['friendships']['Row'];
type GameInvite = Database['public']['Tables']['game_invites']['Row'];
type Game = Database['public']['Tables']['games']['Row'];
type GamePlayer = Database['public']['Tables']['game_players']['Row'];
type Profile = Database['public']['Tables']['profiles']['Row'];

export type FriendPlayer = Player & {
  backendId: string;
  friendshipDirection?: 'incoming' | 'outgoing';
  friendshipId?: string;
  friendshipStatus?: Friendship['status'];
};

export type PendingGameInvite = {
  id: string;
  createdAt: string;
  durationMins: number;
  gameId: string;
  inviterName: string;
  playerCount: number;
  maxPlayers: number;
  skill: Game['skill'];
  startsAt: string;
  status: GameInvite['status'];
  venueId: string;
};

export type SentGameInvite = Pick<GameInvite, 'id' | 'game_id' | 'invitee_id' | 'status' | 'created_at'>;

function mapProfileToPlayer(profile: Profile, friendship?: Friendship, currentUserId?: string, hasPlayedWithMe = false): FriendPlayer {
  return {
    id: `profile-${profile.id}`,
    backendId: profile.id,
    name: profile.display_name,
    initials: profile.initials,
    level: profile.level,
    rating: Number(profile.rating),
    gamesPlayed: profile.games_played,
    preferredCourt: 'Player profile',
    hasPlayedWithMe,
    friendshipDirection: friendship ? (friendship.requester_id === currentUserId ? 'outgoing' : 'incoming') : undefined,
    friendshipId: friendship?.id,
    friendshipStatus: friendship?.status
  };
}

export function useFriends() {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [gameInvites, setGameInvites] = useState<GameInvite[]>([]);
  const [inviteGames, setInviteGames] = useState<Game[]>([]);
  const [invitePlayerCounts, setInvitePlayerCounts] = useState<Record<string, number>>({});
  const [playedWithUserIds, setPlayedWithUserIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshFriends = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    setErrorMessage(null);

    const { data: myCompletedParticipants, error: playedGamesError } = await supabase
      .from('game_players')
      .select('game_id,games!inner(status)')
      .eq('user_id', user.id)
      .eq('games.status', 'completed');

    const completedGameIds = [...new Set((myCompletedParticipants ?? []).map((participant) => participant.game_id))];
    let sharedParticipantRows: Pick<GamePlayer, 'game_id' | 'user_id'>[] = [];

    if (completedGameIds.length) {
      const { data, error } = await supabase.from('game_players').select('game_id,user_id').in('game_id', completedGameIds);

      if (error) {
        setErrorMessage(error.message);
        setProfiles([]);
        setFriendships([]);
        setGameInvites([]);
        setInviteGames([]);
        setInvitePlayerCounts({});
        setPlayedWithUserIds([]);
        setIsLoading(false);
        return;
      }

      sharedParticipantRows = data ?? [];
    }

    const playedUserIds = [...new Set(sharedParticipantRows.map((participant) => participant.user_id).filter((id) => id !== user.id))];

    const [{ data: friendshipRows, error: friendshipError }, { data: inviteRows, error: inviteError }] = await Promise.all([
      supabase.from('friendships').select('*').or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`),
      supabase
        .from('game_invites')
        .select('*')
        .eq('invitee_id', user.id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
    ]);

    const connectedUserIds = [
      ...playedUserIds,
      ...((friendshipRows ?? []).map((friendship) => (friendship.requester_id === user.id ? friendship.addressee_id : friendship.requester_id)))
    ];
    const profileIds = [...new Set(connectedUserIds.filter((id) => id !== user.id))];
    const { data: profileRows, error: profileError } = profileIds.length
      ? await supabase.from('profiles').select('*').in('id', profileIds).order('display_name', { ascending: true })
      : { data: [], error: null };

    if (playedGamesError || profileError || friendshipError || inviteError) {
      setErrorMessage(playedGamesError?.message ?? profileError?.message ?? friendshipError?.message ?? inviteError?.message ?? 'Could not load friends');
      setProfiles([]);
      setFriendships([]);
      setGameInvites([]);
      setInviteGames([]);
      setInvitePlayerCounts({});
      setPlayedWithUserIds([]);
    } else {
      setProfiles(profileRows ?? []);
      setFriendships(friendshipRows ?? []);
      setGameInvites(inviteRows ?? []);
      setPlayedWithUserIds(playedUserIds);

      const gameIds = [...new Set((inviteRows ?? []).map((invite) => invite.game_id))];

      if (gameIds.length) {
        const [{ data: gameRows, error: gamesError }, { data: participantRows, error: participantsError }] = await Promise.all([
          supabase.from('games').select('*').in('id', gameIds),
          supabase.from('game_players').select('game_id').in('game_id', gameIds)
        ]);

        if (gamesError || participantsError) {
          setErrorMessage(gamesError?.message ?? participantsError?.message ?? 'Could not load game invites');
          setInviteGames([]);
          setInvitePlayerCounts({});
        } else {
          setInviteGames(gameRows ?? []);
          setInvitePlayerCounts(
            (participantRows ?? []).reduce<Record<string, number>>((counts, participant) => {
              counts[participant.game_id] = (counts[participant.game_id] ?? 0) + 1;
              return counts;
            }, {})
          );
        }
      } else {
        setInviteGames([]);
        setInvitePlayerCounts({});
      }
    }

    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    refreshFriends();
  }, [refreshFriends]);

  const players = useMemo(() => {
    if (!user) return [];

    return profiles.map((profile) => {
      const friendship = friendships.find(
        (item) =>
          (item.requester_id === user.id && item.addressee_id === profile.id) ||
          (item.requester_id === profile.id && item.addressee_id === user.id)
      );

      return mapProfileToPlayer(profile, friendship, user.id, playedWithUserIds.includes(profile.id));
    });
  }, [friendships, playedWithUserIds, profiles, user]);

  const acceptedFriends = players.filter((player) => player.friendshipStatus === 'accepted');
  const removedFriends = players.filter((player) => player.friendshipStatus === 'removed');
  const pendingFriends = players.filter((player) => player.friendshipStatus === 'pending');
  const incomingFriendRequests = pendingFriends.filter((player) => player.friendshipDirection === 'incoming');
  const outgoingFriendRequests = pendingFriends.filter((player) => player.friendshipDirection === 'outgoing');
  const availablePlayers = players.filter((player) => player.hasPlayedWithMe && !player.friendshipStatus);
  const pendingGameInvites = useMemo(
    () =>
      gameInvites
        .map((invite) => {
          const game = inviteGames.find((item) => item.id === invite.game_id);
          const inviter = profiles.find((profile) => profile.id === invite.inviter_id);

          if (!game) return null;

          return {
            id: invite.id,
            createdAt: invite.created_at,
            durationMins: game.duration_mins,
            gameId: game.id,
            inviterName: inviter?.display_name ?? 'A player',
            playerCount: invitePlayerCounts[game.id] ?? 0,
            maxPlayers: game.max_players,
            skill: game.skill,
            startsAt: game.starts_at,
            status: invite.status,
            venueId: game.venue_id
          };
        })
        .filter((invite): invite is PendingGameInvite => Boolean(invite)),
    [gameInvites, inviteGames, invitePlayerCounts, profiles]
  );

  const sendFriendRequest = useCallback(
    async (userId: string) => {
      const { error } = await supabase.rpc('send_friend_request', { p_user_id: userId });
      if (error) throw error;
      await refreshFriends();
    },
    [refreshFriends]
  );

  const respondFriendRequest = useCallback(
    async (friendshipId: string, status: 'accepted' | 'declined') => {
      const { error } = await supabase.rpc('respond_friend_request', { p_friendship_id: friendshipId, p_status: status });
      if (error) throw error;
      await refreshFriends();
    },
    [refreshFriends]
  );

  const setFriendRemoved = useCallback(
    async (userId: string, removed: boolean) => {
      const { error } = await supabase.rpc('set_friendship_removed', { p_friend_user_id: userId, p_removed: removed });
      if (error) throw error;
      await refreshFriends();
    },
    [refreshFriends]
  );

  const sendGameInvite = useCallback(async (gameId: string, inviteeId: string) => {
    const { error } = await supabase.rpc('send_game_invite', { p_game_id: gameId, p_invitee_id: inviteeId });
    if (error) throw error;
  }, []);

  const respondGameInvite = useCallback(
    async (inviteId: string, status: 'accepted' | 'declined') => {
      const { error } = await supabase.rpc('respond_game_invite', { p_invite_id: inviteId, p_status: status });
      if (error) throw error;
      await refreshFriends();
    },
    [refreshFriends]
  );

  const loadSentGameInvites = useCallback(async (gameId: string) => {
    const { data, error } = await supabase
      .from('game_invites')
      .select('id,game_id,invitee_id,status,created_at')
      .eq('game_id', gameId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data ?? [];
  }, []);

  return {
    acceptedFriends,
    availablePlayers,
    errorMessage,
    incomingFriendRequests,
    isLoading,
    loadSentGameInvites,
    outgoingFriendRequests,
    pendingFriends,
    pendingGameInvites,
    players,
    refreshFriends,
    removedFriends,
    respondFriendRequest,
    respondGameInvite,
    sendFriendRequest,
    sendGameInvite,
    setFriendRemoved
  };
}
