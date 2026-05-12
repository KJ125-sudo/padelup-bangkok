import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Game } from '@/src/data/games';
import { players } from '@/src/data/players';
import { Venue } from '@/src/data/venues';
import { setBackendCheckIn } from '@/src/hooks/useAttendance';
import { useToast } from '@/src/hooks/useToast';
import { useVenues } from '@/src/hooks/useVenues';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getGameCost, getVenue, splitTime } from '@/src/utils/game';
import { isUuid } from '@/src/utils/id';

const filters = ['All', 'Today', 'Near me', 'Open'] as const;
const viewModes = ['list', 'map'] as const;
const pinPositions: Record<string, { left: `${number}%`; top: `${number}%` }> = {
  vava: { left: '62%', top: '56%' },
  tpcb: { left: '38%', top: '58%' },
  republic: { left: '66%', top: '48%' },
  house: { left: '63%', top: '42%' },
  asoke: { left: '53%', top: '38%' },
  arena: { left: '60%', top: '27%' },
  river: { left: '30%', top: '66%' },
  ari: { left: '42%', top: '18%' }
};

type FeedFilter = (typeof filters)[number];
type ViewMode = (typeof viewModes)[number];
type VenueSummary = {
  venue: Venue;
  games: Game[];
  openSpots: number;
  nextGame?: Game;
  lowestPrice: number;
};

function getPlayerInitials(playerId: string) {
  return players.find((player) => player.id === playerId)?.initials ?? playerId.slice(0, 2).toUpperCase();
}

function isUserGame(game: Game, joinedGameIds: string[]) {
  return game.hostId === 'me' || game.playerIds.includes('me') || joinedGameIds.includes(game.id);
}

