import { useState, useCallback, useEffect, type ReactNode } from "react";
import {
  register as apiRegister,
  login as apiLogin,
  getMe,
} from "../api/auth";
import { updatePlayerNickname, deletePlayer } from "../api/player";
import {
  getStoredToken,
  setStoredToken,
  onTokenChange,
} from "../api/fetcher";
import { GameContext } from "./game-context";
import type { PlayerData } from "../types/player";

export function GameProvider({ children }: { children: ReactNode }) {
  const [player, setPlayer] = useState<PlayerData | null>(null);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setIsBootstrapping(false);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const me = await getMe();
        if (cancelled) return;
        setPlayer({
          id: me.id,
          nickname: me.nickname,
          joinedAt: new Date().toISOString(),
          lastPosition: { x: 0, y: 0, z: 0 },
        });
        setIsGameStarted(true);
      } catch {
        setStoredToken(null);
      } finally {
        if (!cancelled) setIsBootstrapping(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    return onTokenChange((token) => {
      if (!token) {
        setPlayer(null);
        setIsGameStarted(false);
      }
    }) as unknown as () => void;
  }, []);

  const register = useCallback(async (nickname: string, pin: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiRegister(nickname, pin);
      setStoredToken(res.accessToken);
      setPlayer(res.player);
      setIsGameStarted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "알 수 없는 에러가 발생했습니다.",
      );
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (nickname: string, pin: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiLogin(nickname, pin);
      setStoredToken(res.accessToken);
      setPlayer(res.player);
      setIsGameStarted(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "알 수 없는 에러가 발생했습니다.",
      );
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateNickname = useCallback(
    async (nickname: string) => {
      if (!player) return;
      const updated = await updatePlayerNickname(player.id, nickname);
      setPlayer(updated);
    },
    [player],
  );

  const deleteAccount = useCallback(async () => {
    if (!player) return;
    await deletePlayer(player.id);
    setStoredToken(null);
    setPlayer(null);
    setIsGameStarted(false);
  }, [player]);

  const logout = useCallback(() => {
    setStoredToken(null);
    setPlayer(null);
    setIsGameStarted(false);
    setError(null);
  }, []);

  return (
    <GameContext.Provider
      value={{
        player,
        isGameStarted,
        isBootstrapping,
        isLoading,
        error,
        register,
        login,
        updateNickname,
        deleteAccount,
        logout,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}
