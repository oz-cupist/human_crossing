-- DateTime 컬럼을 timestamp(3) → timestamptz(3)로 전환 + timezone 컬럼 추가.
-- 기존 timestamp(3) 값은 "서버 로컬 zone" 가정 없이 UTC로 해석된다 (Prisma 기본 동작과 일치).

ALTER TABLE "wedding"
  ALTER COLUMN "weddingDate" TYPE TIMESTAMPTZ(3) USING "weddingDate" AT TIME ZONE 'UTC',
  ALTER COLUMN "updatedAt"   TYPE TIMESTAMPTZ(3) USING "updatedAt"   AT TIME ZONE 'UTC',
  ADD COLUMN "timezone" TEXT NOT NULL DEFAULT 'Asia/Seoul';

ALTER TABLE "wedding_photo"
  ALTER COLUMN "createdAt" TYPE TIMESTAMPTZ(3) USING "createdAt" AT TIME ZONE 'UTC';
