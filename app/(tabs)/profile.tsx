import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { Game } from '@/src/data/games';
import { me, Player, players } from '@/src/data/players';
import { Venue } from '@/src/data/venues';
import { OppositionRating, saveBackendOppositionRating, saveBackendScore, useBackendGamesSync } from '@/src/hooks/useBackendGames';
import { useActivityStats } from '@/src/hooks/useActivityStats';
import { useAuth } from '@/src/hooks/useAuth';
import { FriendPlayer, PendingGameInvite, useFriends } from '@/src/hooks/useFriends';
import { AvatarConfig, AvatarMark, useProfile } from '@/src/hooks/useProfile';
import { useRatingEvents } from '@/src/hooks/useRatingEvents';
import { useToast } from '@/src/hooks/useToast';
import { useVenues } from '@/src/hooks/useVenues';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getGameCost, getVenue, splitTime } from '@/src/utils/game';
import { isUuid } from '@/src/utils/id';

const avatarColors = [
  { id: 'blue', label: 'Blue', value: colors.courtBlue },
  { id: 'navy', label: 'Navy', value: colors.courtBlueDark },
  { id: 'orange', label: 'Orange', value: colors.stravaOrange },
  { id: 'ink', label: 'Black', value: colors.ink }
];
const avatarMarks = ['line', 'dot', 'split'] as const;

