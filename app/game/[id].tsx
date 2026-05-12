import { Link, Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { Game as GameType } from '@/src/data/games';
import { me, players } from '@/src/data/players';
import { GameAttendanceRow, loadBackendGameAttendance, recordBackendMissedAttendance, useAttendance } from '@/src/hooks/useAttendance';
import { cancelBackendGame, completeBackendGame, joinBackendGame } from '@/src/hooks/useBackendGames';
import { useBooking } from '@/src/hooks/useBooking';
import { useAuth } from '@/src/hooks/useAuth';
import { useCourtSlot } from '@/src/hooks/useCourtSlot';
import { FriendPlayer, SentGameInvite, useFriends } from '@/src/hooks/useFriends';
import { useGameAccess } from '@/src/hooks/useGameAccess';
import { usePayments } from '@/src/hooks/usePayments';
import { DisplayPlayer, usePlayerProfiles } from '@/src/hooks/usePlayerProfiles';
import { useReminder } from '@/src/hooks/useReminders';
import { useToast } from '@/src/hooks/useToast';
import { useVenues } from '@/src/hooks/useVenues';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getGameCost, getVenue, splitTime } from '@/src/utils/game';

type GameDetailTab = 'overview' | 'players' | 'tools' | 'host';

function getPlayer(playerId: string) {
  if (playerId === me.id) return me;
  return players.find((player) => player.id === playerId);
}

function getDisplayPlayer(playerId: string, backendProfiles: Record<string, DisplayPlayer>) {
  if (playerId === 'me') return me;
  return getPlayer(playerId) ?? backendProfiles[playerId];
}

