-- Wedding.venueName/venueAddress를 Venue 테이블로 추출하고 FK로 참조.

CREATE TABLE "venue" (
  "id"          TEXT NOT NULL,
  "name"        TEXT NOT NULL,
  "address"     TEXT,
  "lat"         DOUBLE PRECISION,
  "lng"         DOUBLE PRECISION,
  "parkingInfo" TEXT,
  "createdAt"   TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt"   TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "venue_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "wedding" ADD COLUMN "venueId" TEXT;

-- 기존 venueName/venueAddress가 있던 row는 Venue로 옮기고 FK 연결.
INSERT INTO "venue" ("id", "name", "address")
SELECT
  gen_random_uuid()::text,
  COALESCE("venueName", '추후 안내'),
  "venueAddress"
FROM "wedding"
WHERE "venueName" IS NOT NULL OR "venueAddress" IS NOT NULL
RETURNING "id";

-- 위 INSERT의 RETURNING은 별도 row 매칭이 안 되므로,
-- wedding에 venue가 1개만 있다는 싱글톤 가정 하에 매칭.
UPDATE "wedding" w
SET "venueId" = v.id
FROM "venue" v
WHERE w.id = 'main'
  AND (w."venueName" IS NOT NULL OR w."venueAddress" IS NOT NULL);

ALTER TABLE "wedding"
  DROP COLUMN "venueName",
  DROP COLUMN "venueAddress",
  ADD CONSTRAINT "wedding_venueId_key" UNIQUE ("venueId"),
  ADD CONSTRAINT "wedding_venueId_fkey"
    FOREIGN KEY ("venueId") REFERENCES "venue"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