export default function ProfileScreen() {
  const { signOut, user } = useAuth();
  const activity = useActivityStats();
  const backendGames = useBackendGamesSync();
  const { avatar, errorMessage: profileError, isLoading: profileLoading, profile, updateProfile } = useProfile();
  const ratingEvents = useRatingEvents();
  const friends = useFriends();
  const { errorMessage: venuesError, venues } = useVenues();
  const games = useGameStore((state) => state.games);
  const pastGames = useGameStore((state) => state.pastGames);
  const joinedGameIds = useGameStore((state) => state.joinedGameIds);
  const addGame = useGameStore((state) => state.addGame);
  const scores = useGameStore((state) => state.scores);
  const saveScore = useGameStore((state) => state.saveScore);
  const { showToast } = useToast();
  const [pendingReplay, setPendingReplay] = useState<Game | null>(null);
  const [pendingRating, setPendingRating] = useState<Game | null>(null);
  const [pendingScore, setPendingScore] = useState<Game | null>(null);
  const [pendingInvitePlayer, setPendingInvitePlayer] = useState<Player | FriendPlayer | null>(null);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | FriendPlayer | null>(null);
  const [avatarCreatorOpen, setAvatarCreatorOpen] = useState(false);
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [expandedConnectionId, setExpandedConnectionId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [upcomingStackOpen, setUpcomingStackOpen] = useState(false);
  const [historyStackOpen, setHistoryStackOpen] = useState(false);
  const [alertTime, setAlertTime] = useState('Evenings');
  const [alertLevel, setAlertLevel] = useState('4.0+');
  const [hiddenCrewIds, setHiddenCrewIds] = useState<string[]>([]);

  const upcomingGames = games.filter((game) => game.playerIds.includes('me') || joinedGameIds.includes(game.id)).slice(0, 3);
  const trustedPlayers = friends.acceptedFriends;
  const hiddenCrewPlayers = friends.removedFriends.length ? friends.removedFriends : players.filter((player) => hiddenCrewIds.includes(player.id));
  const discoverablePlayers = friends.players.length ? [...friends.availablePlayers, ...friends.outgoingFriendRequests] : players;
  const hostedBackendGames = upcomingGames.filter((game) => isUuid(game.id) && game.hostId === 'me');
  const preferredVenue = venues.find((venue) => venue.id === profile?.preferred_court_id);
  const profileName = profile?.display_name ?? me.name;
  const profileInitials = profile?.initials ?? me.initials;
  const profileLevel = profile?.level ?? me.level;
  const profileRating = profile?.rating ?? me.rating;
  const profileGamesPlayed = activity.totalGamesPlayed || profile?.games_played || me.gamesPlayed;
  const preferredCourt = preferredVenue?.name ?? me.preferredCourt;
  const checkInValue = activity.checkInTotal > 0 ? `${activity.checkIns}/${activity.checkInTotal}` : '0/0';
  const checkInDetail = activity.checkInTotal > 0 ? `${Math.round((activity.checkIns / activity.checkInTotal) * 100)}% arrival rate` : 'No match history yet';
  const ratingDetail = activity.totalGamesPlayed > 0 ? `${activity.totalGamesPlayed} completed games` : 'Build history';
  const invitePlayerToHostedGame = async (player: Player | FriendPlayer) => {
    if (!isFriendPlayer(player)) {
      showToast(`Friend request ready for ${player.name}`);
      return;
    }

    if (!player.friendshipStatus) {
      await friends.sendFriendRequest(player.backendId);
      showToast(`Friend request sent to ${player.name}`);
      return;
    }

    if (player.friendshipStatus === 'pending') {
      showToast(`Friend request already pending with ${player.name}`);
      return;
    }

    if (player.friendshipStatus !== 'accepted') {
      showToast(`${player.name} needs to be in Friends before inviting`);
      return;
    }

    if (!hostedBackendGames.length) {
      showToast('Host a game before inviting friends');
      return;
    }

    if (hostedBackendGames.length > 1) {
      setPendingInvitePlayer(player);
      return;
    }

    await friends.sendGameInvite(hostedBackendGames[0].id, player.backendId);
    showToast(`Game invite sent to ${player.name}`);
  };
  const addPlayerAsFriend = async (player: Player | FriendPlayer) => {
    if (!isFriendPlayer(player)) {
      showToast(`Friend request ready for ${player.name}`);
      return;
    }

    if (player.friendshipStatus === 'pending') {
      showToast(`Friend request already pending with ${player.name}`);
      return;
    }

    if (player.friendshipStatus === 'accepted') {
      showToast(`${player.name} is already in Friends`);
      return;
    }

    await friends.sendFriendRequest(player.backendId);
    showToast(`Friend request sent to ${player.name}`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <View style={{ backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.xl, overflow: 'hidden' }}>
        <ProfileMark />
        <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
          <Pressable onPress={() => setAvatarCreatorOpen(true)} style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1 })}>
            <UserAvatar initials={profileInitials} size={78} config={avatar} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.courtBlueLine, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>Your padel life</Text>
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 31, lineHeight: 34, marginTop: 2 }}>{profileName}</Text>
            <Text style={{ color: '#aeb9c7', fontWeight: '800', marginTop: 3 }}>{profileLevel} / Rating {Number(profileRating).toFixed(2)}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
              <Pressable onPress={() => setAvatarCreatorOpen(true)} style={({ pressed }) => ({ borderRadius: radius.pill, borderWidth: 1, borderColor: '#1d3148', backgroundColor: '#0b1118', paddingHorizontal: spacing.sm, paddingVertical: 6, opacity: pressed ? 0.78 : 1 })}>
                <Text style={{ color: colors.courtBlueLine, fontWeight: '900', fontSize: 10, textTransform: 'uppercase' }}>Create avatar</Text>
              </Pressable>
              <Pressable onPress={() => setProfileEditorOpen(true)} style={({ pressed }) => ({ borderRadius: radius.pill, borderWidth: 1, borderColor: '#1d3148', backgroundColor: '#0b1118', paddingHorizontal: spacing.sm, paddingVertical: 6, opacity: pressed ? 0.78 : 1 })}>
                <Text style={{ color: colors.courtBlueLine, fontWeight: '900', fontSize: 10, textTransform: 'uppercase' }}>Edit profile</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl }}>
          <HeaderStat label="Games" value={profileGamesPlayed} />
          <HeaderStat label="Rating" value={Number(profileRating).toFixed(1)} />
          <HeaderStat label="Friends" value={trustedPlayers.length} />
        </View>

        <View style={{ marginTop: spacing.lg, borderRadius: 16, borderWidth: 1, borderColor: '#1d3148', backgroundColor: '#0b1118', padding: spacing.md }}>
          <Text style={{ color: colors.courtBlueLine, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>{profileLoading ? 'Loading profile' : 'Player profile'}</Text>
          <Text style={{ color: colors.white, fontWeight: '900', marginTop: 4 }}>{profileLoading ? 'Syncing player record...' : user?.email ?? 'Signed in'}</Text>
          {profileError ? <Text style={{ color: colors.warning, fontWeight: '800', marginTop: spacing.xs }}>{profileError}</Text> : null}
          <Pressable
            onPress={async () => {
              await signOut();
            }}
            style={({ pressed }) => ({
              alignSelf: 'flex-start',
              marginTop: spacing.sm,
              borderRadius: radius.pill,
              backgroundColor: colors.white,
              paddingHorizontal: spacing.md,
              paddingVertical: 8,
              opacity: pressed ? 0.78 : 1
            })}
          >
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>Sign out</Text>
          </Pressable>
        </View>
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
          <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
          <View style={{ padding: spacing.lg }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
            <View>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22 }}>This week</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 3 }}>{activity.weekMatches} matches / {activity.weekMinutes} active minutes</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: colors.courtBlue, fontFamily: 'monospace', fontWeight: '900', fontSize: 30, lineHeight: 33 }}>{activity.weekMinutes}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11 }}>minutes</Text>
            </View>
          </View>
          {activity.errorMessage ? <Text style={{ color: colors.warning, fontWeight: '800', marginTop: spacing.xs }}>{activity.errorMessage}</Text> : null}

          <View style={{ marginTop: spacing.lg, borderRadius: 16, backgroundColor: '#f8fbff', borderWidth: 1, borderColor: colors.line, padding: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 92, paddingHorizontal: spacing.xs }}>
              {activity.weeklyEffort.map((item, index) => {
                const isActive = item.minutes > 0;
                const height = isActive ? Math.max(30, item.minutes * 0.56) : 9;

                return (
                  <View key={`${item.day}-${index}`} style={{ width: 28, alignItems: 'center', justifyContent: 'flex-end' }}>
                    <View
                      style={{
                        width: 8,
                        height,
                        borderRadius: 99,
                        backgroundColor: isActive ? colors.courtBlue : colors.white,
                        borderWidth: 1,
                        borderColor: isActive ? colors.courtBlue : colors.line,
                        opacity: isActive ? 1 : 0.9
                      }}
                    />
                    <Text style={{ color: isActive ? colors.ink : colors.muted, fontSize: 9, fontWeight: '900', fontFamily: 'monospace', marginTop: spacing.xs }}>
                      {isActive ? item.minutes : '--'}
                    </Text>
                  </View>
                );
              })}
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm }}>
              {activity.weeklyEffort.map((item, index) => (
                <View key={`${item.day}-label-${index}`} style={{ width: 28, alignItems: 'center' }}>
                  <Text style={{ color: item.minutes > 0 ? colors.courtBlue : colors.muted, fontSize: 10, fontWeight: '900', fontFamily: 'monospace' }}>{item.day}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            {[
              ['Games', `${activity.weekMatches}`],
              ['Minutes', `${activity.weekMinutes}`],
              ['Next', activity.nextGameLabel]
            ].map(([label, value]) => (
              <View key={label} style={{ flex: 1, backgroundColor: colors.courtBlueSoft, borderRadius: 12, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.sm }}>
                <Text style={{ color: colors.courtBlueDark, fontWeight: '900', fontSize: 13 }}>{value}</Text>
                <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 9, textTransform: 'uppercase', marginTop: 2 }}>{label}</Text>
              </View>
            ))}
          </View>
          </View>
        </View>

        <SectionHeader title="Reliability" action="Public signal" />
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <MetricCard label="Rating" value={Number(profileRating).toFixed(2)} detail={ratingDetail} />
          <MetricCard label="Check-ins" value={checkInValue} detail={checkInDetail} />
        </View>
        <RatingMovementCard
          errorMessage={ratingEvents.errorMessage}
          events={ratingEvents.events}
          isLoading={ratingEvents.isLoading}
          recentDelta={ratingEvents.recentDelta}
        />

        <SectionHeader title="Upcoming" action={`${upcomingGames.length} live`} />
        {upcomingGames.length > 0 ? (
          <UpcomingGameStack expanded={upcomingStackOpen} games={upcomingGames} onToggle={() => setUpcomingStackOpen((current) => !current)} />
        ) : (
          <View style={{ backgroundColor: colors.card, borderRadius: 16, padding: spacing.lg, borderWidth: 1, borderColor: colors.line }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>No games joined yet</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>Join a feed game or publish one from Host.</Text>
          </View>
        )}

        <SectionHeader title="Game history" action="Fast host" />
        <PastGameStack
          expanded={historyStackOpen}
          games={pastGames}
          scores={scores}
          onRate={setPendingRating}
          onReplay={setPendingReplay}
          onScore={setPendingScore}
          onToggle={() => setHistoryStackOpen((current) => !current)}
        />

        {friends.pendingGameInvites.length > 0 ? (
          <>
            <SectionHeader title="Game invites" action={`${friends.pendingGameInvites.length} pending`} />
            <View style={{ gap: spacing.sm }}>
              {friends.pendingGameInvites.map((invite) => (
                <GameInviteCard
                  key={invite.id}
                  invite={invite}
                  venues={venues}
                  onAccept={async () => {
                    try {
                      await friends.respondGameInvite(invite.id, 'accepted');
                      await backendGames.refreshGames();
                      showToast('Game invite accepted');
                    } catch (error) {
                      showToast(error instanceof Error ? error.message : 'Could not accept invite');
                    }
                  }}
                  onDecline={async () => {
                    try {
                      await friends.respondGameInvite(invite.id, 'declined');
                      showToast('Game invite declined');
                    } catch (error) {
                      showToast(error instanceof Error ? error.message : 'Could not decline invite');
                    }
                  }}
                />
              ))}
            </View>
          </>
        ) : null}

        <SectionHeader title="Friends" action={friends.isLoading ? 'Syncing' : `${trustedPlayers.length} friends`} />
        {friends.errorMessage ? <Text style={{ color: colors.warning, fontWeight: '800' }}>{friends.errorMessage}</Text> : null}
        <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
          <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
          <View style={{ padding: spacing.lg, gap: spacing.md }}>
            {friends.incomingFriendRequests.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Requests</Text>
                {friends.incomingFriendRequests.map((player) => (
                  <FriendRequestCard
                    key={player.id}
                    player={player}
                    onAccept={async () => {
                      try {
                        if (!player.friendshipId) return;
                        await friends.respondFriendRequest(player.friendshipId, 'accepted');
                        showToast(`${player.name} added to Friends`);
                      } catch (error) {
                        showToast(error instanceof Error ? error.message : 'Could not accept request');
                      }
                    }}
                    onDecline={async () => {
                      try {
                        if (!player.friendshipId) return;
                        await friends.respondFriendRequest(player.friendshipId, 'declined');
                        showToast(`Friend request declined`);
                      } catch (error) {
                        showToast(error instanceof Error ? error.message : 'Could not decline request');
                      }
                    }}
                  />
                ))}
              </View>
            ) : null}

            <View style={{ gap: spacing.sm }}>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Friends</Text>
              {trustedPlayers.length > 0 ? (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}>
                  {trustedPlayers.map((player) => (
                    <Pressable
                      key={player.id}
                      onPress={() => setSelectedPlayer(player)}
                      style={({ pressed }) => ({
                        width: 142,
                        backgroundColor: '#f8fbff',
                        borderRadius: 14,
                        borderWidth: 1,
                        borderColor: colors.line,
                        padding: spacing.md,
                        opacity: pressed ? 0.82 : 1
                      })}
                    >
                      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
                        <Text style={{ color: colors.white, fontWeight: '900' }}>{player.initials}</Text>
                      </View>
                      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 15, marginTop: spacing.sm }}>{player.name}</Text>
                      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, marginTop: 3 }}>{player.level}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : (
                <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19 }}>Complete games, then add players from Match history players.</Text>
              )}
            </View>

            {hiddenCrewPlayers.length > 0 ? (
              <View style={{ gap: spacing.sm }}>
                <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Hidden friends</Text>
                {hiddenCrewPlayers.map((player) => (
                  <View key={`hidden-${player.id}`} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, backgroundColor: '#f8fbff', borderRadius: 14, borderWidth: 1, borderColor: colors.line, padding: spacing.md }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 14 }}>{player.name}</Text>
                      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11, marginTop: 2 }}>{player.level}</Text>
                    </View>
                    <Pressable
                      onPress={async () => {
                        if (isFriendPlayer(player)) {
                          await friends.setFriendRemoved(player.backendId, false);
                        } else {
                          setHiddenCrewIds((current) => current.filter((id) => id !== player.id));
                        }
                        showToast(`${player.name} restored to friends`);
                      }}
                      style={({ pressed }) => ({
                        height: 34,
                        borderRadius: radius.pill,
                        backgroundColor: colors.courtBlue,
                        paddingHorizontal: spacing.md,
                        alignItems: 'center',
                        justifyContent: 'center',
                        opacity: pressed ? 0.82 : 1
                      })}
                    >
                      <Text style={{ color: colors.white, fontWeight: '900', fontSize: 11, textTransform: 'uppercase' }}>Restore</Text>
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}

            <View style={{ gap: spacing.sm }}>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Match history players</Text>
              {discoverablePlayers.map((player) => (
                <ConnectionRow
                  key={`connection-${player.id}`}
                  expanded={expandedConnectionId === player.id}
                  onAddFriend={async () => {
                    try {
                      await addPlayerAsFriend(player);
                    } catch (error) {
                      showToast(error instanceof Error ? error.message : 'Could not send friend request');
                    }
                  }}
                  onToggle={() => setExpandedConnectionId((current) => (current === player.id ? null : player.id))}
                  player={player}
                />
              ))}
            </View>
          </View>
        </View>

        <SectionHeader title="Settings" action={settingsOpen ? 'Hide' : 'Show'} />
        <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
          <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
          <View style={{ padding: spacing.lg, gap: spacing.sm }}>
            <Pressable
              onPress={() => setSettingsOpen((current) => !current)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                justifyContent: 'space-between',
                gap: spacing.md,
                opacity: pressed ? 0.78 : 1
              })}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 18 }}>Preferences and alerts</Text>
                <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{preferredCourt} / {alertTime} / {alertLevel}</Text>
              </View>
              <Text style={{ color: colors.courtBlue, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>{settingsOpen ? 'Close' : 'Open'}</Text>
            </Pressable>

            {settingsOpen ? (
              <View style={{ gap: spacing.md, paddingTop: spacing.sm }}>
                <View>
                  <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Preferred court</Text>
                  <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{venuesError ? 'Showing saved court list.' : 'Pick the venue you want surfaced first.'}</Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  {venues.slice(0, 4).map((venue) => (
                    <PreferenceChip
                      key={venue.id}
                      label={venue.name.split(' ')[0]}
                      active={preferredVenue?.id === venue.id}
                      onPress={async () => {
                        await updateProfile({ preferred_court_id: venue.id });
                        showToast(`Preferred court set to ${venue.name}`);
                      }}
                    />
                  ))}
                </View>

                <View style={{ height: 1, backgroundColor: colors.line }} />

                <View>
                  <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Game alerts</Text>
                  <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>Decide when and what level should ping you.</Text>
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
                  {['Morning', 'Midday', 'Evenings', 'Weekend'].map((time) => (
                    <PreferenceChip key={time} label={time} active={alertTime === time} onPress={() => setAlertTime(time)} />
                  ))}
                  {['3.5+', '4.0+', '4.5+'].map((level) => (
                    <PreferenceChip key={level} label={level} active={alertLevel === level} onPress={() => setAlertLevel(level)} />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        </View>
      </View>

      {pendingReplay ? (
        <ReplayConfirmModal
          game={pendingReplay}
          onCancel={() => setPendingReplay(null)}
          onConfirm={() => {
            const replayGame = makeReplayGame(pendingReplay);
            addGame(replayGame);
            setPendingReplay(null);
            showToast('Replay game created');
            router.push(`/game/${replayGame.id}`);
          }}
        />
      ) : null}

      {pendingRating ? (
        <RatingOppositionModal
          game={pendingRating}
          onCancel={() => setPendingRating(null)}
          onSubmit={async (level) => {
            try {
              if (isUuid(pendingRating.id)) {
                await saveBackendOppositionRating({ gameId: pendingRating.id, rating: level });
                await ratingEvents.refreshEvents();
              }

              setPendingRating(null);
              showToast(isUuid(pendingRating.id) ? 'Opposition rating saved' : `Opposition rated ${level}`);
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not save opposition rating');
            }
          }}
        />
      ) : null}

      {pendingScore ? (
        <ScoreGameModal
          game={pendingScore}
          onCancel={() => setPendingScore(null)}
          onSubmit={async ({ format, score }) => {
            try {
              if (user && isUuid(pendingScore.id)) {
                await saveBackendScore({
                  gameId: pendingScore.id,
                  score,
                  format
                });
                await backendGames.refreshGames();
                await activity.refreshStats();
              }

              saveScore(pendingScore.id, score);
              setPendingScore(null);
              showToast(isUuid(pendingScore.id) ? 'Score saved' : `Score saved ${score}`);
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not save score');
            }
          }}
        />
      ) : null}
    </ScrollView>

      {selectedPlayer ? (
        <PlayerProfileModal
          player={selectedPlayer}
          onClose={() => setSelectedPlayer(null)}
          onInvite={async () => {
            try {
              await addPlayerAsFriend(selectedPlayer);
              setSelectedPlayer(null);
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not send friend request');
            }
          }}
          onRemove={
            isFriendPlayer(selectedPlayer) && selectedPlayer.friendshipStatus === 'accepted'
              ? async () => {
                  await friends.setFriendRemoved(selectedPlayer.backendId, true);
                  setSelectedPlayer(null);
                  showToast(`${selectedPlayer.name} removed from friends`);
                }
              : undefined
          }
        />
      ) : null}

      {pendingInvitePlayer && isFriendPlayer(pendingInvitePlayer) ? (
        <InviteGamePickerModal
          games={hostedBackendGames}
          onCancel={() => setPendingInvitePlayer(null)}
          onSelect={async (game) => {
            try {
              await friends.sendGameInvite(game.id, pendingInvitePlayer.backendId);
              showToast(`Game invite sent to ${pendingInvitePlayer.name}`);
              setPendingInvitePlayer(null);
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not send invite');
            }
          }}
          player={pendingInvitePlayer}
          venues={venues}
        />
      ) : null}

      {avatarCreatorOpen ? (
        <AvatarCreatorModal
          config={avatar}
          initials={profileInitials}
          onCancel={() => setAvatarCreatorOpen(false)}
          onSave={async (nextConfig) => {
            try {
              await updateProfile({ avatar: nextConfig });
              setAvatarCreatorOpen(false);
              showToast('Avatar saved to profile');
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not save avatar');
            }
          }}
        />
      ) : null}

      {profileEditorOpen ? (
        <ProfileEditorModal
          displayName={profileName}
          level={profileLevel}
          preferredCourtId={preferredVenue?.id ?? null}
          venues={venues}
          onCancel={() => setProfileEditorOpen(false)}
          onSave={async (nextProfile) => {
            try {
              await updateProfile(nextProfile);
              setProfileEditorOpen(false);
              showToast('Profile saved');
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not save profile');
            }
          }}
        />
      ) : null}
    </View>
  );
}

function HeaderStat({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: '#0b1118', borderWidth: 1, borderColor: '#1d3148', padding: spacing.md }}>
      <Text style={{ color: colors.white, fontFamily: 'monospace', fontWeight: '900', fontSize: 19 }}>{value}</Text>
      <Text style={{ color: '#9eacba', fontWeight: '900', fontSize: 10, textTransform: 'uppercase', marginTop: 3 }}>{label}</Text>
    </View>
  );
}

function UserAvatar({ config, initials, size }: { config: AvatarConfig; initials: string; size: number }) {
  const inset = Math.round(size * 0.18);
  const markSize = Math.round(size * 0.22);

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: config.color,
        borderWidth: 3,
        borderColor: colors.white,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden'
      }}
    >
      {config.mark === 'line' ? (
        <>
          <View style={{ position: 'absolute', left: inset, right: inset, top: size / 2, height: 2, backgroundColor: 'rgba(255,255,255,0.34)' }} />
          <View style={{ position: 'absolute', top: inset, bottom: inset, left: size / 2, width: 2, backgroundColor: 'rgba(255,255,255,0.24)' }} />
        </>
      ) : null}
      {config.mark === 'dot' ? (
        <>
          <View style={{ position: 'absolute', right: inset, top: inset, width: markSize, height: markSize, borderRadius: 99, backgroundColor: colors.stravaOrange }} />
          <View style={{ position: 'absolute', left: inset, bottom: inset, width: markSize + 6, height: markSize + 6, borderRadius: 99, borderWidth: 2, borderColor: 'rgba(255,255,255,0.42)' }} />
        </>
      ) : null}
      {config.mark === 'split' ? (
        <>
          <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: size / 2, backgroundColor: 'rgba(5, 7, 10, 0.22)' }} />
          <View style={{ position: 'absolute', right: inset, top: inset, width: markSize, height: markSize, borderRadius: 99, backgroundColor: colors.stravaOrange }} />
        </>
      ) : null}
      <Text style={{ color: colors.white, fontWeight: '900', fontSize: Math.round(size * 0.32) }}>{initials}</Text>
    </View>
  );
}