export default function GamesScreen() {
  const { showToast } = useToast();
  const { errorMessage: venuesError, isLoading: venuesLoading, venues } = useVenues();
  const games = useGameStore((state) => state.games);
  const checkedInGameIds = useGameStore((state) => state.checkedInGameIds);
  const joinedGameIds = useGameStore((state) => state.joinedGameIds);
  const setCheckIn = useGameStore((state) => state.setCheckIn);
  const toggleCheckIn = useGameStore((state) => state.toggleCheckIn);
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('All');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedVenueId, setSelectedVenueId] = useState('vava');

  const openSlots = games.reduce((total, game) => total + Math.max(game.maxPlayers - game.playerIds.length, 0), 0);
  const lowestPrice = Math.min(...games.map((game) => getGameCost(game, venues).perPlayer));

  const filteredGames = useMemo(() => {
    if (activeFilter === 'Today') {
      return games.filter((game) => game.dateLabel === 'Today');
    }

    if (activeFilter === 'Open') {
      return games.filter((game) => game.maxPlayers > game.playerIds.length);
    }

    if (activeFilter === 'Near me') {
      return games.filter((game) => {
        const venue = getVenue(game.venueId, venues);
        return venue?.preferred || venue?.area === 'Phra Khanong' || venue?.area === 'Ekkamai';
      });
    }

    return games;
  }, [activeFilter, games, venues]);
  const yourGames = useMemo(
    () => games.filter((game) => isUserGame(game, joinedGameIds)),
    [games, joinedGameIds]
  );
  const openGames = useMemo(
    () => filteredGames.filter((game) => !isUserGame(game, joinedGameIds) && game.maxPlayers > game.playerIds.length),
    [filteredGames, joinedGameIds]
  );

  const venueSummaries = useMemo(
    () =>
      venues.map((venue) => {
        const venueGames = filteredGames.filter((game) => game.venueId === venue.id);
        const openSpots = venueGames.reduce((total, game) => total + Math.max(game.maxPlayers - game.playerIds.length, 0), 0);
        const nextGame = venueGames[0];
        const lowestPrice = venueGames.length ? Math.min(...venueGames.map((game) => getGameCost(game, venues).perPlayer)) : Math.round(venue.pricePerHour / 4);

        return { venue, games: venueGames, openSpots, nextGame, lowestPrice };
      }),
    [filteredGames, venues]
  );
  const selectedSummary = venueSummaries.find((summary) => summary.venue.id === selectedVenueId) ?? venueSummaries.find((summary) => summary.games.length > 0) ?? venueSummaries[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.cream }}
      contentContainerStyle={{ paddingBottom: 120 }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          backgroundColor: colors.ink,
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.xxl,
          paddingBottom: spacing.xl,
          overflow: 'hidden'
        }}
      >
        <CourtLines />

        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.lg }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 12, color: colors.courtBlueLine, fontWeight: '900', textTransform: 'uppercase' }}>Bangkok padel</Text>
            <Text style={{ fontSize: 37, lineHeight: 39, fontWeight: '900', color: colors.white, marginTop: spacing.xs }}>Find your 4th</Text>
            <Text style={{ fontSize: 14, lineHeight: 20, color: '#aeb9c7', marginTop: spacing.sm }}>
              Fast, social games with court-blue energy and zero booking-form drag.
            </Text>
          </View>

          <View style={{ width: 92, height: 102, borderRadius: 18, backgroundColor: '#0f1c2d', borderWidth: 1, borderColor: '#173c68', overflow: 'hidden' }}>
            <View style={{ position: 'absolute', left: 12, right: 12, top: 12, bottom: 12, borderRadius: 14, borderWidth: 1, borderColor: '#214f86' }} />
            <View style={{ position: 'absolute', left: 45, top: 12, bottom: 12, width: 1, backgroundColor: '#1f66b8' }} />
            <View style={{ position: 'absolute', left: 12, right: 12, top: 47, height: 1, backgroundColor: '#1f66b8' }} />
            <View style={{ position: 'absolute', left: 18, top: 18, width: 18, height: 18, borderRadius: 99, backgroundColor: colors.stravaOrange, opacity: 0.95 }} />
            <View style={{ position: 'absolute', right: 18, bottom: 18, width: 24, height: 24, borderRadius: 99, borderWidth: 2, borderColor: '#79a8df' }} />
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 40, backgroundColor: 'rgba(8, 15, 24, 0.88)', borderTopWidth: 1, borderTopColor: '#173c68', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 24, lineHeight: 24, fontWeight: '900', color: colors.white, fontFamily: 'monospace' }}>{games.length}</Text>
              <Text style={{ color: colors.courtBlueLine, fontSize: 8, lineHeight: 8, fontWeight: '900', textTransform: 'uppercase', marginTop: 2 }}>live</Text>
            </View>
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginTop: spacing.xl, gap: spacing.sm }}>
          <StatPill label="Open slots" value={openSlots} />
          <StatPill label="From" value={`฿${lowestPrice}`} />
          <StatPill label="Avg level" value="4.1" />
        </View>
        <Text style={{ color: venuesError ? colors.warning : '#7f93ad', fontSize: 11, fontWeight: '800', marginTop: spacing.sm }}>
          {venuesLoading ? 'Loading courts...' : venuesError ? 'Showing saved court list' : `${venues.length} venues across Bangkok`}
        </Text>
      </View>

      <View style={{ paddingTop: spacing.lg }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg, paddingRight: spacing.xl }}
        >
          {filters.map((chip) => {
            const isActive = activeFilter === chip;

            return (
              <Pressable
                key={chip}
                onPress={() => setActiveFilter(chip)}
                style={({ pressed }) => ({
                  paddingHorizontal: spacing.md,
                  paddingVertical: 10,
                  borderRadius: radius.pill,
                  backgroundColor: isActive ? colors.courtBlue : colors.card,
                  borderWidth: 1,
                  borderColor: isActive ? colors.courtBlue : colors.line,
                  opacity: pressed ? 0.76 : 1,
                  shadowColor: isActive ? colors.courtBlue : colors.ink,
                  shadowOpacity: isActive ? 0.16 : 0.04,
                  shadowRadius: isActive ? 10 : 6,
                  shadowOffset: { width: 0, height: 4 },
                  elevation: isActive ? 3 : 1
                })}
              >
                <Text style={{ color: isActive ? colors.white : colors.ink, fontWeight: '900', fontSize: 13 }}>{chip}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View
          style={{
            marginHorizontal: spacing.lg,
            marginTop: spacing.md,
            backgroundColor: colors.white,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: colors.line,
            padding: 4,
            flexDirection: 'row'
          }}
        >
          {viewModes.map((mode) => {
            const isActive = viewMode === mode;

            return (
              <Pressable
                key={mode}
                onPress={() => setViewMode(mode)}
                style={{
                  flex: 1,
                  borderRadius: radius.pill,
                  backgroundColor: isActive ? colors.courtBlue : colors.white,
                  paddingVertical: 10,
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: isActive ? colors.white : colors.ink, fontWeight: '900', textTransform: 'capitalize' }}>{mode}</Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={{
            marginTop: spacing.xl,
            marginBottom: spacing.md,
            paddingHorizontal: spacing.lg,
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between'
          }}
        >
          <View>
            <Text style={{ color: colors.ink, fontSize: 23, lineHeight: 27, fontWeight: '900' }}>{viewMode === 'list' ? 'Your games' : 'All open games'}</Text>
            <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '800', marginTop: 2 }}>
              {viewMode === 'list' ? `${yourGames.length} created or joined / ${openGames.length} open` : `${filteredGames.length} matches on the map`}
            </Text>
          </View>
          <View
            style={{
              paddingHorizontal: spacing.sm,
              paddingVertical: 6,
              borderRadius: radius.pill,
              backgroundColor: colors.courtBlueSoft,
              borderWidth: 1,
              borderColor: colors.courtBlueLine
            }}
          >
            <Text style={{ color: colors.courtBlueDark, fontSize: 11, fontWeight: '900', fontFamily: 'monospace' }}>BKK</Text>
          </View>
        </View>
      </View>

      {viewMode === 'map' ? (
        <View style={{ paddingHorizontal: spacing.lg }}>
          <MockMap summaries={venueSummaries} selectedVenueId={selectedSummary.venue.id} onSelect={setSelectedVenueId} />
          <VenueOverlay summary={selectedSummary} />
        </View>
      ) : (
        <View style={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
          {yourGames.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: 16,
                padding: spacing.xl,
                borderWidth: 1,
                borderColor: colors.line,
                alignItems: 'center',
                ...shadows.card
              }}
            >
              <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900' }}>No games joined yet</Text>
              <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: spacing.xs }}>
                Join an open game or create one from the Create tab.
              </Text>
            </View>
          ) : null}

        {yourGames.map((game, index) => {
          const venue = getVenue(game.venueId, venues);
          const time = splitTime(game.time);
          const cost = getGameCost(game, venues);
          const openSpots = game.maxPlayers - game.playerIds.length;
          const date = new Date(`${game.isoDate}T${game.time}:00`);
          const dayName = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
          const isJoined = isUserGame(game, joinedGameIds);
          const isCheckedIn = checkedInGameIds.includes(game.id);

          return (
            <GameCard
              key={game.id}
              costPerPlayer={cost.perPlayer}
              dayName={dayName}
              durationMins={game.durationMins}
              hour={time.hour}
              index={index}
              isCheckedIn={isCheckedIn}
              isJoined={isJoined}
              maxPlayers={game.maxPlayers}
              minute={time.minute}
              notes={game.notes}
              onCheckIn={async () => {
                const nextCheckedIn = !isCheckedIn;

                try {
                  if (isUuid(game.id)) {
                    await setBackendCheckIn(game.id, nextCheckedIn);
                    setCheckIn(game.id, nextCheckedIn);
                  } else {
                    toggleCheckIn(game.id);
                  }

                  showToast(nextCheckedIn ? 'Checked in' : 'Check-in removed');
                } catch (error) {
                  showToast(error instanceof Error ? error.message : 'Could not update check-in');
                }
              }}
              onOpenChat={() => router.push(`/chat?gameId=${game.id}`)}
              onOpenGame={() => router.push(`/game/${game.id}`)}
              openSpots={openSpots}
              playerIds={game.playerIds}
              skill={game.skill}
              startLabel={getCountdownLabel(game.isoDate, game.time)}
              venueArea={venue?.area ?? 'Bangkok'}
              venueName={venue?.name ?? 'Padel court'}
            />
          );
        })}

          <ListSectionHeader title="All open games" action={`${openGames.length} open`} />

          {openGames.length === 0 ? (
            <View
              style={{
                backgroundColor: colors.card,
                borderRadius: 16,
                padding: spacing.xl,
                borderWidth: 1,
                borderColor: colors.line,
                alignItems: 'center',
                ...shadows.card
              }}
            >
              <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900' }}>No open games in this view</Text>
              <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: spacing.xs }}>
                Try another filter or host the next court.
              </Text>
            </View>
          ) : null}

        {openGames.map((game, index) => {
          const venue = getVenue(game.venueId, venues);
          const time = splitTime(game.time);
          const cost = getGameCost(game, venues);
          const openSpots = game.maxPlayers - game.playerIds.length;
          const date = new Date(`${game.isoDate}T${game.time}:00`);
          const dayName = date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
          const isCheckedIn = checkedInGameIds.includes(game.id);

          return (
            <GameCard
              key={game.id}
              costPerPlayer={cost.perPlayer}
              dayName={dayName}
              durationMins={game.durationMins}
              hour={time.hour}
              index={index + yourGames.length}
              isCheckedIn={isCheckedIn}
              isJoined={false}
              maxPlayers={game.maxPlayers}
              minute={time.minute}
              notes={game.notes}
              onCheckIn={async () => {
                const nextCheckedIn = !isCheckedIn;

                try {
                  if (isUuid(game.id)) {
                    await setBackendCheckIn(game.id, nextCheckedIn);
                    setCheckIn(game.id, nextCheckedIn);
                  } else {
                    toggleCheckIn(game.id);
                  }

                  showToast(nextCheckedIn ? 'Checked in' : 'Check-in removed');
                } catch (error) {
                  showToast(error instanceof Error ? error.message : 'Could not update check-in');
                }
              }}
              onOpenChat={() => router.push(`/chat?gameId=${game.id}`)}
              onOpenGame={() => router.push(`/game/${game.id}`)}
              openSpots={openSpots}
              playerIds={game.playerIds}
              skill={game.skill}
              startLabel={getCountdownLabel(game.isoDate, game.time)}
              venueArea={venue?.area ?? 'Bangkok'}
              venueName={venue?.name ?? 'Padel court'}
            />
          );
        })}
        </View>
      )}
    </ScrollView>
  );
}

