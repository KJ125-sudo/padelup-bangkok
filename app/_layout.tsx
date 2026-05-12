import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { AuthScreen } from '@/src/components/AuthScreen';
import { AuthProvider, useAuth } from '@/src/hooks/useAuth';
import { useBackendGamesSync } from '@/src/hooks/useBackendGames';
import { ToastProvider } from '@/src/hooks/useToast';
import { colors } from '@/src/styles/tokens';

export default function RootLayout() {
  return (
    <AuthProvider>
      <ToastProvider>
        <StatusBar style="dark" />
        <AuthGate />
      </ToastProvider>
    </AuthProvider>
  );
}

function AuthGate() {
  const { isLoading, session } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.courtBlueLine} />
      </View>
    );
  }

  if (!session) {
    return <AuthScreen />;
  }

  return <AuthenticatedStack />;
}

function AuthenticatedStack() {
  useBackendGamesSync();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.cream }
      }}
    />
  );
}
