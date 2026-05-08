import { Text, View } from 'react-native';
import { colors, spacing } from '@/src/styles/tokens';

export default function DiscoverScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, padding: spacing.xl, justifyContent: 'center' }}>
      <Text style={{ fontSize: 28, fontWeight: '900', color: colors.ink }}>Discover</Text>
      <Text style={{ color: colors.muted, marginTop: spacing.sm }}>Placeholder for future search/discovery UX.</Text>
    </View>
  );
}