function AvatarCreatorModal({
  config,
  initials,
  onCancel,
  onSave
}: {
  config: AvatarConfig;
  initials: string;
  onCancel: () => void;
  onSave: (config: AvatarConfig) => Promise<void> | void;
}) {
  const [draft, setDraft] = useState<AvatarConfig>(config);

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: draft.color }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <UserAvatar initials={initials} size={86} config={draft} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Create avatar</Text>
              <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>Profile image</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>Saved to your player profile.</Text>
            </View>
          </View>

          <View>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Color</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
              {avatarColors.map((option) => {
                const active = draft.color === option.value;
                return (
                  <Pressable
                    key={option.id}
                    onPress={() => setDraft((current) => ({ ...current, color: option.value }))}
                    style={({ pressed }) => ({
                      width: 58,
                      height: 46,
                      borderRadius: 14,
                      backgroundColor: option.value,
                      borderWidth: active ? 3 : 1,
                      borderColor: active ? colors.ink : colors.line,
                      opacity: pressed ? 0.78 : 1
                    })}
                  />
                );
              })}
            </View>
          </View>

          <View>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Mark</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
              {avatarMarks.map((mark) => {
                const active = draft.mark === mark;
                return (
                  <Pressable
                    key={mark}
                    onPress={() => setDraft((current) => ({ ...current, mark }))}
                    style={({ pressed }) => ({
                      flex: 1,
                      borderRadius: 14,
                      backgroundColor: active ? colors.courtBlue : colors.white,
                      borderWidth: 1,
                      borderColor: active ? colors.courtBlue : colors.line,
                      paddingVertical: 12,
                      alignItems: 'center',
                      opacity: pressed ? 0.78 : 1
                    })}
                  >
                    <Text style={{ color: active ? colors.white : colors.ink, fontWeight: '900', fontSize: 12, textTransform: 'capitalize' }}>{mark}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onCancel} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => void onSave(draft)} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.courtBlue, opacity: pressed ? 0.82 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>Save avatar</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function ProfileEditorModal({
  displayName,
  level,
  onCancel,
  onSave,
  preferredCourtId,
  venues
}: {
  displayName: string;
  level: Player['level'];
  onCancel: () => void;
  onSave: (profile: { display_name: string; level: Player['level']; preferred_court_id: string | null }) => Promise<void> | void;
  preferredCourtId: string | null;
  venues: Venue[];
}) {
  const [draftName, setDraftName] = useState(displayName);
  const [draftLevel, setDraftLevel] = useState<Player['level']>(level);
  const [draftVenueId, setDraftVenueId] = useState<string | null>(preferredCourtId);
  const levels: Player['level'][] = ['Beginner', 'Intermediate', 'Advanced', 'Pro'];

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Player profile</Text>
            <Text style={{ color: colors.ink, fontSize: 25, lineHeight: 29, fontWeight: '900', marginTop: 3 }}>Player details</Text>
          </View>

          <View>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Display name</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="Your name"
              placeholderTextColor="#9aa6b5"
              style={{
                height: 52,
                borderRadius: 15,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: '#f8fbff',
                paddingHorizontal: spacing.md,
                color: colors.ink,
                fontWeight: '800',
                fontSize: 15,
                marginTop: spacing.sm
              }}
            />
          </View>

          <View>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Level</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
              {levels.map((nextLevel) => (
                <PreferenceChip key={nextLevel} label={nextLevel} active={draftLevel === nextLevel} onPress={() => setDraftLevel(nextLevel)} />
              ))}
            </View>
          </View>

          <View>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Preferred court</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
              {venues.slice(0, 4).map((venue) => (
                <PreferenceChip key={venue.id} label={venue.name.split(' ')[0]} active={draftVenueId === venue.id} onPress={() => setDraftVenueId(venue.id)} />
              ))}
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onCancel} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() =>
                void onSave({
                  display_name: draftName.trim() || displayName,
                  level: draftLevel,
                  preferred_court_id: draftVenueId
                })
              }
              style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.courtBlue, opacity: pressed ? 0.82 : 1 })}
            >
              <Text style={{ color: colors.white, fontWeight: '900' }}>Save profile</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function ProfileMark() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: -10,
        top: 14,
        width: 144,
        height: 126,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#123b6e',
        opacity: 0.72,
        transform: [{ rotate: '8deg' }]
      }}
    >
      <View style={{ position: 'absolute', left: 72, top: 0, bottom: 0, width: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 63, height: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 35, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', right: 35, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', left: 20, top: 18, width: 20, height: 20, borderRadius: 99, backgroundColor: colors.stravaOrange }} />
      <View style={{ position: 'absolute', right: 18, bottom: 18, width: 24, height: 24, borderRadius: 99, borderWidth: 2, borderColor: '#79a8df' }} />
    </View>
  );
}

