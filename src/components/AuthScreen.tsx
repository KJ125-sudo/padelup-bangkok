import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View } from 'react-native';
import { useAuth } from '@/src/hooks/useAuth';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';

type AuthMode = 'sign-in' | 'sign-up';

export function AuthScreen() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<AuthMode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const isSignUp = mode === 'sign-up';

  async function submit() {
    setMessage(null);

    if (!email.trim() || password.length < 6) {
      setMessage('Use an email and a password with at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isSignUp) {
        await signUp(email.trim(), password);
        setMessage('Account created. If email confirmation is enabled, confirm your email before signing in.');
      } else {
        await signIn(email.trim(), password);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Authentication failed.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.ink }}>
      <View style={{ flex: 1, padding: spacing.lg, justifyContent: 'center', overflow: 'hidden' }}>
        <CourtMark />
        <Text style={{ color: colors.stravaOrange, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>PadelUp Bangkok</Text>
        <Text style={{ color: colors.white, fontWeight: '900', fontSize: 42, lineHeight: 45, marginTop: spacing.sm }}>Sign in to play.</Text>
        <Text style={{ color: '#aeb9c7', fontWeight: '800', fontSize: 15, lineHeight: 22, marginTop: spacing.md }}>
          Join games, host matches, message players and keep your padel life in one place.
        </Text>

        <View style={{ marginTop: spacing.xl, borderRadius: 22, backgroundColor: colors.card, borderWidth: 1, borderColor: '#1e3350', padding: spacing.lg, ...shadows.premium }}>
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg }}>
            <ModeButton active={!isSignUp} label="Log in" onPress={() => setMode('sign-in')} />
            <ModeButton active={isSignUp} label="Sign up" onPress={() => setMode('sign-up')} />
          </View>

          <AuthInput autoCapitalize="none" keyboardType="email-address" label="Email" onChangeText={setEmail} placeholder="you@email.com" value={email} />
          <AuthInput label="Password" onChangeText={setPassword} placeholder="6+ characters" secureTextEntry value={password} />

          {message ? (
            <View style={{ borderRadius: 14, backgroundColor: colors.courtBlueSoft, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md, marginTop: spacing.md }}>
              <Text style={{ color: colors.courtBlueDark, fontWeight: '800', lineHeight: 19 }}>{message}</Text>
            </View>
          ) : null}

          <Pressable
            onPress={submit}
            disabled={isSubmitting}
            style={({ pressed }) => ({
              height: 54,
              borderRadius: 16,
              backgroundColor: colors.courtBlue,
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: spacing.lg,
              opacity: pressed || isSubmitting ? 0.78 : 1
            })}
          >
            {isSubmitting ? <ActivityIndicator color={colors.white} /> : <Text style={{ color: colors.white, fontWeight: '900', fontSize: 16 }}>{isSignUp ? 'Create account' : 'Log in'}</Text>}
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function ModeButton({ active, label, onPress }: { active: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        height: 42,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.ink : colors.courtBlueSoft,
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <Text style={{ color: active ? colors.white : colors.courtBlueDark, fontWeight: '900' }}>{label}</Text>
    </Pressable>
  );
}

function AuthInput({
  label,
  ...props
}: {
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: 'default' | 'email-address';
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  secureTextEntry?: boolean;
  value: string;
}) {
  return (
    <View style={{ marginTop: spacing.md }}>
      <Text style={{ color: colors.muted, fontWeight: '900', fontSize: 11, textTransform: 'uppercase', marginBottom: spacing.xs }}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor="#9aa6b5"
        style={{
          height: 52,
          borderRadius: 15,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: '#f8fbff',
          paddingHorizontal: spacing.md,
          color: colors.ink,
          fontWeight: '800',
          fontSize: 15
        }}
      />
    </View>
  );
}

function CourtMark() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: -38,
        top: 92,
        width: 220,
        height: 170,
        borderRadius: 28,
        borderWidth: 1,
        borderColor: '#123b6e',
        opacity: 0.72,
        transform: [{ rotate: '-9deg' }]
      }}
    >
      <View style={{ position: 'absolute', left: 110, top: 0, bottom: 0, width: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 84, height: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 55, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', right: 55, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', left: 55, top: 42, right: 55, bottom: 42, borderWidth: 1, borderColor: '#123b6e', borderRadius: 24 }} />
      <View style={{ position: 'absolute', left: 60, top: 32, width: 34, height: 34, borderRadius: 99, backgroundColor: colors.stravaOrange }} />
    </View>
  );
}