function CourtLines() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: -26,
        top: 22,
        width: 150,
        height: 116,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: '#123b6e',
        opacity: 0.72,
        transform: [{ rotate: '-8deg' }]
      }}
    >
      <View style={{ position: 'absolute', left: 74, top: 0, bottom: 0, width: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 57, height: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 37, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', right: 37, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
    </View>
  );
}

function StatPill({ label, value }: { label: string; value: number | string }) {
  return (
    <View
      style={{
        flex: 1,
        borderRadius: 14,
        backgroundColor: '#0b1118',
        borderWidth: 1,
        borderColor: '#1d3148',
        padding: spacing.md
      }}
    >
      <Text style={{ color: colors.white, fontFamily: 'monospace', fontSize: 18, lineHeight: 20, fontWeight: '900' }}>{value}</Text>
      <Text style={{ color: '#9eacba', fontSize: 10, fontWeight: '900', marginTop: 3, textTransform: 'uppercase' }}>{label}</Text>
    </View>
  );
}

function ListSectionHeader({ action, title }: { action: string; title: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: spacing.sm }}>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 21 }}>{title}</Text>
      <Text style={{ color: colors.courtBlue, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>{action}</Text>
    </View>
  );
}

function MockMap({ onSelect, selectedVenueId, summaries }: { onSelect: (venueId: string) => void; selectedVenueId: string; summaries: VenueSummary[] }) {
  return (
    <View
      style={{
        height: 430,
        borderRadius: 22,
        backgroundColor: colors.courtBlueDark,
        borderWidth: 1,
        borderColor: '#17477d',
        overflow: 'hidden',
        ...shadows.premium
      }}
    >
      <View style={{ position: 'absolute', left: 0, right: 0, top: 78, height: 1, backgroundColor: '#1e4f88' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 178, height: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 278, height: 1, backgroundColor: '#1e4f88' }} />
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: '33%', width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', top: 0, bottom: 0, left: '66%', width: 1, backgroundColor: '#1e4f88' }} />
      <View style={{ position: 'absolute', left: -18, top: 238, width: 330, height: 54, borderRadius: 99, backgroundColor: '#102946', transform: [{ rotate: '-18deg' }] }} />
      <View style={{ position: 'absolute', right: -30, top: 110, width: 260, height: 46, borderRadius: 99, backgroundColor: '#0c223b', transform: [{ rotate: '24deg' }] }} />

      <View
        style={{
          position: 'absolute',
          left: '50%',
          top: '52%',
          width: 18,
          height: 18,
          marginLeft: -9,
          marginTop: -9,
          borderRadius: 99,
          backgroundColor: colors.stravaOrange,
          borderWidth: 3,
          borderColor: colors.white
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: '50%',
          top: '52%',
          width: 82,
          height: 82,
          marginLeft: -41,
          marginTop: -41,
          borderRadius: 99,
          borderWidth: 1,
          borderColor: '#ff9d75',
          opacity: 0.45
        }}
      />

      {summaries.map((summary) => {
        const position = pinPositions[summary.venue.id] ?? { left: '50%', top: '50%' };
        const selected = selectedVenueId === summary.venue.id;
        const hasGames = summary.games.length > 0;

        return (
          <Pressable
            key={summary.venue.id}
            onPress={() => onSelect(summary.venue.id)}
            style={{
              position: 'absolute',
              left: position.left,
              top: position.top,
              transform: [{ translateX: -20 }, { translateY: -20 }],
              width: selected ? 52 : 42,
              height: selected ? 52 : 42,
              borderRadius: 99,
              backgroundColor: selected ? colors.white : hasGames ? colors.courtBlue : '#233246',
              borderWidth: selected ? 3 : 2,
              borderColor: selected ? colors.courtBlue : colors.white,
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Text style={{ color: selected ? colors.courtBlue : colors.white, fontFamily: 'monospace', fontSize: selected ? 18 : 15, fontWeight: '900' }}>
              {summary.games.length}
            </Text>
          </Pressable>
        );
      })}

      <View style={{ position: 'absolute', left: spacing.md, top: spacing.md, backgroundColor: '#07111d', borderRadius: radius.pill, paddingHorizontal: spacing.md, paddingVertical: 9, borderWidth: 1, borderColor: '#1d3148' }}>
        <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>Bangkok courts</Text>
      </View>
    </View>
  );
}

function VenueOverlay({ summary }: { summary: VenueSummary }) {
  const nextGame = summary.nextGame;
  const time = nextGame ? splitTime(nextGame.time) : null;

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, marginTop: spacing.md, ...shadows.card }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>{summary.venue.area}</Text>
          <Text style={{ color: colors.ink, fontSize: 21, lineHeight: 25, fontWeight: '900', marginTop: 3 }}>{summary.venue.name}</Text>
          <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{summary.venue.courts} courts / from ฿{summary.lowestPrice} pp</Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text style={{ color: colors.courtBlue, fontFamily: 'monospace', fontSize: 28, lineHeight: 31, fontWeight: '900' }}>{summary.games.length}</Text>
          <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 10, textTransform: 'uppercase' }}>games</Text>
        </View>
      </View>

      {nextGame ? (
        <Pressable
          onPress={() => router.push(`/game/${nextGame.id}`)}
          style={({ pressed }) => ({
            marginTop: spacing.lg,
            borderRadius: 16,
            backgroundColor: colors.courtBlueSoft,
            borderWidth: 1,
            borderColor: colors.courtBlueLine,
            padding: spacing.md,
            opacity: pressed ? 0.78 : 1
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ width: 58, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.courtBlueLine, alignItems: 'center', paddingVertical: spacing.sm }}>
              <Text style={{ color: colors.stravaOrange, fontSize: 10, fontWeight: '900' }}>{nextGame.dateLabel}</Text>
              <Text style={{ color: colors.ink, fontFamily: 'monospace', fontSize: 24, lineHeight: 24, fontWeight: '900', marginTop: 3 }}>{time?.hour}</Text>
              <Text style={{ color: colors.ink, fontFamily: 'monospace', fontSize: 24, lineHeight: 24, fontWeight: '900' }}>{time?.minute}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>{nextGame.skill} game</Text>
              <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 3 }}>{summary.openSpots} open spot{summary.openSpots === 1 ? '' : 's'} at this venue</Text>
            </View>
            <Text style={{ color: colors.courtBlue, fontWeight: '900', fontSize: 12 }}>View</Text>
          </View>
        </Pressable>
      ) : (
        <View style={{ marginTop: spacing.lg, borderRadius: 16, backgroundColor: '#f8fbff', borderWidth: 1, borderColor: colors.line, padding: spacing.md }}>
          <Text style={{ color: colors.ink, fontWeight: '900' }}>No games in this filter</Text>
          <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 3 }}>Try All or host the next court.</Text>
        </View>
      )}
    </View>
  );
}

