import { useCallback, useEffect, useMemo, useState } from 'react';
import { Database } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { isUuid } from '@/src/utils/id';

type Profile = Database['public']['Tables']['profiles']['Row'];

export type DisplayPlayer = {
  id: string;
  gamesPlayed: number;
  hasPlayedWithMe: boolean;
  initials: string;
  level: Profile['level'];
  name: string;
  rating: number;
};

function mapProfile(profile: Profile): DisplayPlayer {
  return {
    id: profile.id,
    gamesPlayed: profile.games_played,
    hasPlayedWithMe: false,
    initials: profile.initials,
    level: profile.level,
    name: profile.display_name,
    rating: Number(profile.rating)
  };
}

export function usePlayerProfiles(playerIds: Array<string | undefined>) {
  const profileIds = useMemo(() => [...new Set(playerIds.filter((id): id is string => Boolean(id && isUuid(id))))], [playerIds]);
  const [profiles, setProfiles] = useState<Record<string, DisplayPlayer>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshProfiles = useCallback(async () => {
    if (!profileIds.length) {
      setProfiles({});
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase.from('profiles').select('*').in('id', profileIds);

    if (error) {
      setErrorMessage(error.message);
      setProfiles({});
    } else {
      setProfiles(Object.fromEntries((data ?? []).map((profile) => [profile.id, mapProfile(profile)])));
    }

    setIsLoading(false);
  }, [profileIds]);

  useEffect(() => {
    refreshProfiles();
  }, [refreshProfiles]);

  return { errorMessage, isLoading, profiles, refreshProfiles };
}
