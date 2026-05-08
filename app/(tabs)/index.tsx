import { ScrollView, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getGameCost, getVenue, splitTime } from '@/src/utils/game';

export default function GamesScreen() {
  const games = useGameStore((state) => state.games);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
      <View style={{ marginBottom: spacing.xl }}>
        <Text style={{ fontSize: 13, color: colors.muted, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 }}>Bangkok</Text>
        <Text style={{ fontSize: 34, fontWeight: '900', color: colors.ink, letterSpacing: -1 }}>Find your 4th</Text>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg }}>
        {['All', 'Today', 'Near me', 'Open'].map((chip, index) => (
          <View
            key={chip}
            style={{
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              borderRadius: radius.pill,
              backgroundColor: index === 0 ? colors.ink : colors.card,
              borderWidth: 1,
              borderColor: index === 0 ? colors.ink : colors.line
            }}
          >
            <Text style={{ color: index === 0 ? colors.lime : colors.ink, fontWeight: '800', fontSize: 12 }}>{chip}</Text>
          </View>
        ))}
      </View>

      <View style={{ gap: spacing.md }}>
        {games.map((game) => {
          const venue = getVenue(game.venueId);
          const time = splitTime(game.time);
          const cost = getGameCost(game);
          const openSpots = game.maxPlayers - game.playerIds.length;

          return (
            <Link key={game.id} href={`/game/${game.id}`} asChild>
              <View
                style={{
                  backgroundColor: colors.card,
                  borderRadius: radius.lg,
                  padding: spacing.lg,
                  borderWidth: 1,
                  borderColor: colors.line,
                  flexDirection: 'row',
                  gap: spacing.lg,
                  ...shadows.card
                }}
              >
                <View style={{ width: 58, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 31, lineHeight: 32, fontWeight: '900', color: colors.ink, fontFamily: 'monospace' }}>{time.hour}</Text>
                  <Text style={{ fontSize: 31, lineHeight: 32, fontWeight: '900', color: colors.ink, fontFamily: 'monospace' }}>{time.minute}</Text>
                  <View style={{ height: 4, width: 34, backgroundColor: colors.lime, borderRadius: 99, marginTop: spacing.xs }} />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, textTransform: 'uppercase' }}>{game.dateLabel} · {game.durationMins} min</Text>
                      <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900', marginTop: 3 }}>{venue?.name}</Text>
                      <Text style={{ color: colors.muted, fontSize: 13, marginTop: 3 }}>{venue?.area}</Text>
                    </View>
                    <View style={{ alignSelf: 'flex-start', backgroundColor: colors.cream, paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line }}>
                      <Text style={{ color: colors.ink, fontSize: 11, fontWeight: '900' }}>{game.skill}</Text>
                    </View>
                  </View>

                  <View style={{ height: 1, backgroundColor: colors.line, marginVertical: spacing.md }} />

                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>{openSpots} open spot{openSpots === 1 ? '' : 's'}</Text>
                    <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '900' }}>฿{cost.perPlayer}<Text style={{ color: colors.muted, fontSize: 11 }}> / player</Text></Text>
                  </View>
                </View>
              </View>
            </Link>
          );
        })}
      </View>
    </ScrollView>
  );
}