type GameCardProps = {
  costPerPlayer: number;
  dayName: string;
  durationMins: number;
  hour: string;
  index: number;
  isCheckedIn: boolean;
  isJoined: boolean;
  maxPlayers: number;
  minute: string;
  notes: string;
  onCheckIn: () => Promise<void> | void;
  onOpenChat: () => void;
  onOpenGame: () => void;
  openSpots: number;
  playerIds: string[];
  skill: string;
  startLabel: string;
  venueArea: string;
  venueName: string;
};

function GameCard({
  costPerPlayer,
  dayName,
  durationMins,
  hour,
  index,
  isCheckedIn,
  isJoined,
  maxPlayers,
  minute,
  notes,
  onCheckIn,
  onOpenChat,
  onOpenGame,
  openSpots,
  playerIds,
  skill,
  startLabel,
  venueArea,
  venueName
}: GameCardProps) {
  const entry = useRef(new Animated.Value(0)).current;
  const openRatio = playerIds.length / maxPlayers;
  const status = isJoined ? getJoinedGameVisualStatus() : getGameVisualStatus(openSpots, openRatio);

  useEffect(() => {
    Animated.timing(entry, {
      toValue: 1,
      duration: 330,
      delay: index * 55,
      useNativeDriver: true
    }).start();
  }, [entry, index]);

  const translateY = entry.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0]
  });

  return (
    <Animated.View style={{ opacity: entry, transform: [{ translateY }] }}>
      <Pressable
        onPress={onOpenGame}
        style={({ pressed }) => ({
          backgroundColor: isJoined ? '#061a33' : colors.card,
          borderRadius: 16,
          borderWidth: 1,
          borderColor: status.border,
          overflow: 'hidden',
          shadowColor: isJoined ? colors.courtBlue : shadows.card.shadowColor,
          shadowOpacity: isJoined ? 0.36 : shadows.card.shadowOpacity,
          shadowRadius: isJoined ? 22 : shadows.card.shadowRadius,
          shadowOffset: isJoined ? { width: 0, height: 12 } : shadows.card.shadowOffset,
          elevation: isJoined ? 9 : shadows.card.elevation,
          opacity: pressed ? 0.9 : 1
        })}
      >
        <View style={{ height: 5, backgroundColor: status.accent }} />
        <View style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.md }}>
          <View
            style={{
              width: 76,
              borderRadius: 12,
              backgroundColor: status.fill,
              borderWidth: 1,
              borderColor: status.border,
              alignItems: 'center',
              paddingVertical: spacing.sm,
              alignSelf: 'stretch',
              justifyContent: 'center',
              overflow: 'hidden'
            }}
          >
            <View style={{ position: 'absolute', left: -6, top: 8, width: 18, height: 56, borderRadius: 99, backgroundColor: status.tint, opacity: 0.9, transform: [{ rotate: '-12deg' }] }} />
            <View style={{ position: 'absolute', right: 9, top: 8, width: 8, height: 8, borderRadius: 99, backgroundColor: status.accent }} />
            <Text style={{ color: colors.stravaOrange, fontSize: 10, fontWeight: '900', marginBottom: spacing.xs }}>{dayName}</Text>
            <Text style={{ fontSize: 36, lineHeight: 35, fontWeight: '900', color: isJoined ? colors.white : colors.ink, fontFamily: 'monospace' }}>{hour}</Text>
            <Text style={{ fontSize: 36, lineHeight: 35, fontWeight: '900', color: isJoined ? colors.white : colors.ink, fontFamily: 'monospace' }}>{minute}</Text>
            <View style={{ height: 3, width: 42, backgroundColor: status.accent, borderRadius: 99, marginTop: spacing.sm }} />
          </View>

          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={{ color: isJoined ? colors.courtBlueLine : colors.muted, fontWeight: '900', fontSize: 11, textTransform: 'uppercase' }}>
                  {isJoined ? 'You are in' : `${durationMins} min / ${venueArea}`}
                </Text>
                <Text style={{ color: isJoined ? colors.white : colors.ink, fontSize: 19, lineHeight: 23, fontWeight: '900', marginTop: 3 }}>{venueName}</Text>
              </View>
              <SkillPill skill={skill} />
            </View>

            {isJoined ? (
              <View style={{ marginTop: spacing.sm, borderRadius: 14, backgroundColor: '#0b284d', borderWidth: 1, borderColor: '#1d5fa8', padding: spacing.md }}>
                <Text style={{ color: colors.courtBlueLine, fontSize: 10, fontWeight: '900', textTransform: 'uppercase' }}>Starts</Text>
                <Text style={{ color: colors.white, fontSize: 22, lineHeight: 26, fontWeight: '900', fontFamily: 'monospace', marginTop: 2 }}>{startLabel}</Text>
              </View>
            ) : (
              <Text numberOfLines={2} style={{ color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: spacing.sm }}>
                {notes}
              </Text>
            )}

            <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
              <View style={{ flex: 1, height: 4, borderRadius: 99, backgroundColor: status.accent, opacity: 0.9 }} />
              <View style={{ flex: 1, height: 4, borderRadius: 99, backgroundColor: status.track, opacity: 0.95 }} />
              <View style={{ flex: 1, height: 4, borderRadius: 99, backgroundColor: status.track, opacity: 0.7 }} />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md }}>
              <AvatarStack playerIds={playerIds} maxPlayers={maxPlayers} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, minWidth: 0 }}>
                  <Text numberOfLines={2} style={{ color: isJoined ? colors.white : colors.ink, fontSize: 12, lineHeight: 15, fontWeight: '900', flex: 1, minWidth: 0 }}>
                    {isJoined ? `${playerIds.length}/${maxPlayers} players confirmed` : `${openSpots} spot${openSpots === 1 ? '' : 's'} open`}
                  </Text>
                  <Text style={{ color: isJoined ? colors.courtBlueLine : colors.ink, fontSize: 17, lineHeight: 19, fontWeight: '900', fontFamily: 'monospace' }}>฿{costPerPlayer}</Text>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7 }}>
                  {Array.from({ length: maxPlayers }).map((_, spotIndex) => (
                    <View
                      key={spotIndex}
                      style={{
                        flex: 1,
                        height: 5,
                        borderRadius: radius.pill,
                        backgroundColor: spotIndex < playerIds.length ? colors.courtBlue : colors.line
                      }}
                    />
                  ))}
                </View>
              </View>
            </View>

            {isJoined ? (
              <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md }}>
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    onOpenChat();
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    borderRadius: radius.pill,
                    backgroundColor: colors.courtBlue,
                    paddingVertical: 10,
                    alignItems: 'center',
                    opacity: pressed ? 0.78 : 1
                  })}
                >
                  <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>Chat</Text>
                </Pressable>
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    void onCheckIn();
                  }}
                  style={({ pressed }) => ({
                    flex: 1,
                    borderRadius: radius.pill,
                    backgroundColor: isCheckedIn ? colors.stravaOrange : '#0d315c',
                    borderWidth: 1,
                    borderColor: isCheckedIn ? colors.stravaOrange : '#1d5fa8',
                    paddingVertical: 10,
                    alignItems: 'center',
                    opacity: pressed ? 0.78 : 1
                  })}
                >
                  <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>{isCheckedIn ? 'Checked in' : 'Check in'}</Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md }}>
                <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '800' }}>per player</Text>
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    onOpenGame();
                  }}
                  style={({ pressed }) => ({
                    paddingHorizontal: spacing.sm,
                    paddingVertical: 6,
                    borderRadius: radius.pill,
                    backgroundColor: colors.ink,
                    opacity: pressed ? 0.78 : 1
                  })}
                >
                  <Text style={{ color: colors.white, fontSize: 11, fontWeight: '900' }}>View game</Text>
                </Pressable>
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