function getMockBookingId(gameId: string) {
  return `PU-${gameId.replace(/[^a-z0-9]/gi, '').slice(-5).toUpperCase()}`;
}

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const { venues } = useVenues();
  const friends = useFriends();
  const game = useGameStore((state) => state.games.find((item) => item.id === id));
  const joinGame = useGameStore((state) => state.joinGame);
  const reminders = useGameStore((state) => state.reminders);
  const checkedInGameIds = useGameStore((state) => state.checkedInGameIds);
  const splitConfirmedGameIds = useGameStore((state) => state.confirmedSplitGameIds);
  const setReminder = useGameStore((state) => state.setReminder);
  const setCheckIn = useGameStore((state) => state.setCheckIn);
  const toggleCheckIn = useGameStore((state) => state.toggleCheckIn);
  const completeGame = useGameStore((state) => state.completeGame);
  const cancelGame = useGameStore((state) => state.cancelGame);
  const access = useGameAccess(game);
  const attendance = useAttendance(game?.id);
  const backendReminder = useReminder(game?.id);
  const booking = useBooking(game?.id, access.isParticipant);
  const courtSlot = useCourtSlot(game?.id);
  const payments = usePayments(game?.id);
  const playerProfiles = usePlayerProfiles([...(game?.playerIds ?? []), game?.hostId]);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [joinConfirmOpen, setJoinConfirmOpen] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [inviteSheetOpen, setInviteSheetOpen] = useState(false);
  const [attendanceReviewOpen, setAttendanceReviewOpen] = useState(false);
  const [gameAttendanceRows, setGameAttendanceRows] = useState<GameAttendanceRow[]>([]);
  const [pendingMissedPlayerId, setPendingMissedPlayerId] = useState<string | null>(null);
  const [sentInvites, setSentInvites] = useState<SentGameInvite[]>([]);
  const [pendingLifecycleAction, setPendingLifecycleAction] = useState<'complete' | 'cancel' | null>(null);
  const [isLifecycleSaving, setIsLifecycleSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<GameDetailTab>('overview');
  const [manageSheetOpen, setManageSheetOpen] = useState(false);

  useEffect(() => {
    const canLoadInvites = Boolean(game?.id && inviteSheetOpen && access.isBackendGame && (access.role === 'host' || game.hostId === 'me'));
    if (!canLoadInvites || !game?.id) return;

    friends
      .loadSentGameInvites(game.id)
      .then(setSentInvites)
      .catch((error) => showToast(error instanceof Error ? error.message : 'Could not load invites'));
  }, [access.isBackendGame, access.role, game?.hostId, game?.id, inviteSheetOpen, showToast]);

  useEffect(() => {
    const canLoadAttendance = Boolean(game?.id && attendanceReviewOpen && access.isBackendGame && (access.role === 'host' || game.hostId === 'me'));
    if (!canLoadAttendance || !game?.id) return;

    loadBackendGameAttendance(game.id)
      .then(setGameAttendanceRows)
      .catch((error) => showToast(error instanceof Error ? error.message : 'Could not load attendance'));
  }, [access.isBackendGame, access.role, attendanceReviewOpen, game?.hostId, game?.id, showToast]);

  if (!game) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream, padding: spacing.lg }}>
        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22 }}>Game not found</Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: spacing.lg, backgroundColor: colors.ink, borderRadius: 14, paddingHorizontal: spacing.lg, paddingVertical: spacing.md }}>
          <Text style={{ color: colors.white, fontWeight: '900' }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const venue = getVenue(game.venueId, venues);
  const time = splitTime(game.time);
  const cost = getGameCost(game, venues);
  const openSpots = Math.max(game.maxPlayers - game.playerIds.length, 0);
  const isJoined = access.isParticipant;
  const isHost = access.isBackendGame && (access.role === 'host' || game.hostId === 'me');
  const canJoin = !isJoined && openSpots > 0;
  const bookingId = booking.reference ?? getMockBookingId(game.id);
  const bookingDetail = booking.isBackendGame
    ? booking.isLoading
      ? 'Confirming booking'
      : booking.reference
        ? `${booking.reference} / ${courtSlot.courtLabel ?? 'court TBC'}`
        : 'Booking pending'
    : `${bookingId} / ticket pending`;
  const courtSlotDetail = courtSlot.isBackendGame
    ? courtSlot.isLoading
      ? 'Syncing court assignment'
      : courtSlot.courtLabel
        ? `${courtSlot.courtLabel} / reserved court`
        : 'Court slot pending'
    : 'Court assignment pending';
  const host = getDisplayPlayer(game.hostId, playerProfiles.profiles);
  const isReminderSet = backendReminder.isBackendGame ? backendReminder.isEnabled : reminders[game.id] ?? false;
  const reminderDetail = isReminderSet
    ? `Reminder is on ${backendReminder.minutesBefore} minutes before start`
    : backendReminder.isBackendGame
      ? 'Reminder for 45 minutes before start'
      : 'Reminder for 45 minutes before start';
  const isCheckedIn = attendance.isBackendGame ? attendance.isCheckedIn : checkedInGameIds.includes(game.id);
  const checkInDetail = isCheckedIn
    ? 'You are marked as arrived'
    : attendance.isBackendGame
      ? 'Arrival status for match day'
      : 'Arrival status for match day';
  const isSplitConfirmed = access.isBackendGame
    ? access.paymentStatus === 'paid' || payments.latestPayment?.status === 'succeeded'
    : splitConfirmedGameIds[game.id] ?? false;
  const splitToolLabel = isSplitConfirmed ? 'Split confirmed' : payments.isLoading ? 'Syncing split' : 'Open split preview';
  const splitToolDetail = access.isBackendGame
    ? isSplitConfirmed
      ? `${payments.latestPayment?.provider_reference ?? 'Payment'} / paid`
      : `฿${cost.perPlayer} due`
    : isSplitConfirmed
      ? 'Split confirmed'
      : `฿${cost.perPlayer} due`;
  const cancelHostedGame = async () => {
    setIsLifecycleSaving(true);

    try {
      await cancelBackendGame(game.id);
      cancelGame(game.id);
      showToast('Game cancelled');
      router.replace('/');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not cancel game');
    } finally {
      setIsLifecycleSaving(false);
    }
  };
  const confirmCancelHostedGame = () => {
    Alert.alert('Cancel game?', 'This removes the game from the live feed and releases the court slot.', [
      { text: 'Keep game', style: 'cancel' },
      {
        text: 'Cancel game',
        style: 'destructive',
        onPress: () => void cancelHostedGame()
      }
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <Stack.Screen options={{ headerShown: false }} />

      <View style={{ backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.xl, overflow: 'hidden' }}>
        <CourtMark />
        <Pressable onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginBottom: spacing.xl }}>
          <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>Back</Text>
        </Pressable>

        <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'stretch' }}>
          <View
            style={{
              width: 92,
              borderRadius: 16,
              backgroundColor: colors.courtBlueDark,
              borderWidth: 1,
              borderColor: '#164982',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: spacing.md
            }}
          >
            <Text style={{ color: colors.stravaOrange, fontSize: 11, fontWeight: '900', marginBottom: spacing.xs }}>{game.dateLabel}</Text>
            <Text style={{ color: colors.white, fontFamily: 'monospace', fontSize: 42, lineHeight: 41, fontWeight: '900' }}>{time.hour}</Text>
            <Text style={{ color: colors.white, fontFamily: 'monospace', fontSize: 42, lineHeight: 41, fontWeight: '900' }}>{time.minute}</Text>
            <View style={{ height: 4, width: 42, borderRadius: 99, backgroundColor: colors.courtBlue, marginTop: spacing.sm }} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.courtBlueLine, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' }}>{game.durationMins} min / {game.skill}</Text>
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 29, lineHeight: 33, marginTop: spacing.xs }}>{venue?.name}</Text>
            <Text style={{ color: '#aeb9c7', fontWeight: '800', marginTop: spacing.xs }}>{venue?.area} / {openSpots} spot{openSpots === 1 ? '' : 's'} open</Text>
            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <HeroPill label={`฿${cost.perPlayer} pp`} />
              <HeroPill label={`Rating ${game.playerRatingRequired}+`} />
            </View>
          </View>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md, gap: spacing.md }}>
        <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
          <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
          <View style={{ padding: spacing.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.muted, fontWeight: '900', textTransform: 'uppercase', fontSize: 11 }}>Court split</Text>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 31, lineHeight: 35, fontFamily: 'monospace', marginTop: spacing.xs }}>฿{cost.perPlayer}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800' }}>per player</Text>
            </View>
            <View style={{ flex: 1, gap: spacing.sm }}>
              <SplitLine label="Court total" value={`฿${cost.total}`} />
              <SplitLine label="Court" value={courtSlot.courtLabel ?? 'TBC'} />
              <SplitLine label="Players" value={`${game.maxPlayers}`} />
              <SplitLine label="Status" value={isJoined ? 'Joined' : game.status} />
            </View>
          </View>
          </View>
        </View>

        <GameDetailTabs activeTab={activeTab} onChange={setActiveTab} showHost={isHost} />
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: spacing.lg, paddingTop: spacing.md, paddingBottom: 118, gap: spacing.md }} showsVerticalScrollIndicator={false}>
        {activeTab === 'overview' ? (
          <>
            <SectionHeader title="Player signal" action="Rating based" />
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <TrustCard label="Host" value={host?.name ?? 'Host'} detail={host ? `${host.gamesPlayed} games` : 'Verified later'} />
              <TrustCard label="Host rating" value={host?.rating.toFixed(2) ?? '4.50'} detail="Reliability rolls into rating" />
            </View>

            <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, ...shadows.card }}>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Match notes</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>{game.notes}</Text>
            </View>
          </>
        ) : null}

        {activeTab === 'players' ? (
          <>
        <SectionHeader title="Players" action={`${game.playerIds.length}/${game.maxPlayers}`} />
        <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
          <View style={{ height: 5, backgroundColor: colors.stravaOrange }} />
          {Array.from({ length: game.maxPlayers }).map((_, index) => {
            const playerId = game.playerIds[index];
            const player = playerId ? getDisplayPlayer(playerId, playerProfiles.profiles) : null;

            return (
              <View
                key={playerId ?? `open-${index}`}
                style={{
                  padding: spacing.lg,
                  borderBottomWidth: index === game.maxPlayers - 1 ? 0 : 1,
                  borderBottomColor: colors.line,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.md
                }}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    backgroundColor: player ? colors.courtBlue : colors.courtBlueSoft,
                    borderWidth: player ? 0 : 1,
                    borderColor: colors.courtBlueLine,
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {playerId === 'me' ? <AvatarCourtMark size={42} /> : null}
                  <Text style={{ color: player ? colors.white : colors.courtBlue, fontWeight: '900' }}>{player?.initials ?? '+'}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>{player?.name ?? 'Open spot'}</Text>
                  <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 3 }}>
                    {player ? `${player.level} / ${player.rating.toFixed(2)} rating` : 'Waiting for a player'}
                  </Text>
                </View>
                {playerId === game.hostId ? <Badge label="Host" /> : null}
                {player?.hasPlayedWithMe ? <Badge label="Played" muted /> : null}
              </View>
            );
          })}
        </View>
          </>
        ) : null}

        {activeTab === 'tools' ? (
          <>
        {isJoined ? (
          <>
            <SectionHeader title="Game tools" action={bookingId} />
            <View style={{ gap: spacing.sm }}>
              <ToolRow accent={colors.courtBlue} title="Ticket reference" detail={bookingDetail} onPress={() => setTicketOpen(true)} />
              <ToolRow accent="#79a8df" title="Court assignment" detail={courtSlotDetail} onPress={() => setTicketOpen(true)} />
              <ToolRow
                accent={isReminderSet ? colors.courtBlue : colors.stravaOrange}
                title={backendReminder.isLoading ? 'Syncing reminder' : isReminderSet ? 'Reminder set' : 'Add reminder'}
                detail={reminderDetail}
                onPress={async () => {
                  const nextEnabled = !isReminderSet;

                  try {
                    if (backendReminder.isBackendGame) {
                      await backendReminder.setBackendReminder(nextEnabled, 45);
                    } else {
                      setReminder(game.id, nextEnabled);
                    }

                    showToast(nextEnabled ? 'Reminder set' : 'Reminder removed');
                  } catch (error) {
                    showToast(error instanceof Error ? error.message : 'Could not update reminder');
                  }
                }}
              />
              <ToolRow
                accent={colors.courtBlueDark}
                title="Group chat"
                detail="Jump to the match thread"
                onPress={() => router.push(`/chat?gameId=${game.id}`)}
              />
              <ToolRow
                accent={isCheckedIn ? colors.stravaOrange : '#79a8df'}
                title={attendance.isLoading ? 'Syncing check-in' : isCheckedIn ? 'Checked in' : 'Check in'}
                detail={checkInDetail}
                onPress={async () => {
                  const nextCheckedIn = !isCheckedIn;

                  try {
                    if (attendance.isBackendGame) {
                      await attendance.setCheckIn(nextCheckedIn);
                      setCheckIn(game.id, nextCheckedIn);
                    } else {
                      toggleCheckIn(game.id);
                    }

                    showToast(nextCheckedIn ? 'Checked in' : 'Check-in removed');
                  } catch (error) {
                    showToast(error instanceof Error ? error.message : 'Could not update check-in');
                  }
                }}
              />
            </View>

            <Link href={`/game/${game.id}/pay`} asChild>
              <Pressable style={{ backgroundColor: isSplitConfirmed ? colors.courtBlue : colors.ink, borderRadius: 16, padding: spacing.lg, alignItems: 'center', marginTop: spacing.sm }}>
                <Text style={{ color: colors.white, fontWeight: '900', fontSize: 15 }}>{splitToolLabel}</Text>
                <Text style={{ color: '#d9e6f5', fontWeight: '800', fontSize: 12, marginTop: 4 }}>{splitToolDetail}</Text>
              </Pressable>
            </Link>

          </>
        ) : (
          <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, ...shadows.card }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Join to unlock tools</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>Chat, check-in, reminders and payment tools appear after you join this game.</Text>
          </View>
        )}
          </>
        ) : null}

        {activeTab === 'host' && isHost ? (
          <>
            <SectionHeader title="Host" action="Host only" />
            <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, gap: spacing.sm, ...shadows.card }}>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17 }}>Manage this game</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19 }}>Invite friends, review attendance, complete the match or cancel only when needed.</Text>
              <Pressable
                onPress={() => setManageSheetOpen(true)}
                style={({ pressed }) => ({
                  marginTop: spacing.sm,
                  borderRadius: 16,
                  backgroundColor: colors.ink,
                  padding: spacing.lg,
                  alignItems: 'center',
                  opacity: pressed ? 0.78 : 1
                })}
              >
                <Text style={{ color: colors.white, fontWeight: '900', fontSize: 14 }}>Manage game</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: spacing.lg,
          paddingBottom: 28,
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.line
        }}
      >
        <Pressable
          onPress={() => {
            if (isJoined) {
              showToast('You are already in this game');
              return;
            }
            if (!canJoin) {
              showToast('This game is full');
              return;
            }
            setJoinConfirmOpen(true);
          }}
          style={({ pressed }) => ({
            height: 54,
            borderRadius: 15,
            backgroundColor: isJoined ? colors.ink : colors.courtBlue,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.82 : 1
          })}
        >
          <Text style={{ color: colors.white, fontWeight: '900', fontSize: 16 }}>{isJoined ? 'Joined' : `Join game / ฿${cost.perPlayer}`}</Text>
        </Pressable>
      </View>

      {ticketOpen ? (
        <TicketSheet
          bookingId={bookingId}
          courtLabel={courtSlot.courtLabel}
          game={game}
          onClose={() => setTicketOpen(false)}
          onCopy={() => showToast('Booking reference copied')}
        />
      ) : null}

      {joinConfirmOpen ? (
        <JoinConfirmSheet
          costPerPlayer={cost.perPlayer}
          game={game}
          isJoining={isJoining}
          onCancel={() => setJoinConfirmOpen(false)}
          onConfirm={async () => {
            if (!canJoin) {
              showToast('This game is full');
              return;
            }

            if (!user) {
              showToast('Log in before joining');
              return;
            }

            setIsJoining(true);
            try {
              if (access.isBackendGame) {
                await joinBackendGame(game.id);
                await access.refreshAccess();
              }

              joinGame(game.id);
              setJoinConfirmOpen(false);
              showToast('Game joined');
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not join game');
            } finally {
              setIsJoining(false);
            }
          }}
        />
      ) : null}

      {pendingLifecycleAction ? (
        <LifecycleConfirmSheet
          action={pendingLifecycleAction}
          game={game}
          isSaving={isLifecycleSaving}
          onCancel={() => setPendingLifecycleAction(null)}
          onConfirm={async () => {
            setIsLifecycleSaving(true);

            try {
              if (pendingLifecycleAction === 'complete') {
                await completeBackendGame(game.id);
                completeGame(game.id);
                setPendingLifecycleAction(null);
                showToast('Game completed');
                router.replace('/profile');
              } else {
                await cancelBackendGame(game.id);
                cancelGame(game.id);
                setPendingLifecycleAction(null);
                showToast('Game cancelled');
                router.replace('/');
              }
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not update game');
            } finally {
              setIsLifecycleSaving(false);
            }
          }}
        />
      ) : null}

      {manageSheetOpen ? (
        <ManageGameSheet
          isSaving={isLifecycleSaving}
          onCancelGame={() => {
            setManageSheetOpen(false);
            confirmCancelHostedGame();
          }}
          onClose={() => setManageSheetOpen(false)}
          onCompleteGame={() => {
            setManageSheetOpen(false);
            setPendingLifecycleAction('complete');
          }}
          onInviteFriends={() => {
            setManageSheetOpen(false);
            setInviteSheetOpen(true);
          }}
          onReviewAttendance={() => {
            setManageSheetOpen(false);
            setAttendanceReviewOpen(true);
          }}
        />
      ) : null}

      {inviteSheetOpen ? (
        <HostInviteSheet
          friends={friends.acceptedFriends}
          game={game}
          isLoading={friends.isLoading}
          onClose={() => setInviteSheetOpen(false)}
          onInvite={async (friend) => {
            try {
              await friends.sendGameInvite(game.id, friend.backendId);
              setSentInvites(await friends.loadSentGameInvites(game.id));
              showToast(`Game invite sent to ${friend.name}`);
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not send invite');
            }
          }}
          sentInvites={sentInvites}
        />
      ) : null}

      {attendanceReviewOpen ? (
        <AttendanceReviewSheet
          attendanceRows={gameAttendanceRows}
          game={game}
          onClose={() => setAttendanceReviewOpen(false)}
          onMarkMissed={setPendingMissedPlayerId}
          profiles={playerProfiles.profiles}
        />
      ) : null}

      {pendingMissedPlayerId ? (
        <MissedAttendanceConfirmSheet
          game={game}
          onCancel={() => setPendingMissedPlayerId(null)}
          onConfirm={async () => {
            try {
              await recordBackendMissedAttendance(game.id, pendingMissedPlayerId);
              setGameAttendanceRows(await loadBackendGameAttendance(game.id));
              setPendingMissedPlayerId(null);
              showToast('Attendance updated');
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not update attendance');
            }
          }}
          playerId={pendingMissedPlayerId}
          profiles={playerProfiles.profiles}
        />
      ) : null}
    </View>
  );
}

