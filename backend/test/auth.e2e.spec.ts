import "reflect-metadata";
import * as dotenv from "dotenv";
dotenv.config();

import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/database/prisma.service";

describe("Auth API (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const nickname = `a_${Date.now() % 100000}`;
  const pin = "1234";
  let accessToken: string;
  let playerId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.player.deleteMany({
      where: { nickname: { startsWith: "a_" } },
    });
    await app.close();
  });

  describe("POST /api/auth/register", () => {
    it("신규 가입 성공 → 201, JWT 토큰 발급", async () => {
      const res = await request(app.getHttpServer())
        .post("/api/auth/register")
        .send({ nickname, pin })
        .expect(201);

      expect(typeof res.body.accessToken).toBe("string");
      expect(res.body.accessToken.split(".")).toHaveLength(3);
      expect(res.body.player.nickname).toBe(nickname);

      accessToken = res.body.accessToken;
      playerId = res.body.player.id;
    });

    it("같은 닉네임 재가입 → 409", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/register")
        .send({ nickname, pin })
        .expect(409);
    });

    it("잘못된 PIN 형식 → 400", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/register")
        .send({ nickname: `a_${Date.now() % 100000}_x`, pin: "ab" })
        .expect(400);
    });
  });

  describe("POST /api/auth/login", () => {
    it("올바른 닉네임 + PIN → 200, 토큰 발급", async () => {
      const res = await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ nickname, pin })
        .expect(200);

      expect(typeof res.body.accessToken).toBe("string");
      expect(res.body.player.id).toBe(playerId);
    });

    it("틀린 PIN → 401", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ nickname, pin: "9999" })
        .expect(401);
    });

    it("존재하지 않는 닉네임 → 401", async () => {
      await request(app.getHttpServer())
        .post("/api/auth/login")
        .send({ nickname: "ghost_user_xyz_123", pin: "1234" })
        .expect(401);
    });
  });

  describe("GET /api/auth/me (보호된 라우트)", () => {
    it("토큰 없이 호출 → 401", async () => {
      await request(app.getHttpServer()).get("/api/auth/me").expect(401);
    });

    it("잘못된 토큰 → 401", async () => {
      await request(app.getHttpServer())
        .get("/api/auth/me")
        .set("Authorization", "Bearer not.a.valid.token")
        .expect(401);
    });

    it("유효한 토큰 → 200", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/auth/me")
        .set("Authorization", `Bearer ${accessToken}`)
        .expect(200);

      expect(res.body.id).toBe(playerId);
      expect(res.body.nickname).toBe(nickname);
    });
  });
});