function SectionHeader({ action, title }: { action: string; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: spacing.md }}>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22 }}>{title}</Text>
      <Text style={{ color: colors.courtBlue, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>{action}</Text>
    </View>
  );
}

function isFriendPlayer(player: Player | FriendPlayer): player is FriendPlayer {
  return 'backendId' in player;
}

function getPlayerActionLabel(player: Player | FriendPlayer) {
  if (!isFriendPlayer(player)) return 'Add friend';
  if (!player.friendshipStatus) return 'Add friend';
  if (player.friendshipStatus === 'pending') return 'Pending';
  if (player.friendshipStatus === 'accepted') return 'Friend';
  return 'Add friend';
}

function ConnectionRow({
  expanded,
  onAddFriend,
  onToggle,
  player
}: {
  expanded: boolean;
  onAddFriend: () => Promise<void> | void;
  onToggle: () => void;
  player: Player | FriendPlayer;
}) {
  const actionLabel = getPlayerActionLabel(player);
  const actionDisabled = isFriendPlayer(player) && (player.friendshipStatus === 'pending' || player.friendshipStatus === 'accepted');

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: expanded ? colors.courtBlue : colors.line, overflow: 'hidden', ...shadows.card }}>
      <Pressable
        onPress={onToggle}
        style={({ pressed }) => ({
          padding: spacing.lg,
          opacity: pressed ? 0.82 : 1
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: colors.white, fontWeight: '900' }}>{player.initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>{player.name}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, marginTop: 3 }}>{player.level} / {player.gamesPlayed} games</Text>
          </View>
          <Text style={{ color: colors.courtBlue, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>{expanded ? 'Close' : 'View'}</Text>
        </View>
      </Pressable>

      {expanded ? (
        <View style={{ borderTopWidth: 1, borderTopColor: colors.line, padding: spacing.lg, paddingTop: spacing.md }}>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <MiniStat label="Rating" value={player.rating.toFixed(2)} />
            <MiniStat label="Court" value={player.preferredCourt.split(' ')[0]} />
          </View>
          <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: spacing.md }}>
            {player.hasPlayedWithMe ? 'Shared completed game history. Add as a friend to make future invites available.' : 'Player profile.'}
          </Text>
          <Pressable
            disabled={actionDisabled}
            onPress={() => void onAddFriend()}
            style={({ pressed }) => ({
              marginTop: spacing.md,
              height: 46,
              borderRadius: 15,
              backgroundColor: actionDisabled ? '#7f8da3' : colors.courtBlue,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.82 : 1
            })}
          >
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 13, textTransform: 'uppercase' }}>{actionLabel}</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function UpcomingGameStack({ expanded, games, onToggle }: { expanded: boolean; games: Game[]; onToggle: () => void }) {
  const visibleGames = expanded ? games : games.slice(0, 1);
  const previewCount = Math.min(games.length - 1, 2);

  return (
    <View style={{ gap: expanded ? spacing.sm : 0, paddingBottom: !expanded && previewCount > 0 ? 22 : 0 }}>
      {!expanded && previewCount > 0
        ? Array.from({ length: previewCount }).map((_, index) => (
            <StackPreviewLayer
              key={`upcoming-preview-${index}`}
              index={index}
              tone={index === 0 ? colors.courtBlueLine : '#c7d8ee'}
            />
          ))
        : null}

      {visibleGames.map((game, index) => (
        <CompactGameCard
          key={game.id}
          game={game}
          onPress={index === 0 && games.length > 1 ? onToggle : undefined}
          stackAction={index === 0 && games.length > 1 ? (expanded ? 'Collapse' : `${games.length - 1} more`) : undefined}
        />
      ))}
    </View>
  );
}

