import { createContext } from "react";
import type { PlayerData } from "../types/player";

export interface GameContextValue {
  player: PlayerData | null;
  isGameStarted: boolean;
  isBootstrapping: boolean;
  isLoading: boolean;
  error: string | null;
  register: (nickname: string, pin: string) => Promise<void>;
  login: (nickname: string, pin: string) => Promise<void>;
  updateNickname: (nickname: string) => Promise<void>;
  deleteAccount: () => Promise<void>;
  logout: () => void;
}

export const GameContext = createContext<GameContextValue | null>(null);
