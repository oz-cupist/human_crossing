export const ASSET_TABLE = "asset";

export const ASSET_FIELDS = {
  url: {
    type: "string" as const,
    maxLength: 500,
    required: true,
    unique: true,
    label: "URL (업로드 시 자동 생성)",
  },
  originalName: {
    type: "string" as const,
    maxLength: 255,
    required: true,
    label: "원본 파일명",
  },
  contentType: {
    type: "string" as const,
    maxLength: 100,
    required: true,
    label: "MIME 타입",
  },
  size: {
    type: "integer" as const,
    label: "파일 크기 (bytes)",
  },
  createdAt: {
    type: "timestamp" as const,
    defaultNow: true,
    label: "업로드일",
  },
};