function PastGameStack({
  expanded,
  games,
  onRate,
  onReplay,
  onScore,
  onToggle,
  scores
}: {
  expanded: boolean;
  games: Game[];
  onRate: (game: Game) => void;
  onReplay: (game: Game) => void;
  onScore: (game: Game) => void;
  onToggle: () => void;
  scores: Record<string, string>;
}) {
  const visibleGames = expanded ? games : games.slice(0, 1);
  const previewCount = Math.min(games.length - 1, 2);

  if (!games.length) {
    return (
      <View style={{ backgroundColor: colors.card, borderRadius: 16, padding: spacing.lg, borderWidth: 1, borderColor: colors.line }}>
        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>No game history yet</Text>
        <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>Completed games will stack here.</Text>
      </View>
    );
  }

  return (
    <View style={{ gap: expanded ? spacing.sm : 0, paddingBottom: !expanded && previewCount > 0 ? 22 : 0 }}>
      {!expanded && previewCount > 0
        ? Array.from({ length: previewCount }).map((_, index) => (
            <StackPreviewLayer
              key={`history-preview-${index}`}
              index={index}
              tone={index === 0 ? colors.courtBlueLine : '#c7d8ee'}
            />
          ))
        : null}

      {visibleGames.map((game, index) => (
        <PastGameCard
          key={game.id}
          game={game}
          score={scores[game.id]}
          stackAction={index === 0 && games.length > 1 ? (expanded ? 'Collapse' : `${games.length - 1} more`) : undefined}
          onRate={() => onRate(game)}
          onReplay={() => onReplay(game)}
          onScore={() => onScore(game)}
          onToggleStack={index === 0 && games.length > 1 ? onToggle : undefined}
        />
      ))}
    </View>
  );
}