function HeroPill({ label }: { label: string }) {
  return (
    <View style={{ borderRadius: radius.pill, backgroundColor: '#0b1118', borderWidth: 1, borderColor: '#1d3148', paddingHorizontal: spacing.sm, paddingVertical: 7 }}>
      <Text style={{ color: colors.white, fontSize: 12, fontWeight: '900' }}>{label}</Text>
    </View>
  );
}

function SplitLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm }}>
      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12 }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>{value}</Text>
    </View>
  );
}

function GameDetailTabs({ activeTab, onChange, showHost }: { activeTab: GameDetailTab; onChange: (tab: GameDetailTab) => void; showHost: boolean }) {
  const tabs: Array<{ id: GameDetailTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'players', label: 'Players' },
    { id: 'tools', label: 'Tools' },
    ...(showHost ? [{ id: 'host' as const, label: 'Host' }] : [])
  ];

  return (
    <View style={{ backgroundColor: colors.white, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, padding: 4, flexDirection: 'row' }}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id;

        return (
          <Pressable
            key={tab.id}
            onPress={() => onChange(tab.id)}
            style={({ pressed }) => ({
              flex: 1,
              borderRadius: radius.pill,
              backgroundColor: active ? colors.courtBlue : colors.white,
              paddingVertical: 10,
              alignItems: 'center',
              opacity: pressed ? 0.78 : 1
            })}
          >
            <Text style={{ color: active ? colors.white : colors.ink, fontWeight: '900', fontSize: 12 }}>{tab.label}</Text>
          </Pressable>
        );
      })}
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

