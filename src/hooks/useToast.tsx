import { createContext, PropsWithChildren, useContext, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { colors, radius, spacing } from '@/src/styles/tokens';

type ToastContextValue = {
  showToast: (message: string) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: PropsWithChildren) {
  const [message, setMessage] = useState<string | null>(null);

  const value = useMemo(
    () => ({
      showToast: (nextMessage: string) => {
        setMessage(nextMessage);
        setTimeout(() => setMessage(null), 1800);
      }
    }),
    []
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {message ? (
        <View
          style={{
            position: 'absolute',
            left: spacing.lg,
            right: spacing.lg,
            bottom: 96,
            padding: spacing.lg,
            borderRadius: radius.pill,
            backgroundColor: colors.ink,
            alignItems: 'center'
          }}
        >
          <Text style={{ color: colors.white, fontWeight: '700' }}>{message}</Text>
        </View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
