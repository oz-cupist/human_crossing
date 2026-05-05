-- Wedding 테이블을 진짜 싱글톤으로 강제: id는 항상 'main'
-- 사전 정리: id != 'main' 인 잘못된 row가 있으면 마이그레이션이 실패하므로
-- 운영자가 수동으로 cleanup 하도록 가드만 둔다 (자동 DELETE 하지 않음).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "wedding" WHERE id <> 'main') THEN
    RAISE EXCEPTION 'wedding 테이블에 id != ''main'' row가 존재합니다. 수동으로 정리 후 다시 마이그레이션 하세요.';
  END IF;
END$$;

ALTER TABLE "wedding"
  ADD CONSTRAINT "wedding_singleton_check" CHECK (id = 'main');
