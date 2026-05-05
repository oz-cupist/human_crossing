-- WeddingPhoto 테이블 신설 + 기존 gallerySerialized 데이터 이관 후 컬럼 제거

CREATE TABLE "wedding_photo" (
  "id"        TEXT NOT NULL,
  "weddingId" TEXT NOT NULL,
  "url"       TEXT NOT NULL,
  "caption"   TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "wedding_photo_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "wedding_photo_weddingId_fkey"
    FOREIGN KEY ("weddingId") REFERENCES "wedding"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "wedding_photo_weddingId_sortOrder_idx"
  ON "wedding_photo"("weddingId", "sortOrder");

-- 기존 gallerySerialized (newline 구분) 데이터를 row로 풀어 옮긴다.
INSERT INTO "wedding_photo" ("id", "weddingId", "url", "sortOrder")
SELECT
  gen_random_uuid()::text,
  w.id,
  trim(parts.url) AS url,
  parts.ord       AS sortOrder
FROM "wedding" w,
LATERAL (
  SELECT url, (row_number() OVER ()) - 1 AS ord
  FROM regexp_split_to_table(w."gallerySerialized", E'\n') AS url
) parts
WHERE w."gallerySerialized" IS NOT NULL
  AND length(trim(parts.url)) > 0;

ALTER TABLE "wedding" DROP COLUMN "gallerySerialized";
