import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Game } from '@/src/data/games';
import { createBackendGame } from '@/src/hooks/useBackendGames';
import { useAuth } from '@/src/hooks/useAuth';
import { useCourtAvailability } from '@/src/hooks/useCourtAvailability';
import { useProfile } from '@/src/hooks/useProfile';
import { useToast } from '@/src/hooks/useToast';
import { useVenues } from '@/src/hooks/useVenues';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getDemoDateOption } from '@/src/utils/date';

const steps = ['Area', 'Court', 'Time', 'Duration', 'Level', 'Players', 'Confirm'] as const;
const dateOptions = [
  getDemoDateOption(0, 'Today'),
  getDemoDateOption(1, 'Tomorrow'),
  getDemoDateOption(2)
];
const timeOptions = ['07:00', '09:00', '18:00', '19:30', '20:30'];
const durationOptions = [60, 90, 120];
const skillOptions: Game['skill'][] = ['Beginner', 'Intermediate', 'Advanced', 'Pro'];

export default function CreateScreen() {
  const { user } = useAuth();
  const { isLoading: profileLoading, profile } = useProfile();
  const { errorMessage: venuesError, isLoading: venuesLoading, venues } = useVenues();
  const addGame = useGameStore((state) => state.addGame);
  const { showToast } = useToast();
  const [stepIndex, setStepIndex] = useState(0);
  const [area, setArea] = useState('Phra Khanong');
  const [venueId, setVenueId] = useState('vava');
  const [dateIndex, setDateIndex] = useState(1);
  const [time, setTime] = useState('19:30');
  const [durationMins, setDurationMins] = useState(90);
  const [skill, setSkill] = useState<Game['skill']>('Intermediate');
  const [playersNeeded, setPlayersNeeded] = useState(2);
  const [isPublishing, setIsPublishing] = useState(false);

  const areas = useMemo(() => Array.from(new Set(venues.map((venue) => venue.area))), [venues]);
  const courts = venues.filter((venue) => venue.area === area);
  const selectedVenue = venues.find((venue) => venue.id === venueId) ?? courts[0] ?? venues[0];
  const selectedDate = dateOptions[dateIndex];
  const selectedStartsAt = new Date(`${selectedDate.isoDate}T${time}:00+07:00`).toISOString();
  const availability = useCourtAvailability({
    durationMins,
    startsAt: selectedStartsAt,
    venueCourts: selectedVenue.courts,
    venueId: selectedVenue.id
  });
  const pricePerPlayer = Math.round((selectedVenue.pricePerHour * (durationMins / 60)) / 4);
  const progress = ((stepIndex + 1) / steps.length) * 100;
  const cannotPublish = isPublishing || (stepIndex === steps.length - 1 && availability.isFullyBooked);

  function chooseArea(nextArea: string) {
    setArea(nextArea);
    setVenueId(venues.find((venue) => venue.area === nextArea)?.id ?? venueId);
  }

  function goNext() {
    setStepIndex((current) => Math.min(current + 1, steps.length - 1));
  }

  function goBack() {
    setStepIndex((current) => Math.max(current - 1, 0));
  }

  async function publishGame() {
    if (!user) {
      showToast('Log in before hosting');
      return;
    }

    if (profileLoading || !profile) {
      showToast('Profile is still syncing');
      return;
    }

    if (availability.isFullyBooked) {
      showToast('No courts available for this time');
      return;
    }

    setIsPublishing(true);

    const playerRatingRequired = skill === 'Pro' ? 5 : skill === 'Advanced' ? 4.5 : skill === 'Intermediate' ? 4 : 3;
    const notes = `${skill} game hosted by you. ${playersNeeded} player${playersNeeded === 1 ? '' : 's'} needed.`;

    try {
      const nextGame = await createBackendGame({
        venueId: selectedVenue.id,
        startsAt: selectedStartsAt,
        durationMins,
        skill,
        playerRatingRequired,
        maxPlayers: playersNeeded + 1,
        notes
      });

      addGame(nextGame);
      showToast('Court reserved and game saved');
      setStepIndex(0);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not publish game');
    } finally {
      setIsPublishing(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.ink }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 128 }} showsVerticalScrollIndicator={false}>
        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.lg, overflow: 'hidden' }}>
          <CourtMark />
          <Text style={{ color: colors.courtBlueLine, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' }}>Host a game</Text>
          <Text style={{ color: colors.white, fontSize: 34, lineHeight: 37, fontWeight: '900', marginTop: spacing.xs }}>
            Build the match.
          </Text>
          <Text style={{ color: '#aeb9c7', fontSize: 14, lineHeight: 20, marginTop: spacing.sm }}>
            One decision at a time. Fast enough to host from the court.
          </Text>

          <View style={{ marginTop: spacing.xl }}>
            <View style={{ height: 5, borderRadius: radius.pill, backgroundColor: '#182331', overflow: 'hidden' }}>
              <View style={{ width: `${progress}%`, height: 5, borderRadius: radius.pill, backgroundColor: colors.courtBlue }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm }}>
              <Text style={{ color: colors.white, fontFamily: 'monospace', fontWeight: '900' }}>
                {String(stepIndex + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
              </Text>
              <Text style={{ color: colors.courtBlueLine, fontWeight: '900', textTransform: 'uppercase' }}>{steps[stepIndex]}</Text>
            </View>
          </View>
        </View>

        <View style={{ backgroundColor: colors.cream, borderTopLeftRadius: 28, borderTopRightRadius: 28, minHeight: 620, padding: spacing.lg }}>
          {stepIndex === 0 ? (
            <StepShell title="Choose your area" subtitle="Start with where players will understand the invite fastest.">
              <View style={{ gap: spacing.sm }}>
                {areas.map((nextArea) => (
                  <OptionRow
                    key={nextArea}
                    active={area === nextArea}
                    title={nextArea}
                    detail={`${venues.filter((venue) => venue.area === nextArea).length} court${venues.filter((venue) => venue.area === nextArea).length === 1 ? '' : 's'}`}
                    onPress={() => chooseArea(nextArea)}
                  />
                ))}
              </View>
            </StepShell>
          ) : null}

          {stepIndex === 1 ? (
            <StepShell title="Pick the court" subtitle={venuesLoading ? 'Loading courts.' : venuesError ? 'Showing saved court list.' : 'Choose from available Bangkok venues.'}>
              <View style={{ gap: spacing.sm }}>
                {courts.map((court) => (
                  <OptionRow
                    key={court.id}
                    active={venueId === court.id}
                    title={court.name}
                    detail={`${court.courts} courts / from ฿${Math.round(court.pricePerHour / 4)} per player`}
                    onPress={() => setVenueId(court.id)}
                  />
                ))}
              </View>
            </StepShell>
          ) : null}

          {stepIndex === 2 ? (
            <StepShell title="Set the start" subtitle="The feed should read like a run start time: obvious, quick, exact.">
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                {dateOptions.map((option, index) => (
                  <DateTile key={option.isoDate} active={dateIndex === index} day={option.day} label={option.label} onPress={() => setDateIndex(index)} />
                ))}
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.lg }}>
                {timeOptions.map((option) => (
                  <Chip key={option} active={time === option} label={option} mono onPress={() => setTime(option)} />
                ))}
              </View>
              <AvailabilityCard availability={availability} />
            </StepShell>
          ) : null}

          {stepIndex === 3 ? (
            <StepShell title="Match duration" subtitle="Keep it short for a quick four, or make room for a proper session.">
              <View style={{ gap: spacing.sm }}>
                {durationOptions.map((option) => (
                  <OptionRow
                    key={option}
                    active={durationMins === option}
                    title={`${option} minutes`}
                    detail={option === 60 ? 'Fast game' : option === 90 ? 'Most popular' : 'Long session'}
                    onPress={() => setDurationMins(option)}
                  />
                ))}
              </View>
              <AvailabilityCard availability={availability} />
            </StepShell>
          ) : null}

          {stepIndex === 4 ? (
            <StepShell title="Game level" subtitle="Use one calm level style. The feed can stay scan-friendly.">
              <View style={{ gap: spacing.sm }}>
                {skillOptions.map((option) => (
                  <OptionRow
                    key={option}
                    active={skill === option}
                    title={option}
                    detail={option === 'Beginner' ? 'Learning rallies' : option === 'Intermediate' ? 'Steady social pace' : option === 'Advanced' ? 'Competitive points' : 'High-intensity match'}
                    onPress={() => setSkill(option)}
                  />
                ))}
              </View>
            </StepShell>
          ) : null}

          {stepIndex === 5 ? (
            <StepShell title="Players needed" subtitle="Padel is social by default. Make the open spots impossible to miss.">
              <View style={{ backgroundColor: colors.card, borderRadius: 16, borderWidth: 1, borderColor: colors.line, padding: spacing.lg, ...shadows.card }}>
                <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '900', textTransform: 'uppercase' }}>Open spots</Text>
                <Text style={{ color: colors.ink, fontSize: 60, lineHeight: 66, fontWeight: '900', fontFamily: 'monospace' }}>{playersNeeded}</Text>
                <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg }}>
                  {[1, 2, 3].map((option) => (
                    <Pressable
                      key={option}
                      onPress={() => setPlayersNeeded(option)}
                      style={{
                        flex: 1,
                        height: 54,
                        borderRadius: 14,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: playersNeeded === option ? colors.courtBlue : colors.courtBlueSoft,
                        borderWidth: 1,
                        borderColor: playersNeeded === option ? colors.courtBlue : colors.courtBlueLine
                      }}
                    >
                      <Text style={{ color: playersNeeded === option ? colors.white : colors.courtBlueDark, fontWeight: '900', fontSize: 18 }}>{option}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            </StepShell>
          ) : null}

          {stepIndex === 6 ? (
            <StepShell title="Confirm the game" subtitle="Publishing now reserves an available court slot for this time.">
              <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.premium }}>
                <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
                <View style={{ padding: spacing.lg }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.lg }}>
                    <View>
                      <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>{selectedDate.day} / {selectedDate.label}</Text>
                      <Text style={{ color: colors.ink, fontSize: 42, lineHeight: 46, fontWeight: '900', fontFamily: 'monospace', marginTop: spacing.xs }}>
                        {time.replace(':', '\n')}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ color: colors.ink, fontSize: 22, lineHeight: 26, fontWeight: '900' }}>{selectedVenue.name}</Text>
                      <Text style={{ color: colors.muted, marginTop: 4, fontWeight: '800' }}>{selectedVenue.area} / {durationMins} min</Text>
                      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md }}>
                        <SmallPill label={skill} />
                        <SmallPill label={`${playersNeeded} open`} />
                        <SmallPill label={`฿${pricePerPlayer} pp`} />
                        <SmallPill label={availability.isLoading ? 'Checking courts' : `${availability.availableCourts}/${availability.totalCourts} courts free`} />
                      </View>
                    </View>
                  </View>
                </View>
              </View>
              <AvailabilityCard availability={availability} />
            </StepShell>
          ) : null}
        </View>
      </ScrollView>

      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: spacing.lg,
          paddingBottom: 28,
          backgroundColor: colors.card,
          borderTopWidth: 1,
          borderTopColor: colors.line,
          flexDirection: 'row',
          gap: spacing.sm
        }}
      >
        <Pressable
          onPress={goBack}
          disabled={stepIndex === 0}
          style={{
            width: 96,
            height: 52,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: stepIndex === 0 ? '#eef2f6' : colors.white,
            borderWidth: 1,
            borderColor: colors.line,
            opacity: stepIndex === 0 ? 0.55 : 1
          }}
        >
          <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '900' }}>Back</Text>
        </Pressable>
        <Pressable
          onPress={stepIndex === steps.length - 1 ? () => void publishGame() : goNext}
          disabled={cannotPublish}
          style={({ pressed }) => ({
            flex: 1,
            height: 52,
            borderRadius: 14,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.courtBlue,
            opacity: pressed || cannotPublish ? 0.72 : 1
          })}
        >
          <Text style={{ color: colors.white, fontSize: 15, fontWeight: '900' }}>{stepIndex === steps.length - 1 ? (isPublishing ? 'Publishing...' : availability.isFullyBooked ? 'No courts free' : 'Publish game') : 'Continue'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function StepShell({ children, subtitle, title }: { children: React.ReactNode; subtitle: string; title: string }) {
  return (
    <View>
      <Text style={{ color: colors.ink, fontSize: 27, lineHeight: 31, fontWeight: '900' }}>{title}</Text>
      <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: spacing.xs, marginBottom: spacing.lg }}>{subtitle}</Text>
      {children}
    </View>
  );
}

