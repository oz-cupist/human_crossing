import { apiFetch } from "./fetcher";
import type { GuestbookEntry } from "../types/guestbook";

export function getGuestbook(): Promise<GuestbookEntry[]> {
  return apiFetch<GuestbookEntry[]>("/api/guestbook");
}

export function createGuestbook(content: string): Promise<GuestbookEntry> {
  return apiFetch<GuestbookEntry>("/api/guestbook", {
    method: "POST",
    body: { content },
    auth: true,
  });
}

export function updateGuestbook(
  id: string,
  content: string,
): Promise<GuestbookEntry> {
  return apiFetch<GuestbookEntry>(`/api/guestbook/${id}`, {
    method: "PATCH",
    body: { content },
    auth: true,
  });
}

export function deleteGuestbook(id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/api/guestbook/${id}`, {
    method: "DELETE",
    auth: true,
  });
}