function Badge({ label, muted }: { label: string; muted?: boolean }) {
  return (
    <View style={{ borderRadius: radius.pill, backgroundColor: muted ? colors.courtBlueSoft : colors.ink, paddingHorizontal: spacing.sm, paddingVertical: 6 }}>
      <Text style={{ color: muted ? colors.courtBlueDark : colors.white, fontWeight: '900', fontSize: 10 }}>{label}</Text>
    </View>
  );
}

function AvatarCourtMark({ size }: { size: number }) {
  return (
    <>
      <View pointerEvents="none" style={{ position: 'absolute', left: Math.round(size * 0.22), right: Math.round(size * 0.22), top: size / 2, height: 1, backgroundColor: 'rgba(255,255,255,0.38)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: Math.round(size * 0.22), bottom: Math.round(size * 0.22), left: size / 2, width: 1, backgroundColor: 'rgba(255,255,255,0.28)' }} />
    </>
  );
}

function TrustCard({ detail, label, value }: { detail: string; label: string; value: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, ...shadows.card }}>
      <Text style={{ color: colors.muted, fontWeight: '900', textTransform: 'uppercase', fontSize: 10 }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 20, lineHeight: 24, marginTop: spacing.sm }}>{value}</Text>
      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, marginTop: 3 }}>{detail}</Text>
    </View>
  );
}

