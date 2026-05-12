import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Game } from '@/src/data/games';
import { me, players } from '@/src/data/players';
import { Venue } from '@/src/data/venues';
import { useBackendChat } from '@/src/hooks/useBackendChat';
import { useToast } from '@/src/hooks/useToast';
import { useVenues } from '@/src/hooks/useVenues';
import { useGameStore } from '@/src/store/useGameStore';
import { colors, radius, shadows, spacing } from '@/src/styles/tokens';
import { getVenue, splitTime } from '@/src/utils/game';
import { isUuid } from '@/src/utils/id';

const quickReplies = ['Running 5 late', 'I can bring balls', 'See you there'];

type ChatMessage = {
  id?: string;
  from: string;
  text: string;
  meta: string;
};

function getPlayerInitials(playerId: string) {
  if (playerId === me.id) return me.initials;
  return players.find((player) => player.id === playerId)?.initials ?? playerId.slice(0, 2).toUpperCase();
}

function getPlayerName(playerId: string) {
  if (playerId === me.id) return me.name;
  return players.find((player) => player.id === playerId)?.name ?? 'Player';
}

export default function ChatScreen() {
  const { gameId } = useLocalSearchParams<{ gameId?: string }>();
  const { venues } = useVenues();
  const games = useGameStore((state) => state.games);
  const joinedGameIds = useGameStore((state) => state.joinedGameIds);
  const chatMessagesByGameId = useGameStore((state) => state.chatMessagesByGameId);
  const sendChatMessage = useGameStore((state) => state.sendChatMessage);
  const { showToast } = useToast();
  const [selectedGameId, setSelectedGameId] = useState<string | undefined>(games[0]?.id);

  const threads = useMemo(() => {
    const joinedOrActive = games.filter((game) =>
      isUuid(game.id)
        ? game.playerIds.includes('me') || joinedGameIds.includes(game.id)
        : game.playerIds.length >= 2 || joinedGameIds.includes(game.id)
    );
    return joinedOrActive.map((game) => ({
      game,
      venue: getVenue(game.venueId, venues),
      unread: game.playerIds.includes('me') ? 0 : Math.min(game.playerIds.length, 3)
    }));
  }, [games, joinedGameIds, venues]);

  useEffect(() => {
    if (gameId && threads.some((thread) => thread.game.id === gameId)) {
      setSelectedGameId(gameId);
      return;
    }

    if (!selectedGameId && threads[0]?.game.id) {
      setSelectedGameId(threads[0].game.id);
    }
  }, [gameId, selectedGameId, threads]);

  const selectedThread = threads.find((thread) => thread.game.id === selectedGameId) ?? threads[0];
  const backendChat = useBackendChat(selectedThread?.game.id);
  const selectedMessages = useMemo(() => {
    if (!selectedThread) return [];
    if (backendChat.isBackendGame) return backendChat.messages;
    return [...buildBaseMessages(selectedThread.game, selectedThread.venue), ...(chatMessagesByGameId[selectedThread.game.id] ?? [])];
  }, [backendChat.isBackendGame, backendChat.messages, chatMessagesByGameId, selectedThread]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.cream }} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <View style={{ backgroundColor: colors.ink, paddingHorizontal: spacing.lg, paddingTop: spacing.xxl, paddingBottom: spacing.xl, overflow: 'hidden' }}>
        <CourtMark />
        <Text style={{ color: colors.courtBlueLine, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>Match chat</Text>
        <Text style={{ color: colors.white, fontWeight: '900', fontSize: 35, lineHeight: 38, marginTop: spacing.xs }}>Coordinate fast.</Text>
        <Text style={{ color: '#aeb9c7', fontWeight: '800', lineHeight: 20, marginTop: spacing.sm }}>
          Message your players, share updates, and keep match plans in one place.
        </Text>

        <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl }}>
          <HeaderStat label="Threads" value={threads.length} />
          <HeaderStat label="Unread" value={threads.reduce((total, thread) => total + thread.unread, 0)} />
          <HeaderStat label="Quick replies" value={quickReplies.length} />
        </View>
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 22 }}>Game threads</Text>
          <Text style={{ color: colors.courtBlue, fontWeight: '900', fontSize: 12, textTransform: 'uppercase' }}>{threads.length} active</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingRight: spacing.lg }}>
          {threads.map((thread) => {
            const active = selectedThread?.game.id === thread.game.id;
            const time = splitTime(thread.game.time);

            return (
              <Pressable
                key={thread.game.id}
                onPress={() => setSelectedGameId(thread.game.id)}
                style={{
                  width: 188,
                  borderRadius: 18,
                  borderWidth: 1,
                  borderColor: active ? colors.courtBlue : colors.line,
                  backgroundColor: active ? colors.courtBlueSoft : colors.card,
                  overflow: 'hidden',
                  ...shadows.card
                }}
              >
                <View style={{ height: 5, backgroundColor: active ? colors.courtBlue : '#7f8da3' }} />
                <View style={{ padding: spacing.md }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm }}>
                    <View>
                      <Text style={{ color: colors.stravaOrange, fontWeight: '900', fontSize: 10 }}>{thread.game.dateLabel}</Text>
                      <Text style={{ color: colors.ink, fontFamily: 'monospace', fontWeight: '900', fontSize: 27, lineHeight: 29, marginTop: 2 }}>
                      {time.hour}:{time.minute}
                      </Text>
                    </View>
                    {thread.unread ? (
                      <View style={{ minWidth: 24, height: 24, borderRadius: 99, backgroundColor: colors.courtBlue, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 7 }}>
                        <Text style={{ color: colors.white, fontWeight: '900', fontSize: 11 }}>{thread.unread}</Text>
                      </View>
                    ) : null}
                  </View>
                  <Text numberOfLines={1} style={{ color: colors.ink, fontWeight: '900', marginTop: spacing.sm }}>{thread.venue?.name}</Text>
                  <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 12, marginTop: 3 }}>{thread.game.playerIds.length}/{thread.game.maxPlayers} players</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {selectedThread ? (
          <ThreadPanel
            game={selectedThread.game}
            isBackendThread={backendChat.isBackendGame}
            isLoading={backendChat.isLoading}
            messages={selectedMessages}
            errorMessage={backendChat.errorMessage}
            venue={selectedThread.venue}
            onSendMessage={async (message) => {
              try {
                if (backendChat.isBackendGame) {
                  await backendChat.sendMessage(message);
                  showToast('Message sent');
                  return;
                }

                sendChatMessage(selectedThread.game.id, {
                  from: 'me',
                  text: message,
                  meta: 'Just now'
                });
                showToast('Message sent');
              } catch (error) {
                showToast(error instanceof Error ? error.message : 'Could not send message');
              }
            }}
          />
        ) : (
          <View style={{ backgroundColor: colors.card, borderRadius: 18, borderWidth: 1, borderColor: colors.line, padding: spacing.lg }}>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 18 }}>No active threads</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', lineHeight: 19, marginTop: 4 }}>Join or host a game to create a match chat.</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

function ThreadPanel({
  errorMessage,
  game,
  isBackendThread,
  isLoading,
  messages,
  onSendMessage,
  venue
}: {
  errorMessage?: string | null;
  game: Game;
  isBackendThread: boolean;
  isLoading: boolean;
  messages: ChatMessage[];
  onSendMessage: (message: string) => Promise<void> | void;
  venue?: Venue;
}) {
  const [draftMessage, setDraftMessage] = useState('');
  const trimmedMessage = draftMessage.trim();

  const sendDraft = async (message: string) => {
    const nextMessage = message.trim();
    if (!nextMessage) return;

    await onSendMessage(nextMessage);
    setDraftMessage('');
  };

  return (
    <View style={{ backgroundColor: colors.card, borderRadius: 20, borderWidth: 1, borderColor: colors.line, overflow: 'hidden', ...shadows.card }}>
      <View style={{ height: 5, backgroundColor: colors.courtBlue }} />
      <View style={{ padding: spacing.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.muted, fontSize: 11, fontWeight: '900', textTransform: 'uppercase' }}>{game.dateLabel} / {game.time}</Text>
            <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 21, lineHeight: 25, marginTop: 3 }}>{venue?.name}</Text>
            <Text style={{ color: colors.muted, fontWeight: '800', marginTop: 4 }}>{game.skill} / {game.durationMins} min / {isBackendThread ? 'Live match chat' : 'Match chat'}</Text>
          </View>
          <AvatarStack playerIds={game.playerIds} />
        </View>

        {errorMessage ? (
          <View style={{ marginTop: spacing.lg, borderRadius: 14, backgroundColor: colors.courtBlueSoft, borderWidth: 1, borderColor: colors.courtBlueLine, padding: spacing.md }}>
            <Text style={{ color: colors.courtBlueDark, fontWeight: '800' }}>{errorMessage}</Text>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm, marginTop: spacing.lg }}>
          {isLoading ? <Text style={{ color: colors.muted, fontWeight: '800' }}>Loading messages...</Text> : null}
          {!isLoading && messages.length === 0 ? <Text style={{ color: colors.muted, fontWeight: '800' }}>No messages yet. Send the first match update.</Text> : null}
          {messages.map((message, index) => {
            const mine = message.from === 'me';
            return (
              <View key={message.id ?? `${message.from}-${index}`} style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
                <View
                  style={{
                    maxWidth: '86%',
                    borderRadius: 16,
                    backgroundColor: mine ? colors.courtBlue : colors.courtBlueSoft,
                    borderWidth: mine ? 0 : 1,
                    borderColor: colors.courtBlueLine,
                    padding: spacing.md
                  }}
                >
                  <Text style={{ color: mine ? colors.white : colors.ink, fontWeight: '800', lineHeight: 19 }}>{message.text}</Text>
                </View>
                <Text style={{ color: colors.muted, fontWeight: '800', fontSize: 10, marginTop: 4 }}>{mine ? message.meta : `${getPlayerName(message.from)} / ${message.meta}`}</Text>
              </View>
            );
          })}
        </View>

        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16, marginTop: spacing.xl }}>Quick replies</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm }}>
          {quickReplies.map((reply) => (
            <Pressable
              key={reply}
              onPress={() => void sendDraft(reply)}
              style={({ pressed }) => ({
                borderRadius: radius.pill,
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.courtBlueLine,
                paddingHorizontal: spacing.md,
                paddingVertical: 10,
                opacity: pressed ? 0.78 : 1
              })}
            >
              <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 12 }}>{reply}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ marginTop: spacing.lg, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: '#f8fbff', padding: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
            <TextInput
              value={draftMessage}
              onChangeText={setDraftMessage}
              placeholder="Message the players"
              placeholderTextColor="#7f8da3"
              multiline
              returnKeyType="send"
              onSubmitEditing={() => void sendDraft(draftMessage)}
              style={{
                flex: 1,
                minHeight: 44,
                maxHeight: 112,
                borderRadius: 15,
                backgroundColor: colors.white,
                borderWidth: 1,
                borderColor: colors.line,
                paddingHorizontal: spacing.md,
                paddingTop: 12,
                paddingBottom: 12,
                color: colors.ink,
                fontWeight: '800',
                fontSize: 14,
                lineHeight: 19
              }}
            />
            <Pressable
              disabled={!trimmedMessage}
              onPress={() => void sendDraft(draftMessage)}
              style={({ pressed }) => ({
                height: 44,
                minWidth: 68,
                borderRadius: radius.pill,
                backgroundColor: trimmedMessage ? colors.courtBlue : '#9aa6b5',
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: spacing.md,
                opacity: pressed ? 0.78 : 1
              })}
            >
              <Text style={{ color: colors.white, fontWeight: '900', fontSize: 12 }}>Send</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

function AvatarStack({ playerIds }: { playerIds: string[] }) {
  return (
    <View style={{ width: 72, height: 34 }}>
      {playerIds.slice(0, 3).map((playerId, index) => (
        <View
          key={playerId}
          style={{
            position: 'absolute',
            left: index * 20,
            width: 34,
            height: 34,
            borderRadius: 99,
            backgroundColor: index === 0 ? colors.ink : colors.courtBlueDark,
            borderWidth: 2,
            borderColor: colors.card,
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Text style={{ color: colors.white, fontWeight: '900', fontSize: 10 }}>{getPlayerInitials(playerId)}</Text>
        </View>
      ))}
    </View>
  );
}

function HeaderStat({ label, value }: { label: string; value: number | string }) {
  return (
    <View style={{ flex: 1, borderRadius: 14, backgroundColor: '#0b1118', borderWidth: 1, borderColor: '#1d3148', padding: spacing.md }}>
      <Text style={{ color: colors.white, fontFamily: 'monospace', fontWeight: '900', fontSize: 19 }}>{value}</Text>
      <Text style={{ color: '#9eacba', fontWeight: '900', fontSize: 10, textTransform: 'uppercase', marginTop: 3 }}>{label}</Text>
    </View>
  );
}

function buildBaseMessages(game: Game, venue?: Venue): ChatMessage[] {
  return [
    { from: game.hostId, text: `Court is confirmed at ${venue?.name}.`, meta: 'Host / 12:04' },
    { from: game.playerIds[1] ?? game.hostId, text: 'Perfect. I can get there 10 mins early.', meta: '12:18' },
    { from: 'me', text: game.playerIds.includes('me') ? 'I am in. See you there.' : 'Watching this game for now.', meta: 'You / earlier' }
  ];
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
