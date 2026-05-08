import { create } from 'zustand';
import { Game, games as seedGames, pastGames as seedPastGames } from '@/src/data/games';

type GameStore = {
  games: Game[];
  pastGames: Game[];
  joinedGameIds: string[];
  joinGame: (gameId: string) => void;
  addGame: (game: Game) => void;
};

export const useGameStore = create<GameStore>((set) => ({
  games: seedGames,
  pastGames: seedPastGames,
  joinedGameIds: [],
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
  addGame: (game) => set((state) => ({ games: [game, ...state.games] }))
}));