function getJoinedGameVisualStatus() {
  return {
    accent: colors.courtBlue,
    border: '#1d5fa8',
    fill: '#0b284d',
    tint: '#124f93',
    track: '#173c68'
  };
}

function getCountdownLabel(isoDate: string, time: string) {
  const start = new Date(`${isoDate}T${time}:00`);
  const diffMinutes = Math.round((start.getTime() - Date.now()) / 60000);

  if (Number.isNaN(diffMinutes) || diffMinutes <= 0) {
    return 'Match day';
  }

  const days = Math.floor(diffMinutes / 1440);
  const hours = Math.floor((diffMinutes % 1440) / 60);
  const minutes = diffMinutes % 60;

  if (days > 0) {
    return `${days}d ${hours}h`;
  }

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }

  return `${minutes}m`;
}

function getGameVisualStatus(openSpots: number, openRatio: number) {
  if (openSpots <= 0) {
    return {
      accent: colors.stravaOrange,
      border: '#2c4b70',
      fill: '#dfeaff',
      tint: '#bfd6f7',
      track: '#d5e2f4'
    };
  }

  if (openRatio < 0.5) {
    return {
      accent: colors.courtBlue,
      border: colors.courtBlueLine,
      fill: colors.courtBlueSoft,
      tint: '#9fc3ef',
      track: '#d9e7f8'
    };
  }

  return {
    accent: '#2f7dd8',
    border: '#b4d0f1',
    fill: '#eef6ff',
    tint: '#c3dcfb',
    track: '#deebfa'
  };
}

