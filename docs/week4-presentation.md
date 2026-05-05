# 4회차: 회원가입 / 로그인 & 데모

> **프로젝트**: Human Crossing — 모바일 청첩장 + 3D 월드 멀티플레이
> **이번 회차 기술**: NestJS + bcryptjs + @nestjs/jwt + passport-jwt + Keystone 6
> **보너스**: 기존 화면을 모바일 청첩장 UI로 전환, 결혼식 정보 DB화

---

## 동작 화면

> 데모 시 캡처:
> 1. 회원가입 탭에서 닉네임/PIN 입력 → 청첩장 진입
> 2. 새로고침 후에도 토큰으로 자동 로그인 유지
> 3. 토큰 삭제 후 방명록 작성 시도 → 401
> 4. 우상단 토글 `일반 청첩장 / 3D 월드` 전환
> 5. Keystone 어드민에서 결혼식 정보 수정 → 청첩장 즉시 반영

---

## 미션 완료 체크리스트

- [x] **회원가입이 동작한다 (비밀번호 암호화)** — `bcrypt.hash(pin, 10)` 후 `players.pinHash`에 저장
- [x] **로그인이 동작한다 (JWT 토큰 발급)** — `bcrypt.compare` 통과 시 `accessToken` 반환 (만료 7일)
- [x] **인증 필요 API가 토큰 없이 호출하면 거부된다** — 보호 라우트는 `@UseGuards(JwtAuthGuard)`, 미첨부 시 401
- [x] **앱에서 회원가입/로그인 화면이 동작한다** — `AuthScreen.tsx`에 [로그인 | 회원가입] 탭 분리

**검증 e2e 30/30 통과** (`auth.e2e.spec.ts` 신규, `players`/`guestbook` 갱신)

---

## 새로 알게 된 것

### 1. JWT의 핵심은 "서버가 상태를 안 가진다"는 것

기존 join 통합 라우트는 매 요청마다 닉네임으로 DB 조회 + bcrypt 검증 → 비싸고, 클라이언트가 매번 PIN을 들고 있어야 했음. JWT는 로그인 한 번으로 발급된 서명된 토큰을 클라이언트가 들고 다니고, 서버는 토큰 검증만 하면 끝. 만료 시간(`exp`)이 박혀있어서 자동 로그아웃까지 공짜.

```typescript
// backend/src/auth/auth.service.ts
async login(nickname: string, pin: string) {
  const player = await this.prisma.player.findUnique({ where: { nickname } });
  if (!player?.pinHash || !(await bcrypt.compare(pin, player.pinHash))) {
    throw new UnauthorizedException("닉네임 또는 PIN이 올바르지 않습니다.");
  }
  return {
    accessToken: this.jwtService.sign({ sub: player.id }), // ← 핵심 1줄
    player: this.toPlayerDto(player),
  };
}
```

### 2. NestJS의 Guard + Strategy + Custom Decorator 조합

passport-jwt가 토큰 추출/검증을 담당하고, AuthGuard가 라우트를 막고, Custom Decorator가 검증된 사용자를 컨트롤러에 주입한다. **세 레이어가 분업**해서 컨트롤러는 `@CurrentUser() user: AuthUser`만 받으면 되니 깔끔.

```typescript
// 컨트롤러는 이렇게 단순해진다
@Post()
@UseGuards(JwtAuthGuard)
async create(@CurrentUser() user: AuthUser, @Body() dto: CreateGuestbookDto) {
  return this.guestbookService.create(user.id, dto.content); // ← 토큰의 sub에서 추출, body의 authorId는 신뢰하지 않음
}
```

### 3. "Body의 authorId를 믿지 말 것"

이전 코드는 클라가 `{ authorId, content }`를 보내면 그대로 신뢰했음. 즉 토큰만 있으면(아니, 토큰도 없이) 다른 사람 ID로 방명록 작성 가능. **인증된 정체성은 항상 토큰에서**, body는 데이터만. 이 원칙으로 DTO에서 `authorId` 필드를 제거.

---