function AvailabilityCard({ availability }: { availability: ReturnType<typeof useCourtAvailability> }) {
  const status = availability.errorMessage
    ? 'Availability check unavailable'
    : availability.isLoading
      ? 'Checking availability'
      : availability.isFullyBooked
        ? 'No courts free'
        : `${availability.availableCourts} court${availability.availableCourts === 1 ? '' : 's'} free`;
  const detail = availability.errorMessage
    ? 'We will still check the slot when you publish.'
    : availability.isLoading
      ? 'Checking reserved court slots.'
      : availability.isFullyBooked
        ? 'Pick another time or duration for this venue.'
        : `${availability.reservedCourts.length} reserved / ${availability.totalCourts} total courts`;

  return (
    <View style={{ marginTop: spacing.lg, backgroundColor: availability.isFullyBooked ? '#fff2ec' : colors.courtBlueSoft, borderRadius: 16, borderWidth: 1, borderColor: availability.isFullyBooked ? colors.stravaOrange : colors.courtBlueLine, padding: spacing.lg }}>
      <Text style={{ color: availability.isFullyBooked ? colors.stravaOrange : colors.courtBlueDark, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>Court availability</Text>
      <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22, lineHeight: 26, marginTop: spacing.xs }}>{status}</Text>
      <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>{detail}</Text>
    </View>
  );
}

