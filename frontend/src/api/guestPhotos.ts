import { apiFetch, getStoredToken, setStoredToken } from "./fetcher";
import type { GuestPhoto } from "../types/guestPhoto";

const API_BASE = import.meta.env.VITE_API_URL || "";

export function listGuestPhotos(): Promise<GuestPhoto[]> {
  return apiFetch<GuestPhoto[]>("/api/guest-photos");
}

export async function uploadGuestPhoto(
  file: File,
  caption?: string,
): Promise<GuestPhoto> {
  const token = getStoredToken();
  if (!token) throw new Error("로그인이 필요합니다.");

  const form = new FormData();
  form.append("file", file);
  if (caption?.trim()) form.append("caption", caption.trim());

  const res = await fetch(`${API_BASE}/api/guest-photos`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  if (res.status === 401) {
    setStoredToken(null);
    throw new Error("로그인이 만료되었습니다. 다시 로그인해주세요.");
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "업로드에 실패했습니다.");
  }
  return res.json();
}

export function deleteGuestPhoto(id: string): Promise<{ ok: true }> {
  return apiFetch(`/api/guest-photos/${id}`, { method: "DELETE", auth: true });
}
