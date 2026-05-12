import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/src/hooks/useAuth';
import { Database, Json } from '@/src/lib/database.types';
import { supabase } from '@/src/lib/supabase';
import { colors } from '@/src/styles/tokens';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type ProfileUpdate = Database['public']['Tables']['profiles']['Update'];

export type AvatarMark = 'line' | 'dot' | 'split';

export type AvatarConfig = {
  color: string;
  mark: AvatarMark;
};

export const defaultAvatarConfig: AvatarConfig = {
  color: colors.courtBlue,
  mark: 'line'
};

function getInitials(value: string) {
  const parts = value
    .replace(/@.*/, '')
    .split(/[.\-_\s]+/)
    .filter(Boolean);

  return (parts.length > 1 ? `${parts[0][0]}${parts[1][0]}` : value.slice(0, 2)).toUpperCase();
}

function getDisplayName(email?: string) {
  if (!email) return 'PadelUp Player';
  const name = email.replace(/@.*/, '').replace(/[.\-_]+/g, ' ').trim();
  return name ? name.replace(/\b\w/g, (letter) => letter.toUpperCase()) : 'PadelUp Player';
}

function parseAvatar(value: Json): AvatarConfig {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return defaultAvatarConfig;

  const color = typeof value.color === 'string' ? value.color : defaultAvatarConfig.color;
  const mark = value.mark === 'dot' || value.mark === 'split' || value.mark === 'line' ? value.mark : defaultAvatarConfig.mark;

  return { color, mark };
}

export function useProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);

    const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();

    if (error) {
      setErrorMessage(error.message);
      setIsLoading(false);
      return;
    }

    if (data) {
      setProfile(data);
      setIsLoading(false);
      return;
    }

    const displayName = getDisplayName(user.email);
    const { data: createdProfile, error: insertError } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        display_name: displayName,
        initials: getInitials(displayName),
        avatar: defaultAvatarConfig
      })
      .select('*')
      .single();

    if (insertError) {
      setErrorMessage(insertError.message);
    } else {
      setProfile(createdProfile);
    }

    setIsLoading(false);
  }, [user]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const updateProfile = useCallback(
    async (updates: ProfileUpdate) => {
      if (!user) return null;

      const nextUpdates = {
        ...updates,
        initials: updates.display_name ? getInitials(updates.display_name) : updates.initials
      };

      const { data, error } = await supabase.from('profiles').update(nextUpdates).eq('id', user.id).select('*').single();

      if (error) {
        setErrorMessage(error.message);
        throw error;
      }

      setProfile(data);
      return data;
    },
    [user]
  );

  const avatar = useMemo(() => parseAvatar(profile?.avatar ?? null), [profile?.avatar]);

  return {
    avatar,
    errorMessage,
    isLoading,
    profile,
    refreshProfile: loadProfile,
    updateProfile
  };
}
