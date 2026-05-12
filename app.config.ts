import type { ExpoConfig } from 'expo/config';

type PadelUpExpoConfig = ExpoConfig & {
  newArchEnabled?: boolean;
};

const config: PadelUpExpoConfig = {
  name: 'PadelUp Bangkok',
  slug: 'padelup-bangkok',
  scheme: 'padelup',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'automatic',
  newArchEnabled: true,
  ios: {
    supportsTablet: true
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#07100b'
    }
  },
  experiments: {
    typedRoutes: true
  }
};

export default config;
