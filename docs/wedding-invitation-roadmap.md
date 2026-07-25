# 모바일 청첩장 — 향후 개발 로드맵

> 이미 구현된 기능 위에 이어서 개발할 항목들을 정리한 문서입니다.
> 각 항목은 **독립적으로** 착수 가능하도록 필요한 데이터/API/프론트 작업을 함께 적어두었습니다.

---

## ✅ 현재까지 구현된 것 (기준선)

청첩장은 `/` 경로의 `InvitationScreen`에서 세로 스크롤 형태로 제공되며, 아래 섹션이 완성되어 있습니다.

- **Hero** — 배경 사진 · 신랑&신부 이름 · 예식 일시
- **D-Day 카운트다운** (`DDayBanner`) — 예식 후 자동 숨김
- **인사말** — 신랑/신부 메시지
- **예식 정보** — 일시/장소/주소/주차 + 카카오맵 링크
- **갤러리** + **라이트박스** (`Lightbox`) — 스와이프/화살표/ESC
- **마음 전하실 곳** (`AccountSection`) — 신랑측/신부측 탭 · 계좌 복사 · 카카오페이 링크
- **방명록** (`GuestbookPanel`) — 비로그인 읽기전용, 로그인 시 작성/수정/삭제
- **하객 사진** (`GuestPhotosSection`) — JWT 업로드 · 본인 사진 삭제
- **Our Story 캐러셀** (`CoupleCarousel`)
- **공유** (`ShareButton`) — 카카오 → Web Share → 클립보드 폴백 + OG 메타
- **웨딩홀 아케이드** (`/world`, `GatherWorldScreen`) — 게더타운 스타일 픽셀 미니게임
  (인트로→닉네임→아바타→플레이, 탭 이동·카메라 스크롤, 근접 상호작용 오브젝트:
  신랑신부 랜덤 대화·방명록·포토존(갤러리+하객사진)·마음 전하실 곳(계좌)·오시는 길)

**백엔드**: NestJS `wedding` / `guestbook` / `guest-photos` 모듈, Prisma 모델
(`Wedding`, `Venue`, `WeddingPhoto`, `WeddingAccount`, `GuestPhoto`), KeystoneJS 어드민.

---

## 🗺️ 우선순위 개요

| 우선순위 | 항목 | 난이도 | 백엔드 변경 |
| :---: | --- | :---: | :---: |
| P1 | 캘린더에 일정 추가 (.ics) | 낮음 | ❌ |
| P1 | 신랑·신부·혼주 연락처 | 낮음 | ✅ (모델 추가) |
| P1 | 지도 임베드 (카카오맵) | 중간 | ❌ (좌표 필드 기존재) |
| P2 | 참석 여부(RSVP) | 중간 | ✅ (모델 + API) |
| P2 | 오시는 길 상세 (대중교통/주차) | 낮음 | ✅ (필드 확장) |
| P3 | 배경음악(BGM) 토글 | 낮음 | ❌ |
| P3 | 방명록 페이지네이션/신고 | 중간 | ✅ |
| P3 | 화환·축의 안내 문구 | 낮음 | ✅ (필드 추가) |

---

## P1 — 바로 착수 가능

### 1. 캘린더에 일정 추가 (.ics)
- **개요**: 예식 일시를 Google/Apple 캘린더에 등록하는 버튼. 하객 이탈 방지에 효과적.
- **데이터**: 기존 `wedding.weddingDate`, `wedding.timezone`, `venue.name/address` 재사용 → **추가 없음**.
- **프론트**:
  - `lib/ics.ts` 신규 — `VEVENT` 문자열 생성 후 `Blob`(`text/calendar`)으로 다운로드.
  - iOS Safari는 `.ics` data URL, Android는 Google Calendar 템플릿 URL
    (`https://calendar.google.com/calendar/render?action=TEMPLATE&...`)로 분기.
  - "예식 정보" 섹션 하단에 `View on Map` 버튼과 동일 스타일의 CTA 추가.
- **작업량**: 반나절.

### 2. 신랑·신부·혼주 연락처
- **개요**: 전화/문자 바로가기 버튼. 현재 이름만 있고 연락 수단이 없음.
- **백엔드**:
  - `Wedding`에 필드 추가 또는 신규 모델 `WeddingContact { id, weddingId, side, role, name, phone, sortOrder }`.
    (`WeddingAccount`와 구조가 거의 같으므로 스키마 패턴 그대로 복제)
  - 마이그레이션 + `wedding.service`의 `getWedding`에 `contacts` 포함, `WeddingDto` 확장.
  - Keystone 어드민에 `WeddingContact` 리스트 등록.
- **프론트**:
  - `types/wedding.ts`에 `contacts` 추가.
  - "연락하기" 섹션 — 신랑측/신부측 그룹, `tel:`/`sms:` 링크 버튼.
- **작업량**: 1일.

