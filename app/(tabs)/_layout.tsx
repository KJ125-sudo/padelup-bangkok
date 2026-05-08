import { Tabs } from 'expo-router';
import { colors } from '@/src/styles/tokens';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.ink,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.line,
          height: 84,
          paddingBottom: 20,
          paddingTop: 10
        },
        tabBarLabelStyle: {
          fontWeight: '700',
          fontSize: 11
        }
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Games', tabBarIcon: () => null }} />
      <Tabs.Screen name="discover" options={{ title: 'Discover', tabBarIcon: () => null }} />
      <Tabs.Screen name="create" options={{ title: 'Host', tabBarIcon: () => null }} />
      <Tabs.Screen name="chat" options={{ title: 'Chat', tabBarIcon: () => null }} />
      <Tabs.Screen name="profile" options={{ title: 'You', tabBarIcon: () => null }} />
    </Tabs>
  );
}
