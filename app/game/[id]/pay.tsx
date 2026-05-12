import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useGameAccess } from '@/src/hooks/useGameAccess';
import { usePayments } from '@/src/hooks/usePayments';
import { useToast } from '@/src/hooks/useToast';
import { useVenues } from '@/src/hooks/useVenues';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getGameCost, getVenue } from '@/src/utils/game';

export default function PayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { venues } = useVenues();
  const game = useGameStore((state) => state.games.find((item) => item.id === id));
  const access = useGameAccess(game);
  const payments = usePayments(game?.id);
  const confirmedSplitGameIds = useGameStore((state) => state.confirmedSplitGameIds);
  const confirmSplit = useGameStore((state) => state.confirmSplit);
  const { showToast } = useToast();
  const [isConfirming, setIsConfirming] = useState(false);

  if (!game) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream, padding: spacing.lg }}>
        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22 }}>Split not found</Text>
      </View>
    );
  }

  const venue = getVenue(game.venueId, venues);
  const cost = getGameCost(game, venues);
  const isConfirmed = access.isBackendGame ? access.paymentStatus === 'paid' || payments.latestPayment?.status === 'succeeded' : confirmedSplitGameIds[game.id] ?? false;
  const dueNow = isConfirmed ? 0 : cost.perPlayer;
  const paymentReference = access.isBackendGame ? payments.latestPayment?.provider_reference ?? 'Not paid yet' : 'Not paid yet';

  if (!access.isLoading && !access.canUseJoinedTools) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream }}>
        <Stack.Screen options={{ headerShown: false }} />
        <View style={{ backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.xl }}>
          <Pressable onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginBottom: spacing.xl }}>
            <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>Back</Text>
          </Pressable>
          <Text style={{ color: colors.courtBlueLine, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>Participant only</Text>
          <Text style={{ color: colors.white, fontSize: 34, lineHeight: 37, fontWeight: '900', marginTop: spacing.xs }}>Join first.</Text>
          <Text style={{ color: '#aeb9c7', fontWeight: '800', lineHeight: 20, marginTop: spacing.sm }}>
            Split preview is only available after you have joined this game.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 120 }}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={{ backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.xl }}>
        <Pressable onPress={() => router.back()} style={{ alignSelf: 'flex-start', marginBottom: spacing.xl }}>
          <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>Back</Text>
        </Pressable>
        <Text style={{ color: colors.courtBlueLine, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>Game payment</Text>
        <Text style={{ color: colors.white, fontSize: 34, lineHeight: 37, fontWeight: '900', marginTop: spacing.xs }}>Split preview</Text>
        <Text style={{ color: '#aeb9c7', fontWeight: '800', lineHeight: 20, marginTop: spacing.sm }}>
          Confirm your share so the group knows the court split is covered.
        </Text>
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, ...shadows.card }}>
          <Text style={{ color: colors.muted, fontWeight: '900', textTransform: 'uppercase', fontSize: 11 }}>{venue?.name}</Text>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 42, lineHeight: 46, fontFamily: 'monospace', marginTop: spacing.sm }}>฿{cost.perPlayer}</Text>
          <Text style={{ color: colors.muted, fontWeight: '800' }}>per player / {game.maxPlayers}-way split</Text>
        </View>

        <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden' }}>
          <SplitRow label="Court total" value={`฿${cost.total}`} />
          <SplitRow label="Confirmed players" value={`${game.playerIds.length}/${game.maxPlayers}`} />
          <SplitRow label="Due now" value={`฿${dueNow}`} />
          <SplitRow label="Payment status" value={isConfirmed ? 'Paid' : access.paymentStatus ?? 'Not paid'} />
          <SplitRow label="Payment reference" value={paymentReference} last />
        </View>

        {payments.errorMessage ? (
          <View style={{ backgroundColor: colors.courtBlueSoft, borderRadius: 14, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.courtBlueDark, fontWeight: '800' }}>{payments.errorMessage}</Text>
          </View>
        ) : null}

        <Pressable
          onPress={async () => {
            setIsConfirming(true);
            try {
              if (access.isBackendGame) {
                await payments.confirmMockPayment(cost.perPlayer);
                await access.refreshAccess();
                showToast('Payment confirmed');
              } else {
                confirmSplit(game.id);
                showToast('Split confirmed');
              }
            } catch (error) {
              showToast(error instanceof Error ? error.message : 'Could not confirm payment');
            } finally {
              setIsConfirming(false);
            }
          }}
          disabled={isConfirming || isConfirmed}
          style={({ pressed }) => ({
            backgroundColor: isConfirmed ? colors.stravaOrange : colors.courtBlue,
            borderRadius: 16,
            padding: spacing.lg,
            alignItems: 'center',
            opacity: pressed || isConfirming ? 0.72 : 1
          })}
        >
          <Text style={{ color: colors.white, fontWeight: '900', fontSize: 15 }}>{isConfirmed ? 'Payment confirmed' : isConfirming ? 'Confirming...' : 'Confirm split'}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function SplitRow({ label, last, value }: { label: string; last?: boolean; value: string }) {
  return (
    <View
      style={{
        padding: spacing.lg,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: colors.line,
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: spacing.md
      }}
    >
      <Text style={{ color: colors.muted, fontWeight: '800' }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '900' }}>{value}</Text>
    </View>
  );
}
