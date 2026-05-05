export const VENUE_TABLE = "venue";

export const VENUE_FIELDS = {
  name: {
    type: "string" as const,
    maxLength: 100,
    required: true,
    label: "예식장 이름",
  },
  address: {
    type: "string" as const,
    maxLength: 200,
    label: "주소",
  },
  lat: {
    type: "float" as const,
    label: "위도 (지도 표시용)",
  },
  lng: {
    type: "float" as const,
    label: "경도 (지도 표시용)",
  },
  parkingInfo: {
    type: "string" as const,
    maxLength: 500,
    label: "주차 안내",
  },
  wedding: {
    type: "relationship" as const,
    ref: "Wedding.venue",
    label: "연결된 결혼식",
  },
  createdAt: {
    type: "timestamp" as const,
    defaultNow: true,
    label: "등록일",
  },
  updatedAt: {
    type: "timestamp" as const,
    defaultNow: true,
    label: "수정일",
  },
};