function StackPreviewLayer({ index, tone }: { index: number; tone: string }) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 10 + index * 8,
        right: 10 + index * 8,
        bottom: 6 + index * 10,
        height: 54,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: tone,
        backgroundColor: index === 0 ? '#f8fbff' : colors.white,
        opacity: 0.95 - index * 0.14,
        ...shadows.card
      }}
    />
  );
}

function CompactGameCard({ game, onPress, stackAction }: { game: Game; onPress?: () => void; stackAction?: string }) {
  const venue = getVenue(game.venueId);
  const { hour, minute } = splitTime(game.time);
  const cost = getGameCost(game);
  const openSpots = game.maxPlayers - game.playerIds.length;

  return (
    <Pressable
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: stackAction ? colors.courtBlueLine : colors.line,
        overflow: 'hidden',
        opacity: pressed ? 0.84 : 1,
        ...shadows.card
      })}
    >
      <View style={{ height: 4, backgroundColor: colors.courtBlue }} />
      <View style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.md }}>
        <View style={{ width: 64, borderRadius: 12, backgroundColor: colors.courtBlueSoft, borderWidth: 1, borderColor: colors.courtBlueLine, alignItems: 'center', paddingVertical: spacing.sm }}>
          <Text style={{ color: colors.stravaOrange, fontWeight: '900', fontSize: 10 }}>{game.dateLabel}</Text>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 29, lineHeight: 29, fontFamily: 'monospace', marginTop: spacing.xs }}>{hour}</Text>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 29, lineHeight: 29, fontFamily: 'monospace' }}>{minute}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>{venue?.name}</Text>
          <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{venue?.area} / {game.durationMins} min</Text>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.md }}>
            <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12 }}>{openSpots} open / {game.skill}</Text>
            <Text style={{ color: colors.ink, fontWeight: '900', fontFamily: 'monospace' }}>{stackAction ?? `฿${cost.perPlayer}`}</Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

function GameInviteCard({
  invite,
  onAccept,
  onDecline,
  venues
}: {
  invite: PendingGameInvite;
  onAccept: () => Promise<void> | void;
  onDecline: () => Promise<void> | void;
  venues: Venue[];
}) {
  const venue = getVenue(invite.venueId, venues);
  const startsAt = new Date(invite.startsAt);
  const dateLabel = startsAt.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
  const hour = startsAt.toLocaleTimeString('en-GB', { hour: '2-digit', hour12: false });
  const minute = startsAt.toLocaleTimeString('en-GB', { minute: '2-digit' });
  const openSpots = Math.max(invite.maxPlayers - invite.playerCount, 0);

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
      <View style={{ height: 4, backgroundColor: colors.stravaOrange }} />
      <View style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.md }}>
        <View style={{ width: 64, borderRadius: 12, backgroundColor: colors.ink, borderWidth: 1, borderColor: '#1d3148', alignItems: 'center', paddingVertical: spacing.sm, justifyContent: 'center' }}>
          <Text style={{ color: colors.stravaOrange, fontWeight: '900', fontSize: 10 }}>{dateLabel}</Text>
          <Text style={{ color: colors.white, fontWeight: '900', fontSize: 29, lineHeight: 29, fontFamily: 'monospace', marginTop: spacing.xs }}>{hour}</Text>
          <Text style={{ color: colors.white, fontWeight: '900', fontSize: 29, lineHeight: 29, fontFamily: 'monospace' }}>{minute}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 11, textTransform: 'uppercase' }}>Invited by {invite.inviterName}</Text>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17, marginTop: 3 }}>{venue?.name ?? 'Game invite'}</Text>
          <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>
            {venue?.area ?? invite.venueId} / {invite.durationMins} min / {openSpots} open
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <Pressable
              onPress={() => void onDecline()}
              style={({ pressed }) => ({
                flex: 1,
                height: 38,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.white,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.78 : 1
              })}
            >
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>Decline</Text>
            </Pressable>
            <Pressable
              onPress={() => void onAccept()}
              style={({ pressed }) => ({
                flex: 1,
                height: 38,
                borderRadius: radius.pill,
                backgroundColor: colors.courtBlue,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.78 : 1
              })}
            >
              <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>Accept</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function FriendRequestCard({
  onAccept,
  onDecline,
  player
}: {
  onAccept: () => Promise<void> | void;
  onDecline: () => Promise<void> | void;
  player: FriendPlayer;
}) {
  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
      <View style={{ height: 4, backgroundColor: colors.courtBlue }} />
      <View style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.md, alignItems: 'center' }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: colors.white, fontWeight: '900', fontSize: 16 }}>{player.initials}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 11, textTransform: 'uppercase' }}>Friend request</Text>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17, marginTop: 3 }}>{player.name}</Text>
          <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{player.level} / Rating {player.rating.toFixed(2)}</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <Pressable
              onPress={() => void onDecline()}
              style={({ pressed }) => ({
                flex: 1,
                height: 38,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: colors.line,
                backgroundColor: colors.white,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.78 : 1
              })}
            >
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>Decline</Text>
            </Pressable>
            <Pressable
              onPress={() => void onAccept()}
              style={({ pressed }) => ({
                flex: 1,
                height: 38,
                borderRadius: radius.pill,
                backgroundColor: colors.courtBlue,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.78 : 1
              })}
            >
              <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>Accept</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function InviteGamePickerModal({
  games,
  onCancel,
  onSelect,
  player,
  venues
}: {
  games: Game[];
  onCancel: () => void;
  onSelect: (game: Game) => Promise<void> | void;
  player: FriendPlayer;
  venues: Venue[];
}) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Choose game</Text>
            <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>Invite {player.name}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{games.length} hosted games available</Text>
          </View>

          <View style={{ gap: spacing.sm }}>
            {games.map((game) => {
              const venue = getVenue(game.venueId, venues);
              const time = splitTime(game.time);
              const openSpots = Math.max(game.maxPlayers - game.playerIds.length, 0);

              return (
                <Pressable
                  key={game.id}
                  onPress={() => void onSelect(game)}
                  style={({ pressed }) => ({
                    borderRadius: 16,
                    borderWidth: 1,
                    borderColor: colors.courtBlueLine,
                    backgroundColor: colors.courtBlueSoft,
                    padding: spacing.md,
                    opacity: pressed ? 0.78 : 1
                  })}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                    <View style={{ width: 52, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.courtBlueLine, alignItems: 'center', paddingVertical: spacing.sm }}>
                      <Text style={{ color: colors.stravaOrange, fontSize: 10, fontWeight: '900' }}>{game.dateLabel}</Text>
                      <Text style={{ color: colors.ink, fontFamily: 'monospace', fontSize: 22, lineHeight: 22, fontWeight: '900', marginTop: 2 }}>{time.hour}</Text>
                      <Text style={{ color: colors.ink, fontFamily: 'monospace', fontSize: 22, lineHeight: 22, fontWeight: '900' }}>{time.minute}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>{venue?.name ?? 'Hosted game'}</Text>
                      <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 3 }}>
                        {venue?.area ?? game.venueId} / {openSpots} open / {game.skill}
                      </Text>
                    </View>
                    <Text style={{ color: colors.courtBlue, fontWeight: '900', fontSize: 12 }}>Invite</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable onPress={onCancel} style={({ pressed }) => ({ height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
            <Text style={{ color: colors.ink, fontWeight: '900' }}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function MetricCard({ detail, label, value }: { detail: string; label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, ...shadows.card }}>
      <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 11, textTransform: 'uppercase' }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 34, lineHeight: 39, fontFamily: 'monospace', marginTop: spacing.xs }}>{value}</Text>
      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12 }}>{detail}</Text>
    </View>
  );
}

