export interface WeddingPhoto {
  url: string;
  caption: string | null;
}

export interface Venue {
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  parkingInfo: string | null;
}

export interface WeddingAccount {
  id: string;
  side: "groom" | "bride";
  role: string;
  bank: string;
  accountNumber: string;
  holder: string;
  kakaopayUrl: string | null;
}

export interface WeddingInfo {
  groomName: string | null;
  brideName: string | null;
  weddingDate: string | null;
  /** IANA timezone (e.g. "Asia/Seoul") — weddingDate를 표시할 기준 zone. */
  timezone: string;
  venue: Venue | null;
  heroImageUrl: string | null;
  gallery: WeddingPhoto[];
  groomMessage: string | null;
  brideMessage: string | null;
  accounts: WeddingAccount[];
}