function SkillPill({ skill }: { skill: string }) {
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: colors.white,
        paddingHorizontal: spacing.sm,
        paddingVertical: 7,
        borderRadius: radius.pill,
        borderWidth: 1,
        borderColor: colors.courtBlueLine,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 99, backgroundColor: colors.courtBlue }} />
      <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '900' }}>{skill}</Text>
    </View>
  );
}

function AvatarStack({ maxPlayers, playerIds }: { maxPlayers: number; playerIds: string[] }) {
  const visiblePlayers = playerIds.slice(0, 3);
  const openSlotOffset = Math.min(playerIds.length, 3) * 18;
  const stackWidth = playerIds.length < maxPlayers ? openSlotOffset + 33 : Math.max(31, visiblePlayers.length * 18 + 13);

  return (
    <View style={{ width: stackWidth, height: 31, flexShrink: 0 }}>
      {visiblePlayers.map((playerId, index) => (
        <View
          key={playerId}
          style={{
            position: 'absolute',
            left: index * 18,
            width: 31,
            height: 31,
            borderRadius: 99,
            backgroundColor: index === 0 ? colors.ink : colors.courtBlueDark,
            borderWidth: 2,
            borderColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Text style={{ color: colors.white, fontSize: 9, fontWeight: '900' }}>{getPlayerInitials(playerId)}</Text>
        </View>
      ))}
      {playerIds.length < maxPlayers ? (
        <View
          style={{
            position: 'absolute',
            left: openSlotOffset,
            width: 31,
            height: 31,
            borderRadius: 99,
            backgroundColor: colors.white,
            borderWidth: 1,
            borderStyle: 'dashed',
            borderColor: colors.courtBlue,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Text style={{ color: colors.courtBlue, fontSize: 15, lineHeight: 16, fontWeight: '900' }}>+</Text>
        </View>
      ) : null}
    </View>
  );
}
