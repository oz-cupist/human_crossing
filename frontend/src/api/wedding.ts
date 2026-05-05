import { apiFetch } from "./fetcher";
import type { WeddingInfo } from "../types/wedding";

export function getWedding(): Promise<WeddingInfo> {
  return apiFetch<WeddingInfo>("/api/wedding");
}
