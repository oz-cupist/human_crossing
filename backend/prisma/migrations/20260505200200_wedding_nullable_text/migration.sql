-- 빈 문자열 디폴트를 NULL로 전환: "미입력"과 "빈값"을 명확히 구분.
-- 1) DEFAULT 제거 + NOT NULL 해제
-- 2) 기존 빈 문자열('') 값은 NULL로 정규화

ALTER TABLE "wedding"
  ALTER COLUMN "groomName"    DROP DEFAULT,
  ALTER COLUMN "groomName"    DROP NOT NULL,
  ALTER COLUMN "brideName"    DROP DEFAULT,
  ALTER COLUMN "brideName"    DROP NOT NULL,
  ALTER COLUMN "venueName"    DROP DEFAULT,
  ALTER COLUMN "venueName"    DROP NOT NULL,
  ALTER COLUMN "venueAddress" DROP DEFAULT,
  ALTER COLUMN "venueAddress" DROP NOT NULL,
  ALTER COLUMN "heroImageUrl" DROP DEFAULT,
  ALTER COLUMN "heroImageUrl" DROP NOT NULL,
  ALTER COLUMN "groomMessage" DROP DEFAULT,
  ALTER COLUMN "groomMessage" DROP NOT NULL,
  ALTER COLUMN "brideMessage" DROP DEFAULT,
  ALTER COLUMN "brideMessage" DROP NOT NULL;

UPDATE "wedding" SET
  "groomName"    = NULLIF("groomName", ''),
  "brideName"    = NULLIF("brideName", ''),
  "venueName"    = NULLIF("venueName", ''),
  "venueAddress" = NULLIF("venueAddress", ''),
  "heroImageUrl" = NULLIF("heroImageUrl", ''),
  "groomMessage" = NULLIF("groomMessage", ''),
  "brideMessage" = NULLIF("brideMessage", '');
