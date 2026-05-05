import "reflect-metadata";
import * as dotenv from "dotenv";
dotenv.config();

import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";

import { Test } from "@nestjs/testing";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/database/prisma.service";

describe("Guestbook API (e2e)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authorId: string;
  let authorToken: string;
  let otherPlayerId: string;
  let otherToken: string;
  let entryId: string;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ transform: true }));
    await app.init();

    prisma = app.get(PrismaService);

    const author = await request(app.getHttpServer())
      .post("/api/auth/register")
      .send({ nickname: `ga_${Date.now() % 100000}`, pin: "1234" })
      .expect(201);
    authorId = author.body.player.id;
    authorToken = author.body.accessToken;

    const other = await request(app.getHttpServer())
      .post("/api/auth/register")
      .send({ nickname: `go_${Date.now() % 100000}`, pin: "5678" })
      .expect(201);
    otherPlayerId = other.body.player.id;
    otherToken = other.body.accessToken;
  });

  afterAll(async () => {
    const ids = [authorId, otherPlayerId].filter(Boolean);
    if (ids.length > 0) {
      await prisma.guestbook.deleteMany({
        where: { authorId: { in: ids } },
      });
    }
    await prisma.player.deleteMany({
      where: { nickname: { startsWith: "g" } },
    });
    await app.close();
  });

  describe("POST /api/guestbook (보호)", () => {
    it("토큰 없이 → 401", async () => {
      await request(app.getHttpServer())
        .post("/api/guestbook")
        .send({ content: "토큰 없이 시도" })
        .expect(401);
    });

    it("토큰으로 작성 성공", async () => {
      const res = await request(app.getHttpServer())
        .post("/api/guestbook")
        .set("Authorization", `Bearer ${authorToken}`)
        .send({ content: "테스트 방명록입니다" })
        .expect(201);

      expect(res.body.content).toBe("테스트 방명록입니다");
      expect(res.body.authorId).toBe(authorId);
      expect(res.body.authorNickname).toBeDefined();

      entryId = res.body.id;
    });

    it("빈 내용 → 400", async () => {
      await request(app.getHttpServer())
        .post("/api/guestbook")
        .set("Authorization", `Bearer ${authorToken}`)
        .send({ content: "" })
        .expect(400);
    });
  });

  describe("GET /api/guestbook (공개)", () => {
    it("방명록 목록 조회", async () => {
      const res = await request(app.getHttpServer())
        .get("/api/guestbook")
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThanOrEqual(1);

      const entry = res.body.find((e: any) => e.id === entryId);
      expect(entry).toBeDefined();
      expect(entry.authorNickname).toBeDefined();
    });
  });

  describe("PATCH /api/guestbook/:id (보호)", () => {
    it("토큰 없이 → 401", async () => {
      await request(app.getHttpServer())
        .patch(`/api/guestbook/${entryId}`)
        .send({ content: "토큰 없이 수정" })
        .expect(401);
    });

    it("다른 사람 토큰 → 403", async () => {
      await request(app.getHttpServer())
        .patch(`/api/guestbook/${entryId}`)
        .set("Authorization", `Bearer ${otherToken}`)
        .send({ content: "해킹 시도" })
        .expect(403);
    });

    it("본인 토큰 수정 성공", async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/guestbook/${entryId}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .send({ content: "수정된 내용" })
        .expect(200);
      expect(res.body.content).toBe("수정된 내용");
    });

    it("존재하지 않는 ID → 404", async () => {
      await request(app.getHttpServer())
        .patch("/api/guestbook/00000000-0000-0000-0000-000000000000")
        .set("Authorization", `Bearer ${authorToken}`)
        .send({ content: "유령" })
        .expect(404);
    });
  });

  describe("DELETE /api/guestbook/:id (보호)", () => {
    it("토큰 없이 → 401", async () => {
      await request(app.getHttpServer())
        .delete(`/api/guestbook/${entryId}`)
        .expect(401);
    });

    it("다른 사람 토큰 → 403", async () => {
      await request(app.getHttpServer())
        .delete(`/api/guestbook/${entryId}`)
        .set("Authorization", `Bearer ${otherToken}`)
        .expect(403);
    });

    it("본인 토큰 삭제 성공", async () => {
      const res = await request(app.getHttpServer())
        .delete(`/api/guestbook/${entryId}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .expect(200);
      expect(res.body.message).toBe("방명록이 삭제되었습니다.");
    });

    it("이미 삭제된 방명록 → 404", async () => {
      await request(app.getHttpServer())
        .delete(`/api/guestbook/${entryId}`)
        .set("Authorization", `Bearer ${authorToken}`)
        .expect(404);
    });
  });
});
