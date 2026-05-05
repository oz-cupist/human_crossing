import "reflect-metadata";
import * as dotenv from "dotenv";
dotenv.config();

import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/database/prisma.service";

describe("Players API (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const testNickname = `t_${Date.now() % 100000}`;
  const testPin = "1234";
  let playerId: string;
  let accessToken: string;
  let otherToken: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();
    prisma = app.get(PrismaService);

    const res = await request(app.getHttpServer())
      .post("/api/auth/register")
      .send({ nickname: testNickname, pin: testPin })
      .expect(201);
    playerId = res.body.player.id;
    accessToken = res.body.accessToken;

    const other = await request(app.getHttpServer())
      .post("/api/auth/register")
      .send({ nickname: `t_other_${Date.now() % 100000}`, pin: "5678" })
      .expect(201);
    otherToken = other.body.accessToken;
  });

  afterAll(async () => {
    await prisma.player.deleteMany({
      where: { nickname: { startsWith: "t_" } },
    });
    await prisma.player.deleteMany({
      where: { nickname: { startsWith: "tu_" } },
    });
    await app.close();
  });

  describe("GET /api/players (공개)", () => {
    it("플레이어 목록 조회", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/players")
        .expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("GET /api/players/:id (공개)", () => {
    it("단건 조회 성공", async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/players/${playerId}`)
        .expect(200);
      expect(res.body.nickname).toBe(testNickname);
    });

    it("존재하지 않는 ID → 404", async () => {
      await request(app.getHttpServer())
        .get("/api/players/00000000-0000-0000-0000-000000000000")
        .expect(404);
    });
  });

  describe("PATCH /api/players/:id (보호)", () => {
    const newNickname = `tu_${Date.now() % 100000}`;

    it("토큰 없이 → 401", async () => {
      await request(app.getHttpServer())
        .patch(`/api/players/${playerId}`)
        .send({ nickname: newNickname })
        .expect(401);
    });

    it("다른 사람 토큰으로 → 403", async () => {
      await request(app.getHttpServer())
        .patch(`/api/players/${playerId}`)
        .set("Authorization", `Bearer ${otherToken}`)
        .send({ nickname: newNickname })
        .expect(403);
    });

    it("본인 토큰으로 닉네임 변경 성공", async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/players/${playerId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .send({ nickname: newNickname })
        .expect(200);
      expect(res.body.nickname).toBe(newNickname);
    });
  });

  describe("DELETE /api/players/:id (보호)", () => {
    it("토큰 없이 → 401", async () => {
      await request(app.getHttpServer())
        .delete(`/api/players/${playerId}`)
        .expect(401);
    });

    it("다른 사람 토큰으로 → 403", async () => {
      await request(app.getHttpServer())
        .delete(`/api/players/${playerId}`)
        .set("Authorization", `Bearer ${otherToken}`)
        .expect(403);
    });

    it("본인 토큰으로 삭제 성공", async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/players/${playerId}`)
        .set("Authorization", `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body.message).toBe("플레이어가 삭제되었습니다.");
    });
  });
});
