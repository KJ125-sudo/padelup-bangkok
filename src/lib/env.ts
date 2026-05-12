type PublicEnv = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
};

export const publicEnv: PublicEnv = {
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
};

export function hasSupabaseConfig() {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}