function ToolRow({ accent, detail, onPress, title }: { accent: string; detail: string; onPress: () => Promise<void> | void; title: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: colors.line,
        overflow: 'hidden',
        opacity: pressed ? 0.78 : 1
      })}
    >
      <View style={{ height: 4, backgroundColor: accent }} />
      <View style={{ padding: spacing.lg }}>
        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>{title}</Text>
        <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>{detail}</Text>
      </View>
    </Pressable>
  );
}

function ManageGameSheet({
  isSaving,
  onCancelGame,
  onClose,
  onCompleteGame,
  onInviteFriends,
  onReviewAttendance
}: {
  isSaving: boolean;
  onCancelGame: () => void;
  onClose: () => void;
  onCompleteGame: () => void;
  onInviteFriends: () => void;
  onReviewAttendance: () => void;
}) {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.56)', justifyContent: 'flex-end' }}>
      <Pressable onPress={onClose} style={{ flex: 1 }} />
      <View style={{ backgroundColor: colors.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, paddingBottom: 34, gap: spacing.sm, ...shadows.premium }}>
        <View style={{ alignSelf: 'center', width: 42, height: 4, borderRadius: 99, backgroundColor: colors.line, marginBottom: spacing.sm }} />
        <View style={{ marginBottom: spacing.sm }}>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22, lineHeight: 26 }}>Manage game</Text>
          <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>Host-only actions for this match.</Text>
        </View>

        <ManageActionButton label="Invite friends" onPress={onInviteFriends} />
        <ManageActionButton label="Review attendance" onPress={onReviewAttendance} />
        <ManageActionButton label="Complete game" onPress={onCompleteGame} tone="primary" />
        <ManageActionButton disabled={isSaving} label={isSaving ? 'Cancelling...' : 'Cancel game'} onPress={onCancelGame} tone="danger" />

        <Pressable
          onPress={onClose}
          style={({ pressed }) => ({
            height: 50,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: colors.white,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: spacing.sm,
            opacity: pressed ? 0.78 : 1
          })}
        >
          <Text style={{ color: colors.ink, fontWeight: '900' }}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