function RatingMovementCard({
  errorMessage,
  events,
  isLoading,
  recentDelta
}: {
  errorMessage: string | null;
  events: Array<ReturnType<typeof useRatingEvents>['events'][number]>;
  isLoading: boolean;
  recentDelta: number;
}) {
  const deltaLabel = `${recentDelta >= 0 ? '+' : ''}${recentDelta.toFixed(2)}`;

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
      <View style={{ height: 4, backgroundColor: recentDelta < 0 ? colors.stravaOrange : colors.courtBlue }} />
      <View style={{ padding: spacing.lg, gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Rating movement</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{isLoading ? 'Syncing rating movement' : events.length ? 'Recent rating movement' : 'No rating movement yet'}</Text>
          </View>
          <Text style={{ color: recentDelta < 0 ? colors.stravaOrange : colors.courtBlue, fontFamily: 'monospace', fontWeight: '900', fontSize: 24, lineHeight: 28 }}>{deltaLabel}</Text>
        </View>

        {errorMessage ? <Text style={{ color: colors.warning, fontWeight: '800' }}>{errorMessage}</Text> : null}

        {events.slice(0, 3).map((event) => (
          <View key={event.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, backgroundColor: colors.courtBlueSoft, borderRadius: 12, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.sm }}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 13 }}>{event.label}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11, marginTop: 2 }}>{event.note || new Date(event.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</Text>
            </View>
            <Text style={{ color: Number(event.delta) < 0 ? colors.stravaOrange : colors.courtBlue, fontFamily: 'monospace', fontWeight: '900' }}>
              {Number(event.delta) >= 0 ? '+' : ''}{Number(event.delta).toFixed(2)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function PastGameCard({
  game,
  onRate,
  onReplay,
  onScore,
  onToggleStack,
  score,
  stackAction
}: {
  game: Game;
  score?: string;
  stackAction?: string;
  onRate: () => void;
  onReplay: () => void;
  onScore: () => void;
  onToggleStack?: () => void;
}) {
  const venue = getVenue(game.venueId);

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 16, padding: spacing.lg, borderWidth: 1, borderColor: stackAction ? colors.courtBlueLine : colors.line, ...shadows.card }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
        <Pressable
          disabled={!onToggleStack}
          onPress={onToggleStack}
          style={({ pressed }) => ({
            flex: 1,
            opacity: pressed ? 0.8 : 1
          })}
        >
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>{venue?.name}</Text>
          <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / {game.durationMins} min</Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
            <ScoreBadge label="Score" value={score ?? 'Not saved'} />
            <ScoreBadge label="Level" value={game.skill} />
          </View>
          {stackAction ? (
            <Text style={{ color: colors.courtBlue, fontWeight: '900', fontSize: 12, textTransform: 'uppercase', marginTop: spacing.sm }}>{stackAction}</Text>
          ) : null}
        </Pressable>
        <View style={{ gap: spacing.sm }}>
          <Pressable onPress={onScore} style={{ alignSelf: 'flex-start', backgroundColor: colors.white, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 9, borderWidth: 1, borderColor: colors.line }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>Score</Text>
          </Pressable>
          <Pressable onPress={onRate} style={{ alignSelf: 'flex-start', backgroundColor: colors.courtBlueSoft, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 9, borderWidth: 1, borderColor: colors.courtBlueLine }}>
            <Text style={{ color: colors.courtBlueDark, fontWeight: '900', fontSize: 12 }}>Rate</Text>
          </Pressable>
          <Pressable onPress={onReplay} style={{ alignSelf: 'flex-start', backgroundColor: colors.ink, borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 9 }}>
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>Replay</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function ScoreBadge({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.courtBlueSoft, borderRadius: 12, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.sm }}>
      <Text style={{ color: colors.courtBlueDark, fontWeight: '900', fontSize: 9, textTransform: 'uppercase' }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12, marginTop: 3 }} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

function PlayerProfileModal({
  onClose,
  onInvite,
  onRemove,
  player
}: {
  onClose: () => void;
  onInvite: () => Promise<void> | void;
  onRemove?: () => Promise<void> | void;
  player: Player | FriendPlayer;
}) {
  const actionLabel = getPlayerActionLabel(player);
  const actionDisabled = isFriendPlayer(player) && (player.friendshipStatus === 'accepted' || player.friendshipStatus === 'pending');

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: player.hasPlayedWithMe ? colors.courtBlue : '#7f8da3' }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View style={{ flexDirection: 'row', gap: spacing.md, alignItems: 'center' }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: colors.white, fontWeight: '900', fontSize: 20 }}>{player.initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>{player.hasPlayedWithMe ? 'Played together' : 'New player'}</Text>
              <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 2 }}>{player.name}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 3 }}>{player.level} / {player.gamesPlayed} games</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <MiniStat label="Rating" value={player.rating.toFixed(2)} />
            <MiniStat label="Court" value={player.preferredCourt.split(' ')[0]} />
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Player signal</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
              Shows match fit from shared games, common courts and rating history.
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onClose} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Close</Text>
            </Pressable>
            <Pressable disabled={actionDisabled} onPress={() => void onInvite()} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: actionDisabled ? '#7f8da3' : colors.courtBlue, opacity: pressed ? 0.82 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>{actionLabel}</Text>
            </Pressable>
          </View>

          {onRemove ? (
            <Pressable onPress={() => void onRemove()} style={({ pressed }) => ({ alignSelf: 'center', opacity: pressed ? 0.72 : 1 })}>
              <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 12 }}>Remove from friends</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </View>
  );
}

function ToolCard({ title, value }: { title: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.lg }}>
      <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 11, textTransform: 'uppercase' }}>{title}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 15, lineHeight: 20, marginTop: spacing.sm }}>{value}</Text>
    </View>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.courtBlueSoft, borderRadius: 12, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.sm }}>
      <Text style={{ color: colors.courtBlueDark, fontWeight: '900', fontSize: 9, textTransform: 'uppercase' }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12, marginTop: 3 }}>{value}</Text>
    </View>
  );
}

function PreferenceChip({
  active,
  label,
  onPress
}: {
  active: boolean;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        borderRadius: radius.pill,
        backgroundColor: active ? colors.courtBlue : colors.white,
        borderWidth: 1,
        borderColor: active ? colors.courtBlue : colors.line,
        paddingHorizontal: spacing.md,
        paddingVertical: 10,
        opacity: pressed ? 0.8 : 1
      })}
    >
      <Text style={{ color: active ? colors.white : colors.ink, fontWeight: '900', fontSize: 12 }}>{label}</Text>
    </Pressable>
  );
}