function OptionRow({ active, detail, onPress, title }: { active: boolean; detail: string; onPress: () => void; title: string }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: active ? colors.courtBlueSoft : colors.card,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: active ? colors.courtBlue : colors.line,
        padding: spacing.lg,
        opacity: pressed ? 0.78 : 1,
        ...shadows.card
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.ink, fontSize: 17, lineHeight: 21, fontWeight: '900' }}>{title}</Text>
          <Text style={{ color: colors.muted, fontSize: 13, fontWeight: '800', marginTop: 4 }}>{detail}</Text>
        </View>
        <View
          style={{
            width: 22,
            height: 22,
            borderRadius: 99,
            borderWidth: 2,
            borderColor: active ? colors.courtBlue : colors.line,
            backgroundColor: active ? colors.courtBlue : colors.white
          }}
        />
      </View>
    </Pressable>
  );
}

function DateTile({ active, day, label, onPress }: { active: boolean; day: string; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        minHeight: 94,
        borderRadius: 16,
        padding: spacing.md,
        backgroundColor: active ? colors.ink : colors.card,
        borderWidth: 1,
        borderColor: active ? colors.ink : colors.line,
        justifyContent: 'space-between'
      }}
    >
      <Text style={{ color: active ? colors.courtBlueLine : colors.muted, fontSize: 12, fontWeight: '900', fontFamily: 'monospace' }}>{day}</Text>
      <Text style={{ color: active ? colors.white : colors.ink, fontSize: 15, lineHeight: 18, fontWeight: '900' }}>{label}</Text>
    </Pressable>
  );
}

