import { ScrollView, Text, View } from 'react-native';
import { colors, radius, spacing } from '@/src/styles/tokens';

const steps = ['Area', 'Court', 'Date & time', 'Duration', 'Level', 'Players', 'Confirm'];

export default function CreateScreen() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.ink }} contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
      <Text style={{ color: colors.lime, fontWeight: '900', letterSpacing: 1, textTransform: 'uppercase', fontSize: 12 }}>Host a game</Text>
      <Text style={{ color: colors.white, fontWeight: '900', fontSize: 34, letterSpacing: -1, marginTop: spacing.xs }}>One decision at a time.</Text>
      <Text style={{ color: '#b9c4bd', fontSize: 15, lineHeight: 22, marginTop: spacing.md }}>This screen is the Sprint 2 skeleton. Build the guided full-screen create flow here.</Text>

      <View style={{ marginTop: spacing.xl, gap: spacing.md }}>
        {steps.map((step, index) => (
          <View key={step} style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: '#26332c', padding: spacing.lg, backgroundColor: index === 0 ? colors.charcoal : '#0b1510' }}>
            <Text style={{ color: colors.lime, fontFamily: 'monospace', fontWeight: '900' }}>{String(index + 1).padStart(2, '0')}</Text>
            <Text style={{ color: colors.white, fontWeight: '900', fontSize: 20, marginTop: spacing.xs }}>{step}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
