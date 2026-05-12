import { create } from 'zustand';
import { Game, games as seedGames, pastGames as seedPastGames } from '@/src/data/games';
import { isUuid } from '@/src/utils/id';

type ChatMessage = {
  from: string;
  text: string;
  meta: string;
};

type GameStore = {
  games: Game[];
  pastGames: Game[];
  joinedGameIds: string[];
  scores: Record<string, string>;
  reminders: Record<string, boolean>;
  checkedInGameIds: string[];
  confirmedSplitGameIds: Record<string, boolean>;
  chatMessagesByGameId: Record<string, ChatMessage[]>;
  joinGame: (gameId: string) => void;
  addGame: (game: Game) => void;
  setBackendGames: (games: Game[]) => void;
  setBackendPastGames: (games: Game[]) => void;
  setBackendScores: (scores: Record<string, string>) => void;
  setBackendCheckIns: (gameIds: string[]) => void;
  saveScore: (gameId: string, score: string) => void;
  setReminder: (gameId: string, enabled?: boolean) => void;
  setCheckIn: (gameId: string, enabled: boolean) => void;
  toggleCheckIn: (gameId: string) => void;
  completeGame: (gameId: string) => void;
  cancelGame: (gameId: string) => void;
  confirmSplit: (gameId: string) => void;
  sendChatMessage: (gameId: string, message: ChatMessage) => void;
};

export const useGameStore = create<GameStore>((set) => ({
  games: seedGames,
  pastGames: seedPastGames,
  joinedGameIds: [],
  scores: {},
  reminders: {},
  checkedInGameIds: [],
  confirmedSplitGameIds: {},
  chatMessagesByGameId: {},
  joinGame: (gameId) =>
    set((state) => ({
      joinedGameIds: state.joinedGameIds.includes(gameId)
        ? state.joinedGameIds
        : [...state.joinedGameIds, gameId],
      games: state.games.map((game) =>
        game.id === gameId && !game.playerIds.includes('me')
          ? { ...game, playerIds: [...game.playerIds, 'me'], status: game.playerIds.length + 1 >= game.maxPlayers ? 'full' : 'open' }
          : game
      )
    })),
  addGame: (game) => set((state) => ({ games: [game, ...state.games] })),
  setBackendGames: (backendGames) =>
    set((state) => {
      const backendIds = new Set(backendGames.map((game) => game.id));
      const localGames = state.games.filter((game) => !backendIds.has(game.id) && !isUuid(game.id));

      return {
        games: [...backendGames, ...localGames]
      };
    }),
  setBackendPastGames: (backendPastGames) =>
    set((state) => {
      const backendIds = new Set(backendPastGames.map((game) => game.id));
      const localPastGames = state.pastGames.filter((game) => !backendIds.has(game.id) && !isUuid(game.id));

      return {
        pastGames: [...backendPastGames, ...localPastGames]
      };
    }),
  setBackendScores: (backendScores) => set((state) => ({ scores: { ...state.scores, ...backendScores } })),
  setBackendCheckIns: (backendGameIds) =>
    set((state) => ({
      checkedInGameIds: [
        ...state.checkedInGameIds.filter((gameId) => !isUuid(gameId)),
        ...backendGameIds
      ]
    })),
  saveScore: (gameId, score) => set((state) => ({ scores: { ...state.scores, [gameId]: score } })),
  setReminder: (gameId, enabled = true) =>
    set((state) => ({
      reminders: {
        ...state.reminders,
        [gameId]: enabled
      }
    })),
  setCheckIn: (gameId, enabled) =>
    set((state) => ({
      checkedInGameIds: enabled
        ? state.checkedInGameIds.includes(gameId)
          ? state.checkedInGameIds
          : [...state.checkedInGameIds, gameId]
        : state.checkedInGameIds.filter((item) => item !== gameId)
    })),
  toggleCheckIn: (gameId) =>
    set((state) => ({
      checkedInGameIds: state.checkedInGameIds.includes(gameId)
        ? state.checkedInGameIds.filter((item) => item !== gameId)
        : [...state.checkedInGameIds, gameId]
    })),
  completeGame: (gameId) =>
    set((state) => {
      const game = state.games.find((item) => item.id === gameId);
      if (!game) return state;

      return {
        games: state.games.filter((item) => item.id !== gameId),
        pastGames: [{ ...game, status: 'completed' }, ...state.pastGames.filter((item) => item.id !== gameId)]
      };
    }),
  cancelGame: (gameId) =>
    set((state) => ({
      games: state.games.filter((game) => game.id !== gameId),
      pastGames: state.pastGames.filter((game) => game.id !== gameId)
    })),
  confirmSplit: (gameId) =>
    set((state) => ({
      confirmedSplitGameIds: {
        ...state.confirmedSplitGameIds,
        [gameId]: true
      }
    })),
  sendChatMessage: (gameId, message) =>
    set((state) => ({
      chatMessagesByGameId: {
        ...state.chatMessagesByGameId,
        [gameId]: [...(state.chatMessagesByGameId[gameId] ?? []), message]
      }
    }))
}));
