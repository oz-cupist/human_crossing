-- 업로드된 파일 메타데이터 추적용 Asset 테이블

CREATE TABLE "asset" (
  "id"           TEXT NOT NULL,
  "url"          TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "contentType"  TEXT NOT NULL,
  "size"         INTEGER NOT NULL,
  "createdAt"    TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "asset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "asset_url_key" ON "asset"("url");

-- AdminUser.createdAt도 timestamptz로 통일 (앞선 admin_user 마이그레이션은 일반 timestamp로 만들었음)
ALTER TABLE "admin_user"
  ALTER COLUMN "createdAt" TYPE TIMESTAMPTZ(3) USING "createdAt" AT TIME ZONE 'UTC';