function ManageActionButton({
  disabled,
  label,
  onPress,
  tone = 'default'
}: {
  disabled?: boolean;
  label: string;
  onPress: () => void;
  tone?: 'default' | 'primary' | 'danger';
}) {
  const backgroundColor = tone === 'primary' ? colors.courtBlue : tone === 'danger' ? colors.warning : colors.ink;

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 52,
        borderRadius: 16,
        backgroundColor,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed || disabled ? 0.72 : 1
      })}
    >
      <Text style={{ color: colors.white, fontWeight: '900', fontSize: 14 }}>{label}</Text>
    </Pressable>
  );
}

function JoinConfirmSheet({
  costPerPlayer,
  game,
  isJoining,
  onCancel,
  onConfirm
}: {
  costPerPlayer: number;
  game: GameType;
  isJoining: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}) {
  const venue = getVenue(game.venueId);
  const openSpots = Math.max(game.maxPlayers - game.playerIds.length, 0);

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Join game summary</Text>
            <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{venue?.name}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / {game.durationMins} min</Text>
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md, gap: spacing.sm }}>
            <SummaryLine label="Skill" value={game.skill} />
            <SummaryLine label="Open spots" value={`${openSpots}`} />
            <SummaryLine label="Players after join" value={`${game.playerIds.length + 1}/${game.maxPlayers}`} />
            <SummaryLine label="Your split" value={`฿${costPerPlayer}`} />
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onCancel} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Cancel</Text>
            </Pressable>
            <Pressable disabled={isJoining} onPress={() => void onConfirm()} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.courtBlue, opacity: pressed || isJoining ? 0.72 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>{isJoining ? 'Joining...' : 'Join and pay'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function LifecycleConfirmSheet({
  action,
  game,
  isSaving,
  onCancel,
  onConfirm
}: {
  action: 'complete' | 'cancel';
  game: GameType;
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
}) {
  const venue = getVenue(game.venueId);
  const isComplete = action === 'complete';

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: isComplete ? colors.courtBlue : colors.stravaOrange }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>{isComplete ? 'Complete game' : 'Cancel game'}</Text>
            <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{venue?.name}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / {game.playerIds.length}/{game.maxPlayers} players</Text>
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>{isComplete ? 'Move to Game history' : 'Cancel reserved slot'}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
              {isComplete ? 'Players can save scores and rate opposition after this.' : 'The game leaves the live feed, the court slot is released, and paid players are marked for refund.'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onCancel} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Back</Text>
            </Pressable>
            <Pressable disabled={isSaving} onPress={() => void onConfirm()} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: isComplete ? colors.courtBlue : colors.stravaOrange, opacity: pressed || isSaving ? 0.72 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>{isSaving ? 'Saving...' : isComplete ? 'Complete' : 'Cancel game'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function HostInviteSheet({
  friends,
  game,
  isLoading,
  onClose,
  onInvite,
  sentInvites
}: {
  friends: FriendPlayer[];
  game: GameType;
  isLoading: boolean;
  onClose: () => void;
  onInvite: (friend: FriendPlayer) => Promise<void> | void;
  sentInvites: SentGameInvite[];
}) {
  const venue = getVenue(game.venueId);
  const inviteableFriends = friends.filter((friend) => !game.playerIds.includes(friend.backendId));

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Invite friends</Text>
            <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{venue?.name ?? 'Hosted game'}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / {game.playerIds.length}/{game.maxPlayers} players</Text>
          </View>

          {inviteableFriends.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {inviteableFriends.map((friend) => {
                const invite = sentInvites.find((item) => item.invitee_id === friend.backendId);
                const isPending = invite?.status === 'pending';
                const isAccepted = invite?.status === 'accepted';
                const label = isAccepted ? 'Joined' : isPending ? 'Sent' : 'Invite';
                const disabled = isPending || isAccepted;

                return (
                  <View key={friend.backendId} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 16, backgroundColor: colors.courtBlueSoft, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
                    <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.courtBlue, alignItems: 'center', justifyContent: 'center' }}>
                      <Text style={{ color: colors.white, fontWeight: '900' }}>{friend.initials}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 15 }}>{friend.name}</Text>
                      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, marginTop: 3 }}>{friend.level} / Rating {friend.rating.toFixed(2)}</Text>
                    </View>
                    <Pressable
                      disabled={disabled}
                      onPress={() => void onInvite(friend)}
                      style={({ pressed }) => ({
                        borderRadius: radius.pill,
                        backgroundColor: disabled ? '#7f8da3' : colors.courtBlue,
                        paddingHorizontal: spacing.md,
                        paddingVertical: 10,
                        opacity: pressed ? 0.78 : 1
                      })}
                    >
                      <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>{label}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>{isLoading ? 'Loading friends' : friends.length ? 'All friends are already in' : 'No accepted friends yet'}</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
                {friends.length ? 'This game has no remaining accepted friends to invite.' : 'Add players from the Played with pool in You before inviting them to games.'}
              </Text>
            </View>
          )}

          <Pressable onPress={onClose} style={({ pressed }) => ({ height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
            <Text style={{ color: colors.ink, fontWeight: '900' }}>Close</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function AttendanceReviewSheet({
  attendanceRows,
  game,
  onClose,
  onMarkMissed,
  profiles
}: {
  attendanceRows: GameAttendanceRow[];
  game: GameType;
  onClose: () => void;
  onMarkMissed: (playerId: string) => Promise<void> | void;
  profiles: Record<string, DisplayPlayer>;
}) {
  const venue = getVenue(game.venueId);
  const backendPlayers = game.playerIds.filter((playerId) => playerId !== 'me');

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.stravaOrange }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Attendance review</Text>
            <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{venue?.name ?? 'Hosted game'}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.dateLabel} / {game.time} / host only</Text>
          </View>

          {backendPlayers.length > 0 ? (
            <View style={{ gap: spacing.sm }}>
              {backendPlayers.map((playerId) => {
                const player = getDisplayPlayer(playerId, profiles);
                const attendanceRow = attendanceRows.find((row) => row.user_id === playerId);
                const isCheckedIn = Boolean(attendanceRow?.checked_in_at) || attendanceRow?.attendance_status === 'checked_in';
                const isMissed = attendanceRow?.attendance_status === 'missed';
                const statusLabel = isMissed ? 'Missed' : isCheckedIn ? 'Checked in' : 'Pending arrival';
                const canMarkMissed = Boolean(attendanceRow) && !isCheckedIn && !isMissed;

                return (
                  <View key={playerId} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: 16, backgroundColor: colors.courtBlueSoft, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
                    <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: colors.courtBlue, alignItems: 'center', justifyContent: 'center' }}>
                      {playerId === 'me' ? <AvatarCourtMark size={42} /> : null}
                      <Text style={{ color: colors.white, fontWeight: '900' }}>{player?.initials ?? playerId.slice(0, 2).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 15 }}>{player?.name ?? 'Player'}</Text>
                      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, marginTop: 3 }}>{statusLabel}</Text>
                    </View>
                    <Pressable
                      disabled={!canMarkMissed}
                      onPress={() => void onMarkMissed(playerId)}
                      style={({ pressed }) => ({
                        borderRadius: radius.pill,
                        backgroundColor: canMarkMissed ? colors.stravaOrange : '#7f8da3',
                        paddingHorizontal: spacing.md,
                        paddingVertical: 10,
                        opacity: pressed ? 0.78 : 1
                      })}
                    >
                      <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>{isMissed ? 'Recorded' : isCheckedIn ? 'Arrived' : 'Missed'}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>No players to review</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
                Attendance review appears for players who joined your hosted game.
              </Text>
            </View>
          )}

          <Pressable onPress={onClose} style={({ pressed }) => ({ height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
            <Text style={{ color: colors.ink, fontWeight: '900' }}>Close</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

function MissedAttendanceConfirmSheet({
  game,
  onCancel,
  onConfirm,
  playerId,
  profiles
}: {
  game: GameType;
  onCancel: () => void;
  onConfirm: () => Promise<void> | void;
  playerId: string;
  profiles: Record<string, DisplayPlayer>;
}) {
  const venue = getVenue(game.venueId);
  const player = getDisplayPlayer(playerId, profiles);

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.stravaOrange }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Confirm attendance</Text>
            <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{player?.name ?? 'Player'}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{venue?.name ?? 'Hosted game'} / {game.dateLabel} / {game.time}</Text>
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Mark as missed?</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
              This records missed attendance and applies the reliability rating adjustment for this player.
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onCancel} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Back</Text>
            </Pressable>
            <Pressable onPress={() => void onConfirm()} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.stravaOrange, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>Confirm</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}


function SummaryLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
      <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 12 }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>{value}</Text>
    </View>
  );
}

function TicketSheet({
  bookingId,
  courtLabel,
  game,
  onClose,
  onCopy
}: {
  bookingId: string;
  courtLabel: string | null;
  game: GameType;
  onClose: () => void;
  onCopy: () => void;
}) {
  const venue = getVenue(game.venueId);

  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(5, 7, 10, 0.72)', padding: spacing.lg, justifyContent: 'center' }}>
      <View style={{ backgroundColor: colors.card, borderRadius: 22, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
        <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <View>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>Ticket reference</Text>
            <Text style={{ color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', marginTop: 3 }}>{bookingId}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{venue?.name} / {game.dateLabel} / {game.time}</Text>
          </View>

          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>{courtLabel ?? 'Court TBC'}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>
              {courtLabel ? 'Reserved for this match.' : 'Court assignment appears here once the venue confirms it.'}
            </Text>
          </View>

          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Pressable onPress={onClose} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, opacity: pressed ? 0.78 : 1 })}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>Close</Text>
            </Pressable>
            <Pressable onPress={onCopy} style={({ pressed }) => ({ flex: 1, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.courtBlue, opacity: pressed ? 0.82 : 1 })}>
              <Text style={{ color: colors.white, fontWeight: '900' }}>Copy ref</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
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