function Chip({ active, label, mono, onPress }: { active: boolean; label: string; mono?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={{
        paddingHorizontal: spacing.md,
        paddingVertical: 11,
        borderRadius: radius.pill,
        backgroundColor: active ? colors.courtBlue : colors.card,
        borderWidth: 1,
        borderColor: active ? colors.courtBlue : colors.line
      }}
    >
      <Text style={{ color: active ? colors.white : colors.ink, fontSize: 14, fontWeight: '900', fontFamily: mono ? 'monospace' : undefined }}>{label}</Text>
    </Pressable>
  );
}

function SmallPill({ label }: { label: string }) {
  return (
    <View style={{ borderRadius: radius.pill, backgroundColor: colors.courtBlueSoft, borderWidth: 1, borderColor: colors.courtBlueLine, paddingHorizontal: spacing.sm, paddingVertical: 7 }}>
      <Text style={{ color: colors.courtBlueDark, fontSize: 12, fontWeight: '900' }}>{label}</Text>
    </View>
  );
}

function CourtMark() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: -30,
        top: 30,
        width: 142,
        height: 112,
        borderRadius: 18,
        borderWidth: 1,
        borderColor: '#123b6e',
        opacity: 0.72,
        transform: [{ rotate: '-8deg' }]
      }}
    >
      <View style={{ position: 'absolute', left: 70, top: 0, bottom: 0, width: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 55, height: 1, backgroundColor: '#1f66b8' }} />
      <View style={{ position: 'absolute', left: 35, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
      <View style={{ position: 'absolute', right: 35, top: 0, bottom: 0, width: 1, backgroundColor: '#123b6e' }} />
    </View>
  );
}
