export const WEDDING_TABLE = "wedding";

export const WEDDING_FIELDS = {
  groomName: {
    type: "string" as const,
    maxLength: 50,
    label: "신랑 이름",
  },
  brideName: {
    type: "string" as const,
    maxLength: 50,
    label: "신부 이름",
  },
  weddingDate: {
    type: "timestamp" as const,
    label: "결혼식 일시 (UTC 저장, 표시는 timezone 컬럼 기준)",
  },
  timezone: {
    type: "string" as const,
    maxLength: 64,
    label: "타임존 (IANA, 예: Asia/Seoul)",
  },
  venue: {
    type: "relationship" as const,
    ref: "Venue.wedding",
    label: "예식장 (Venue)",
  },
  heroImageUrl: {
    type: "string" as const,
    maxLength: 500,
    label: "메인 사진 URL",
  },
  groomMessage: {
    type: "string" as const,
    maxLength: 1000,
    label: "신랑측 인사말",
  },
  brideMessage: {
    type: "string" as const,
    maxLength: 1000,
    label: "신부측 인사말",
  },
  photos: {
    type: "relationship" as const,
    ref: "WeddingPhoto.wedding",
    many: true,
    label: "갤러리 사진",
  },
  updatedAt: {
    type: "timestamp" as const,
    defaultNow: true,
    label: "수정일",
  },
};

export const WEDDING_PHOTO_TABLE = "wedding_photo";

export const WEDDING_PHOTO_FIELDS = {
  wedding: {
    type: "relationship" as const,
    ref: "Wedding.photos",
    label: "결혼식",
  },
  url: {
    type: "string" as const,
    maxLength: 500,
    required: true,
    label: "사진 URL",
  },
  caption: {
    type: "string" as const,
    maxLength: 200,
    label: "캡션 (선택)",
  },
  sortOrder: {
    type: "integer" as const,
    default: 0,
    label: "정렬 순서 (작을수록 앞)",
  },
  createdAt: {
    type: "timestamp" as const,
    defaultNow: true,
    label: "등록일",
  },
};