function RatingOppositionModal({
  game,
  onCancel,
  onSubmit
}: {
  game: Game;
  onCancel: () => void;
  onSubmit: (level: OppositionRating) => Promise<void> | void;
}) {
  const venue = getVenue(game.venueId);
  const opponents = game.playerIds.filter((playerId) => playerId !== 'me').map((playerId) => players.find((player) => player.id === playerId)).filter(Boolean);
  const [selectedLevel, setSelectedLevel] = useState<OppositionRating>('balanced');
  const levels = [
    { id: 'soft' as const, label: 'Soft', detail: 'Easier match' },
    { id: 'balanced' as const, label: 'Balanced', detail: 'Good contest' },
    { id: 'strong' as const, label: 'Strong', detail: 'Hard match' }
  ];

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Rate opposition</Text>
              <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{venue?.name}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / {game.skill}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: colors.courtBlue, fontFamily: 'monospace', fontWeight: '900', fontSize: 28, lineHeight: 30 }}>{opponents.length}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11 }}>players</Text>
            </View>
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Rate the opposition</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
              {isUuid(game.id) ? 'Saved to the match record and reflected in player ratings.' : 'Saved to this game history.'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {levels.map((level) => {
              const active = selectedLevel === level.id;
              return (
                <Pressable
                  key={level.id}
                  onPress={() => setSelectedLevel(level.id)}
                  style={{
                    flex: 1,
                    borderRadius: 16,
                    backgroundColor: active ? colors.courtBlue : colors.white,
                    borderWidth: 1,
                    borderColor: active ? colors.courtBlue : colors.line,
                    padding: spacing.md,
                    minHeight: 88
                  }}
                >
                  <Text style={{ color: active ? colors.white : colors.ink, fontWeight: '900', fontSize: 15 }}>{level.label}</Text>
                  <Text style={{ color: active ? '#eaf1ff' : colors.muted, fontWeight: '800', fontSize: 12, marginTop: 4 }}>{level.detail}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.md }}>
            <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 10, textTransform: 'uppercase' }}>Players in the game</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
              {opponents.map((player) => (
                <View key={player?.id} style={{ paddingHorizontal: spacing.md, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.courtBlueSoft, borderWidth: 1, borderColor: colors.courtBlueLine }}>
                  <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>{player?.name}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onCancel} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => void onSubmit(selectedLevel)} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.courtBlue, opacity: pressed ? 0.82 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>Submit rating</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function ScoreGameModal({
  game,
  onCancel,
  onSubmit
}: {
  game: Game;
  onCancel: () => void;
  onSubmit: (result: { format: 'best-of-3' | 'one-set' | 'tie-break'; score: string }) => Promise<void> | void;
}) {
  const venue = getVenue(game.venueId);
  const [score, setScore] = useState('6-4, 4-6, 10-8');
  const [format, setFormat] = useState<'best-of-3' | 'one-set' | 'tie-break'>('best-of-3');
  const scoreOptions = ['6-1, 6-2', '6-4, 6-4', '6-4, 4-6, 10-8', '7-6, 6-7, 10-8'];

  const formats = [
    { id: 'best-of-3' as const, label: 'Best of 3' },
    { id: 'one-set' as const, label: 'One set' },
    { id: 'tie-break' as const, label: 'Tie-break' }
  ];

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Add score</Text>
              <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{venue?.name}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / {game.skill}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: colors.courtBlue, fontFamily: 'monospace', fontWeight: '900', fontSize: 28, lineHeight: 30 }}>Score</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11 }}>{isUuid(game.id) ? 'Match record' : 'Game history'}</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {formats.map((item) => {
              const active = format === item.id;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setFormat(item.id)}
                  style={{
                    flex: 1,
                    borderRadius: 16,
                    backgroundColor: active ? colors.courtBlue : colors.white,
                    borderWidth: 1,
                    borderColor: active ? colors.courtBlue : colors.line,
                    padding: spacing.md,
                    minHeight: 70
                  }}
                >
                  <Text style={{ color: active ? colors.white : colors.ink, fontWeight: '900', fontSize: 14 }}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Enter the match score</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
              This keeps the match history useful and feeds the ranking rules later.
            </Text>
          </View>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {scoreOptions.map((option) => {
              const active = score === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => setScore(option)}
                  style={{
                    borderRadius: radius.pill,
                    backgroundColor: active ? colors.courtBlue : colors.white,
                    borderWidth: 1,
                    borderColor: active ? colors.courtBlue : colors.line,
                    paddingHorizontal: spacing.md,
                    paddingVertical: 10
                  }}
                >
                  <Text style={{ color: active ? colors.white : colors.ink, fontWeight: '900', fontSize: 12 }}>{option}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onCancel} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={() => void onSubmit({ format, score })} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.courtBlue, opacity: pressed ? 0.82 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>Save score</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function ReplayConfirmModal({
  game,
  onCancel,
  onConfirm
}: {
  game: Game;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const venue = getVenue(game.venueId);
  const cost = getGameCost(game);
  const openSpots = game.maxPlayers - game.playerIds.length;
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + 7);
  const nextLabel = nextDate.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        bottom: 0,
        backgroundColor: 'rgba(5, 7, 10, 0.72)',
        padding: spacing.lg,
        justifyContent: 'center'
      }}
    >
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Replay summary</Text>
              <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{venue?.name}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / {game.durationMins} min</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: colors.courtBlue, fontFamily: 'monospace', fontWeight: '900', fontSize: 28, lineHeight: 30 }}>฿{cost.perPlayer}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 11 }}>per player</Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <SummaryChip label="Level" value={game.skill} />
            <SummaryChip label="Open spots" value={String(openSpots)} />
            <SummaryChip label="Replay date" value={nextLabel} />
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Create game confirmation</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
              This will create a new open game using the same court, level, and match length as the replayed session.
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs }}>
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => ({
                flex: 1,
                height: 52,
                borderRadius: 16,
                borderWidth: 1,
                borderColor: colors.line,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.white,
                opacity: pressed ? 0.78 : 1
              })}
            >
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={onConfirm}
              style={({ pressed }) => ({
                flex: 1,
                height: 52,
                borderRadius: 16,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.courtBlue,
                opacity: pressed ? 0.82 : 1
              })}
            >
              <Text style={{ color: colors.white, fontWeight: '900' }}>Create game</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function SummaryChip({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, padding: spacing.sm }}>
      <Text style={{ color: colors.muted, fontSize: 9, fontWeight: '900', textTransform: 'uppercase' }}>{label}</Text>
      <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '900', marginTop: 3 }}>{value}</Text>
    </View>
  );
}

function makeReplayGame(sourceGame: Game): Game {
  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + 7);
  const isoDate = nextDate.toISOString().slice(0, 10);
  const dateLabel = nextDate.toLocaleDateString('en-US', { weekday: 'short' });

  return {
    ...sourceGame,
    id: `replay-${sourceGame.id}-${Date.now()}`,
    dateLabel,
    isoDate,
    status: 'open',
    hostId: 'me',
    playerIds: ['me'],
    notes: `Replay of ${getVenue(sourceGame.venueId)?.name ?? 'your previous game'}.`
  };
}

function CourtMark() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: -30,
        top: 30,
        width: 142,
        height: 112,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: '#123b6e',
        opacity: 0.72,
        transform: [{ rotate: '-8deg' }]
      }}
    >
      <View style={{ position: 'absolute', left: 70, top: 0, bottom: 0, width: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 55, height: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 35, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', right: 35, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
    </View>
  );
}
