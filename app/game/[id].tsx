import { Stack, useLocalSearchParams, router } from 'expo-router';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getGameCost, getVenue, makeBookingId, splitTime } from '@/src/utils/game';
import { useToast } from '@/src/hooks/useToast';

export default function GameDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { showToast } = useToast();
  const game = useGameStore((state) => state.games.find((item) => item.id === id));
  const joinGame = useGameStore((state) => state.joinGame);

  if (!game) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}>
        <Text>Game not found</Text>
      </View>
    );
  }

  const venue = getVenue(game.venueId);
  const time = splitTime(game.time);
  const cost = getGameCost(game);
  const bookingId = makeBookingId();

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 80 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ backgroundColor: colors.ink, padding: spacing.xl, paddingTop: 56, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
        <TouchableOpacity onPress={() => router.back()} style={{ marginBottom: spacing.xl }}>
          <Text style={{ color: colors.white, fontSize: 18 }}>← Back</Text>
        </TouchableOpacity>
        <View style={{ flexDirection: 'row', gap: spacing.lg, alignItems: 'center' }}>
          <View>
            <Text style={{ color: colors.lime, fontFamily: 'monospace', fontSize: 42, lineHeight: 42, fontWeight: '900' }}>{time.hour}</Text>
            <Text style={{ color: colors.lime, fontFamily: 'monospace', fontSize: 42, lineHeight: 42, fontWeight: '900' }}>{time.minute}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 28 }}>{venue?.name}</Text>
            <Text style={{ color: '#b9c4bd', marginTop: spacing.xs }}>{venue?.area} · {game.dateLabel} · {game.durationMins} min</Text>
          </View>
        </View>
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, ...shadows.card }}>
          <Text style={{ color: colors.muted, fontWeight: '800', textTransform: 'uppercase', fontSize: 12 }}>Court fee</Text>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 32, marginTop: spacing.xs }}>฿{cost.perPlayer} each</Text>
          <Text style={{ color: colors.muted, marginTop: spacing.xs }}>฿{cost.total} total split {game.maxPlayers} ways</Text>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 18 }}>Players</Text>
          <Text style={{ color: colors.muted, marginTop: spacing.xs }}>{game.playerIds.length}/{game.maxPlayers} confirmed · Rating {game.playerRatingRequired}+ required</Text>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 18 }}>Booking ticket mock</Text>
          <Text style={{ color: colors.muted, marginTop: spacing.xs }}>Reference: {bookingId}</Text>
          <Text style={{ color: colors.muted, marginTop: spacing.xs }}>Real email/calendar/ticket logic comes later.</Text>
        </View>

        <TouchableOpacity
          onPress={() => {
            joinGame(game.id);
            showToast('Game joined · mock confirmation created');
          }}
          style={{ backgroundColor: colors.lime, borderRadius: radius.md, padding: spacing.lg, alignItems: 'center', marginTop: spacing.md }}
        >
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16 }}>Join game · ฿{cost.perPlayer}</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => showToast('Reminder mock added')} style={{ borderWidth: 1, borderColor: colors.ink, borderRadius: radius.md, padding: spacing.lg, alignItems: 'center' }}>
          <Text style={{ color: colors.ink, fontWeight: '900' }}>Add reminder</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
