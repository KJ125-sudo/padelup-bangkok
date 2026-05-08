import { ScrollView, Text, View } from 'react-native';
import { me } from '@/src/data/players';
import { pastGames } from '@/src/data/games';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getVenue } from '@/src/utils/game';

export default function ProfileScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 120 }}>
      <View style={{ backgroundColor: colors.ink, padding: spacing.xl, paddingTop: 52, borderBottomLeftRadius: 32, borderBottomRightRadius: 32 }}>
        <View style={{ width: 82, height: 82, borderRadius: 41, backgroundColor: colors.lime, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md }}>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 28 }}>{me.initials}</Text>
        </View>
        <Text style={{ color: colors.white, fontWeight: '900', fontSize: 30 }}>{me.name}</Text>
        <Text style={{ color: '#b9c4bd', marginTop: 4 }}>{me.level} · Rating {me.rating.toFixed(2)}</Text>
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, ...shadows.card }}>
          <Text style={{ color: colors.muted, fontWeight: '800', textTransform: 'uppercase', fontSize: 12 }}>Reliability</Text>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 36, fontFamily: 'monospace', marginTop: spacing.xs }}>{me.rating.toFixed(2)}</Text>
          <Text style={{ color: colors.muted, marginTop: spacing.xs }}>2 games to next rating increase</Text>
        </View>

        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22, marginTop: spacing.md }}>Upcoming games</Text>
        <View style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.line }}>
          <Text style={{ color: colors.ink, fontWeight: '900' }}>VAVA Padel · Phra Khanong</Text>
          <Text style={{ color: colors.muted, marginTop: 4 }}>Sat · 18:00 · 4/4 confirmed</Text>
        </View>

        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22, marginTop: spacing.md }}>Past games</Text>
        {pastGames.map((game) => {
          const venue = getVenue(game.venueId);
          return (
            <View key={game.id} style={{ backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.line }}>
              <Text style={{ color: colors.ink, fontWeight: '900' }}>{venue?.name}</Text>
              <Text style={{ color: colors.muted, marginTop: 4 }}>{game.dateLabel} · {game.time} · {game.durationMins} min</Text>
              <View style={{ marginTop: spacing.md, backgroundColor: colors.ink, borderRadius: radius.pill, paddingVertical: spacing.sm, alignItems: 'center' }}>
                <Text style={{ color: colors.lime, fontWeight: '900' }}>Replay game</Text>
              </View>
            </View>
          );
        })}

        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22, marginTop: spacing.md }}>Profile tools</Text>
        {['Preferred court', 'Game alerts', 'Friends', 'Player cards', 'Rewards', 'Avatar'].map((item) => (
          <View key={item} style={{ backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, borderWidth: 1, borderColor: colors.line }}>
            <Text style={{ color: colors.ink, fontWeight: '900' }}>{item}</Text>
            <Text style={{ color: colors.muted, marginTop: 4 }}>Prototype placeholder</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
