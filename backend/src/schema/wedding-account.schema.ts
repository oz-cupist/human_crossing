export const WEDDING_ACCOUNT_TABLE = "wedding_account";

export const WEDDING_ACCOUNT_FIELDS = {
  weddingId: {
    type: "string" as const,
    required: true,
    label: "결혼식 ID (보통 'main')",
  },
  side: {
    type: "string" as const,
    required: true,
    maxLength: 16,
    label: "측 ('groom' 또는 'bride')",
  },
  role: {
    type: "string" as const,
    required: true,
    maxLength: 30,
    label: "역할 (예: 본인 / 아버지 / 어머니)",
  },
  bank: {
    type: "string" as const,
    required: true,
    maxLength: 40,
    label: "은행명",
  },
  accountNumber: {
    type: "string" as const,
    required: true,
    maxLength: 40,
    label: "계좌번호",
  },
  holder: {
    type: "string" as const,
    required: true,
    maxLength: 30,
    label: "예금주",
  },
  kakaopayUrl: {
    type: "string" as const,
    maxLength: 300,
    label: "카카오페이 송금 URL (선택)",
  },
  sortOrder: {
    type: "integer" as const,
    default: 0,
    label: "정렬 순서",
  },
  createdAt: {
    type: "timestamp" as const,
    defaultNow: true,
    label: "등록일",
  },
};