### 3. 지도 임베드 (카카오맵)
- **개요**: 현재는 카카오맵 **링크**만. 실제 지도를 인라인으로 노출.
- **데이터**: `venue.lat` / `venue.lng` 필드가 **이미 스키마에 존재** → 값만 채우면 됨.
- **프론트**:
  - 카카오맵 JS SDK 로드(`ShareButton`이 이미 Kakao SDK 폴백 로직 보유 → 참고).
  - `KakaoMap` 컴포넌트 — `lat/lng`로 지도 + 마커 렌더, 없으면 기존 주소 텍스트 폴백.
  - 신규 env: `VITE_KAKAO_MAP_KEY` (JS 앱 키).
- **작업량**: 1일.

---

## P2 — 다음 단계

### 4. 참석 여부(RSVP)
- **개요**: 하객이 참석/불참, 인원수, 식사 여부를 응답.
- **백엔드**:
  - 신규 모델 `Rsvp { id, weddingId, playerId?, name, side, attending, headcount, mealOption?, message?, createdAt }`.
  - API: `POST /api/wedding/rsvp`(작성), `GET /api/wedding/rsvp/summary`(집계, 어드민용).
  - 로그인 없이도 제출 가능하게 하려면 `playerId` nullable + 이름 필수.
- **프론트**: 폼 섹션(참석/불참 토글, 인원 stepper, 식사 여부). 제출 후 감사 상태 표시.
- **어드민**: Keystone에 `Rsvp` 리스트(읽기/집계).
- **작업량**: 2일.

### 5. 오시는 길 상세
- **개요**: 지하철/버스/자가용/셔틀 안내를 구조화해 노출.
- **백엔드**: `Venue`에 `subwayInfo`, `busInfo`, `shuttleInfo` (nullable text) 필드 추가.
- **프론트**: "오시는 길" 섹션 아코디언(교통수단별 탭). 지도(#3)와 함께 배치 권장.
- **작업량**: 반나절 ~ 1일.

---

## P3 — 여유가 될 때

### 6. 배경음악(BGM) 토글
- **개요**: 진입 시 은은한 BGM, 우측 상단 뮤트 토글. 자동재생 정책 대응(첫 탭에서 재생).
- **데이터**: 음원 파일 `public/sounds/`에 추가. `wedding.bgmUrl` 필드(선택)로 어드민 교체 가능하게.
- **프론트**: `useBgm` 훅 — 사용자 제스처 후 `Audio` 재생, `localStorage`에 뮤트 상태 저장.
- **작업량**: 반나절.

### 7. 방명록 페이지네이션 / 신고
- **개요**: 글이 많아질 때 대비. 현재는 전체 목록. 부적절 글 신고/숨김.
- **백엔드**: `GET /api/guestbook`에 `cursor`/`limit` 파라미터, `Guestbook.hidden` 플래그 + 신고 카운트.
- **프론트**: 무한스크롤 or "더 보기", 신고 버튼.
- **작업량**: 1~2일.

### 8. 화환·축의 안내 문구
- **개요**: "화환은 정중히 사양합니다" 등 안내 문구를 어드민에서 편집.
- **백엔드**: `Wedding`에 `noticeText` 필드 추가.
- **프론트**: 인사말 하단 또는 계좌 섹션 상단에 노출.
- **작업량**: 반나절.

---

## 🎮 웨딩홀 게임(선택) 확장 아이디어

`GatherWorldScreen`(게더타운 스타일 2D)은 현재 이동 + 방명록/포토존/신랑신부 상호작용을 지원합니다. 추가로 고려할 만한 것:

- **인접 음성/텍스트 채팅** — 근처 하객과 대화 (Colyseus 메시지 확장)
- **이모지 리액션** — 스페이스로 하트/박수 이모지 띄우기
- **미니게임 존** — 부케 받기, 사진 퀴즈 등
- **맵 에디터/테마** — 어드민에서 맵 오브젝트 배치
- **캐릭터 커스터마이즈** — 접속 시 아바타 선택 UI

> 참고: 기존 3D 월드(`ThreeDWorldScreen` 등)는 라우팅에서 제외됐지만 파일은 보존되어 있어
> 필요 시 되돌리거나 참고할 수 있습니다.

---

## 참고 파일 위치

| 영역 | 경로 |
| --- | --- |
| 청첩장 화면 | `frontend/src/components/InvitationScreen.tsx` |
| 웨딩홀 게임 | `frontend/src/components/GatherWorldScreen.tsx` |
| 청첩장 타입 | `frontend/src/types/wedding.ts` |
| 청첩장 API 클라이언트 | `frontend/src/api/wedding.ts` |
| 백엔드 wedding 모듈 | `backend/src/wedding/` |
| DB 스키마 | `backend/prisma/schema.prisma` |
| 어드민 | `backend/admin/keystone.ts` |
