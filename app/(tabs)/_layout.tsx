import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { colors } from '@/src/styles/tokens';

type TabIconName = 'games' | 'create' | 'chat' | 'you';

function TabIcon({ color, focused, name }: { color: string; focused: boolean; name: TabIconName }) {
  const stroke = focused ? 2.4 : 2;

  if (name === 'games') {
    return (
      <View style={{ width: 28, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 23, height: 18, borderRadius: 5, borderWidth: stroke, borderColor: color }}>
          <View style={{ position: 'absolute', left: 9, top: 0, bottom: 0, width: stroke, backgroundColor: color, opacity: 0.9 }} />
          <View style={{ position: 'absolute', left: 0, right: 0, top: 7, height: stroke, backgroundColor: color, opacity: 0.9 }} />
          <View style={{ position: 'absolute', right: 3, top: 3, width: 5, height: 5, borderRadius: 99, backgroundColor: color }} />
        </View>
      </View>
    );
  }

  if (name === 'create') {
    return (
      <View style={{ width: 28, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 21, height: 21, borderRadius: 99, borderWidth: stroke, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 10, height: stroke, borderRadius: 99, backgroundColor: color }} />
          <View style={{ position: 'absolute', width: stroke, height: 10, borderRadius: 99, backgroundColor: color }} />
        </View>
      </View>
    );
  }

  if (name === 'chat') {
    return (
      <View style={{ width: 28, height: 24, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 23, height: 17, borderRadius: 7, borderWidth: stroke, borderColor: color }}>
          <View style={{ position: 'absolute', left: 5, top: 6, width: 3, height: 3, borderRadius: 99, backgroundColor: color }} />
          <View style={{ position: 'absolute', left: 10, top: 6, width: 3, height: 3, borderRadius: 99, backgroundColor: color }} />
          <View style={{ position: 'absolute', left: 15, top: 6, width: 3, height: 3, borderRadius: 99, backgroundColor: color }} />
        </View>
        <View style={{ position: 'absolute', right: 4, bottom: 2, width: 8, height: 8, borderRightWidth: stroke, borderBottomWidth: stroke, borderColor: color, transform: [{ rotate: '18deg' }] }} />
      </View>
    );
  }

  return (
    <View style={{ width: 28, height: 24, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 21, height: 21, borderRadius: 99, borderWidth: stroke, borderColor: color, alignItems: 'center' }}>
        <View style={{ width: 7, height: 7, borderRadius: 99, backgroundColor: color, marginTop: 4 }} />
        <View style={{ width: 13, height: 6, borderTopLeftRadius: 8, borderTopRightRadius: 8, backgroundColor: color, marginTop: 2 }} />
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.courtBlue,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.line,
          height: 88,
          paddingBottom: 20,
          paddingTop: 8
        },
        tabBarLabelStyle: {
          fontWeight: '900',
          fontSize: 11,
          marginTop: 2
        }
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Games', tabBarIcon: ({ color, focused }) => <TabIcon color={color} focused={focused} name="games" /> }} />
      <Tabs.Screen name="discover" options={{ href: null }} />
      <Tabs.Screen name="create" options={{ title: 'Create', tabBarIcon: ({ color, focused }) => <TabIcon color={color} focused={focused} name="create" /> }} />
      <Tabs.Screen name="chat" options={{ title: 'Chat', tabBarIcon: ({ color, focused }) => <TabIcon color={color} focused={focused} name="chat" /> }} />
      <Tabs.Screen name="profile" options={{ title: 'You', tabBarIcon: ({ color, focused }) => <TabIcon color={color} focused={focused} name="you" /> }} />
    </Tabs>
  );
}