## 막혔던 것 / 삽질한 것

### 1. `signOptions.expiresIn` 타입 에러

**뭘 하려고 했나**: `JWT_EXPIRES_IN=7d` 환경변수로 만료 시간을 받기.

**어디서 막혔나**:
```typescript
JwtModule.register({
  signOptions: { expiresIn: process.env.JWT_EXPIRES_IN || "7d" },
//                          ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ TS2322
// Type 'string' is not assignable to type 'number | StringValue | undefined'
});
```

`@nestjs/jwt`는 v11에서 `expiresIn`을 `${number}${"s"|"m"|"h"|"d"}` 같은 템플릿 리터럴 타입으로 좁혀버림. 일반 `string`은 안 받음.

**어떻게 해결했나**: 캐스팅으로 의도 명시.
```typescript
expiresIn: (process.env.JWT_EXPIRES_IN || "7d") as `${number}${"s"|"m"|"h"|"d"}`
```

**소요 시간**: 5분 (TS 에러가 친절해서 빨랐음)

### 2. 기존 `/players/join`을 어떻게 처리할지

**뭘 하려고 했나**: `register`/`login` 분리하면서 기존 통합 라우트를 어떻게 처리할지.

**고민**: 호환성을 위해 한 회차 더 두고 deprecate할까? 아니면 바로 제거?

**결론**: e2e 테스트가 그대로 신뢰성 있게 동작하는지 보고 싶었기 때문에, **바로 제거**하고 e2e 테스트도 함께 갱신. 각 e2e 테스트가 `beforeAll`에서 `/api/auth/register`로 토큰까지 받아두고, 보호 라우트 호출 시 `Authorization: Bearer ...` 헤더를 첨부. 결과적으로 e2e 30개 전부 한 번에 통과 — 미사용 코드 남기지 않고 깔끔.

### 3. 토큰 갱신/자동 로그아웃 흐름

**뭘 하려고 했나**: 새로고침 후에도 로그인 유지하되, 토큰이 만료/위조되면 자연스럽게 로그아웃.

**어디서 막혔나**: 401이 발생했을 때 모든 호출처에서 일일이 처리하면 코드가 더러워짐.

**어떻게 해결했나**: 공용 `apiFetch` 래퍼 한 곳에서 401을 가로채서 토큰을 지우고 listener에 알림. `GameContext`가 그 알림을 듣고 `player`/`isGameStarted`를 리셋. 호출처는 그냥 `try/catch`만.

```typescript
// frontend/src/api/fetcher.ts
async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    setStoredToken(null);
    notifyTokenChange(null);   // ← 모든 구독자 알림
  }
  // ...
}
```

---

## 코드 / 쿼리 메모

### Prisma: Wedding 싱글턴 모델

결혼식 정보는 한 행만 존재하는 싱글턴이라 별도 PK 대신 고정 ID `"main"`로 처리.

```prisma
model Wedding {
  id           String   @id @default("main")
  groomName    String   @default("")
  brideName    String   @default("")
  weddingDate  DateTime?
  venueName    String   @default("")
  venueAddress String   @default("")
  // ...
  @@map("wedding")
}
```

서비스에서는 `upsert`로 "없으면 만들고 있으면 그대로" 처리:
```typescript
const wedding = await this.prisma.wedding.upsert({
  where: { id: "main" },
  update: {},
  create: { id: "main" },
});
```

### Keystone: 기존 `buildKeystoneList` 패턴 재활용

기존에 만들어둔 헬퍼가 `string|timestamp|float`만 지원하는데, Wedding 필드는 전부 그 안에 들어와서 한 줄 추가만으로 어드민 UI 자동 생성.

```typescript
// backend/admin/keystone.ts
lists: {
  Player: buildKeystoneList(PLAYER_TABLE, PLAYER_FIELDS),
  Guestbook: buildKeystoneList(GUESTBOOK_TABLE, GUESTBOOK_FIELDS),
  Wedding: buildKeystoneList(WEDDING_TABLE, WEDDING_FIELDS),  // ← 여기만 추가
}
```

