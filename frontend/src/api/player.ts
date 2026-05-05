import { apiFetch } from "./fetcher";
import type { PlayerData } from "../types/player";

export function getPlayers(): Promise<PlayerData[]> {
  return apiFetch<PlayerData[]>("/api/players");
}

export function getPlayerById(id: string): Promise<PlayerData> {
  return apiFetch<PlayerData>(`/api/players/${id}`);
}

export function updatePlayerNickname(
  id: string,
  nickname: string,
): Promise<PlayerData> {
  return apiFetch<PlayerData>(`/api/players/${id}`, {
    method: "PATCH",
    body: { nickname },
    auth: true,
  });
}

export function deletePlayer(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/api/players/${id}`, {
    method: "DELETE",
    auth: true,
  });
}
