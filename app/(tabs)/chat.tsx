import { Text, View } from 'react-native';
import { colors, spacing } from '@/src/styles/tokens';

export default function ChatScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream, padding: spacing.xl, justifyContent: 'center' }}>
      <Text style={{ fontSize: 28, fontWeight: '900', color: colors.ink }}>Chat</Text>
      <Text style={{ color: colors.muted, marginTop: spacing.sm }}>Mock group chats will appear here once games have 2+ confirmed players.</Text>
    </View>
  );
}