### e2e: 토큰을 헤더에 실어 보내는 패턴

```typescript
const res = await request(app.getHttpServer())
  .post("/api/auth/register")
  .send({ nickname: "ga_xxx", pin: "1234" })
  .expect(201);
const token = res.body.accessToken;

// 보호 라우트 테스트
await request(app.getHttpServer())
  .post("/api/guestbook")
  .set("Authorization", `Bearer ${token}`)  // ← 핵심
  .send({ content: "테스트" })
  .expect(201);
```

---

## 보너스: 모바일 청첩장 전환

3D 월드만으로는 결혼식 컨셉이 와닿지 않아서, 토글의 "기존 화면"을 **"일반 청첩장"**으로 바꾸고 모바일 청첩장 형태로 재구성:

| 섹션 | 데이터 출처 |
|---|---|
| Hero (신랑신부 이름·일자) | `Wedding.groomName / brideName / weddingDate` |
| 인사말 | `Wedding.groomMessage / brideMessage` |
| 예식 안내 (일시·장소·주소) | `Wedding.venueName / venueAddress` + 카카오맵 링크 |
| 갤러리 | `Wedding.gallerySerialized` (개행 split) |
| 축하 한마디 (방명록) | 기존 `GuestbookPanel` 재사용 |
| 하객 명단 | `GET /api/players` 재사용 |

**아키텍처 원칙**: 결혼식 정보는 코드에 박지 않고 DB로 빼서, **Keystone 어드민에서 비개발자도 수정 가능**하도록 했음. 하드코딩 → 환경변수 → DB 모델 순서의 자연스러운 진화.

---

## 다음 회차 준비

- [ ] **Refresh Token**: 현재는 access token 7일 만료뿐. 짧은 access(15분) + 긴 refresh(2주) 패턴 도입하면 보안↑
- [ ] **권한 모델**: 지금은 본인/타인 구분뿐인데, "관리자만 결혼식 정보 수정 API 호출 가능" 같은 RBAC 필요해질 듯 (현재는 Keystone에서만 수정 가능하게 막아둠)
- [ ] **JWT_SECRET 운영 분리**: 현재는 `.env`에 dev 시크릿이 박혀있음. prod는 시크릿 매니저로
- [ ] **Colyseus 인증 연동**: 3D 월드 진입 시에도 JWT를 검증해 누가 누구인지 확인하도록 (현재는 닉네임만 신뢰)

---

## 변경 사항 요약

**Backend (NestJS)**
- 신규: `src/auth/{auth.module, auth.service, auth.controller, jwt.strategy, jwt-auth.guard, current-user.decorator, dto/auth-response.dto}.ts`
- 신규: `src/wedding/{wedding.module, wedding.controller, wedding.service, dto/wedding-response.dto}.ts`
- 신규: `src/schema/wedding.schema.ts`
- 신규: `prisma/seed.ts`, `test/auth.e2e.spec.ts`
- 변경: `prisma/schema.prisma` (+ 마이그레이션 `20260505103227_add_wedding`)
- 변경: `src/players/{players.controller, players.service}.ts` (가드 적용, `/join` 제거)
- 변경: `src/guestbook/guestbook.controller.ts` + DTO (가드 적용, authorId는 토큰에서)
- 변경: `admin/keystone.ts` (Wedding 등록), `app.module.ts`, `.env`
- 변경: e2e 테스트 2종 (인증 헤더 패턴으로 갱신)

**Frontend (React + Vite)**
- 신규: `api/{fetcher, auth, wedding}.ts`, `types/wedding.ts`
- 신규: `components/{AuthScreen, InvitationScreen, GuestList}.tsx`
- 변경: `contexts/{GameContext.tsx, game-context.ts}` (register/login 분리, 토큰 영속화)
- 변경: `App.tsx`, `components/PostLoginShell.tsx` (토글 라벨 변경)
- 변경: `api/{player, guestbook}.ts` (공용 fetcher 사용)
- 삭제: `components/{NicknameScreen, GameScreen}.tsx`
