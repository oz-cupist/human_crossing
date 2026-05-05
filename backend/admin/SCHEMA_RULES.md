# Keystone ↔ Prisma 스키마 충돌 방지 규칙

## 배경

이 프로젝트는 **두 시스템이 같은 Postgres DB**를 공유합니다:

- **Prisma** (`backend/prisma/schema.prisma` + `backend/prisma/migrations/`)
  - NestJS API + 어드민 양쪽이 사용하는 DB 스키마의 **단일 source of truth**.
- **Keystone admin** (`backend/admin/keystone.ts` + `backend/src/schema/*.schema.ts`)
  - GUI CRUD만 제공. **DB 스키마를 만지지 않는다**.

과거에 `keystone dev`가 자동 `prisma db push`로 DB를 자기 schema에 맞게 변형해
`add_player_bio` 같은 Prisma 마이그레이션이 사라지는 사고가 있었습니다.

## 강제 규칙

### 1. Keystone은 절대 DB schema를 push하지 않는다
`admin/package.json`의 dev 스크립트는 반드시 `--no-db-push` 플래그를 포함:
```json
"dev": "keystone dev --no-db-push"
```
`prod`는 `keystone start`만 사용 (자동 push 없음).

### 2. 스키마 변경은 Prisma에서 시작한다
새 컬럼/테이블이 필요하면:
1. `backend/prisma/schema.prisma` 수정
2. `npx prisma migrate dev --name <설명>` → 마이그레이션 파일 생성/적용
3. `backend/src/schema/*.schema.ts`에 동일한 필드 정의 추가 (Keystone GUI에 노출하려면)
4. `backend/admin/keystone.ts`의 list 등록 확인
5. `keystone dev --no-db-push` 재시작

순서를 거꾸로 하지 말 것 (Keystone 먼저 만지면 drift 발생).

### 3. Keystone 전용 테이블도 Prisma에서 정의
`AdminUser`, `Asset` 같은 어드민 전용 테이블도 `backend/prisma/schema.prisma`에 두고
Prisma 마이그레이션으로 만든다. Keystone은 그저 list 등록해서 GUI만 제공.

### 4. drift 의심 시 진단 명령
```bash
cd backend
npx prisma migrate status                  # 적용된/미적용 마이그레이션
npx prisma migrate diff \
  --from-schema-datamodel prisma/schema.prisma \
  --to-schema-datasource prisma/schema.prisma \
  --script                                 # schema.prisma vs 실제 DB 차이
```
diff가 비어 있으면 정합성 OK.
