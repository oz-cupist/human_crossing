export const GUEST_PHOTO_TABLE = "guest_photo";

export const GUEST_PHOTO_FIELDS = {
  uploaderId: {
    type: "string" as const,
    required: true,
    label: "업로더 Player ID",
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
  createdAt: {
    type: "timestamp" as const,
    defaultNow: true,
    label: "등록일",
  },
};
