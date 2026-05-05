import { apiFetch } from "./fetcher";
import type { PlayerData } from "../types/player";

export interface AuthResponse {
  accessToken: string;
  player: PlayerData;
}

export function register(nickname: string, pin: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/api/auth/register", {
    method: "POST",
    body: { nickname, pin },
  });
}

export function login(nickname: string, pin: string): Promise<AuthResponse> {
  return apiFetch<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: { nickname, pin },
  });
}

export function getMe(): Promise<{ id: string; nickname: string }> {
  return apiFetch("/api/auth/me", { auth: true });
}
