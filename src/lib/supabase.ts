import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { Database } from '@/src/lib/database.types';
import { publicEnv } from '@/src/lib/env';

if (!publicEnv.supabaseUrl || !publicEnv.supabaseAnonKey) {
  console.warn('Supabase environment variables are missing. Backend calls will be disabled until .env is configured.');
}

export const supabase = createClient<Database>(
  publicEnv.supabaseUrl ?? 'https://example.supabase.co',
  publicEnv.supabaseAnonKey ?? 'missing-anon-key',
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false
    }
  }
);
