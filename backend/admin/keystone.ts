import * as path from "path";
import * as fs from "fs";
import * as dotenv from "dotenv";

// backend/.env 를 admin 디렉토리에서 로드 (admin 자체엔 .env 없음).
dotenv.config({ path: path.join(__dirname, "..", ".env") });

import express from "express";
import multer from "multer";
import { config, list } from "@keystone-6/core";
import { password, text, timestamp } from "@keystone-6/core/fields";
import { createAuth } from "@keystone-6/auth";
import { statelessSessions } from "@keystone-6/core/session";
import { buildKeystoneList } from "./lib/buildKeystoneList";
import { PLAYER_TABLE, PLAYER_FIELDS } from "../src/schema/player.schema";
import { GUESTBOOK_TABLE, GUESTBOOK_FIELDS } from "../src/schema/guestbook.schema";
import {
  WEDDING_TABLE,
  WEDDING_FIELDS,
  WEDDING_PHOTO_TABLE,
  WEDDING_PHOTO_FIELDS,
} from "../src/schema/wedding.schema";
import { VENUE_TABLE, VENUE_FIELDS } from "../src/schema/venue.schema";
import { ASSET_TABLE, ASSET_FIELDS } from "../src/schema/asset.schema";
import {
  GUEST_PHOTO_TABLE,
  GUEST_PHOTO_FIELDS,
} from "../src/schema/guest-photo.schema";
import {
  WEDDING_ACCOUNT_TABLE,
  WEDDING_ACCOUNT_FIELDS,
} from "../src/schema/wedding-account.schema";

const sessionSecret =
  process.env.SESSION_SECRET ??
  // dev fallback only — production은 반드시 환경변수로 주입할 것 (32자 이상).
  "dev-only-session-secret-change-me-in-production-32chars";

if (sessionSecret.length < 32) {
  throw new Error("SESSION_SECRET 은 최소 32자 이상이어야 합니다.");
}

const { withAuth } = createAuth({
  listKey: "AdminUser",
  identityField: "email",
  secretField: "password",
  sessionData: "id email name",
  // 첫 실행 시, DB에 AdminUser가 없으면 가입 화면으로 진입 가능.
  initFirstItem: {
    fields: ["email", "name", "password"],
  },
});

const session = statelessSessions({
  secret: sessionSecret,
  maxAge: 60 * 60 * 8, // 8시간
});

export default withAuth(
  config({
    db: {
      provider: "postgresql",
      url:
        process.env.DATABASE_URL ||
        "postgresql://human_crossing:human_crossing@localhost:5433/human_crossing",
      enableLogging: true,
    },
    server: {
      port: 4002,
      extendExpressApp: (app, commonContext) => {
        const uploadsDir = path.join(__dirname, "uploads");
        fs.mkdirSync(uploadsDir, { recursive: true });

        // 정적 서빙: GET http://<admin>/uploads/<file>
        app.use("/uploads", express.static(uploadsDir, { maxAge: "30d" }));

        const storage = multer.diskStorage({
          destination: (_req, _file, cb) => cb(null, uploadsDir),
          filename: (_req, file, cb) => {
            const ext = path.extname(file.originalname).toLowerCase();
            // crypto.randomUUID는 Node 19+ 전역
            cb(null, `${crypto.randomUUID()}${ext}`);
          },
        });
        const upload = multer({
          storage,
          limits: { fileSize: 10 * 1024 * 1024 }, // 10MB/파일
          fileFilter: (_req, file, cb) => {
            if (!/^image\//.test(file.mimetype)) {
              cb(new Error("이미지 파일만 업로드 가능합니다."));
              return;
            }
            cb(null, true);
          },
        });

        // POST /api/upload — multipart "files" (최대 20개), 인증 필요.
        // 응답: { assets: Asset[] } — 업로드된 파일들의 Asset row 배열.
        app.post(
          "/api/upload",
          upload.array("files", 20),
          async (req, res) => {
            try {
              const ctx = await commonContext.withRequest(req, res);
              if (!ctx.session?.data) {
                res.status(401).json({ error: "인증이 필요합니다." });
                return;
              }
              const files = req.files as Express.Multer.File[] | undefined;
              if (!files || files.length === 0) {
                res.status(400).json({ error: "파일이 없습니다." });
                return;
              }
              const baseUrl = process.env.ASSET_BASE_URL ?? "";
              const created = await Promise.all(
                files.map((f) =>
                  ctx.prisma.asset.create({
                    data: {
                      url: `${baseUrl}/uploads/${f.filename}`,
                      originalName: f.originalname,
                      contentType: f.mimetype,
                      size: f.size,
                    },
                  }),
                ),
              );
              res.json({ assets: created });
            } catch (err) {
              const message = err instanceof Error ? err.message : "업로드 실패";
              console.error("[upload]", err);
              res.status(500).json({ error: message });
            }
          },
        );
      },
    },
    ui: {
      // 로그인된 세션이 있을 때만 어드민 페이지 접근 허용.
      isAccessAllowed: ({ session }) => Boolean(session?.data),
    },
    session,
    lists: {
      AdminUser: list({
        access: {
          operation: {
            query: ({ session }) => Boolean(session?.data),
            create: ({ session }) => Boolean(session?.data),
            update: ({ session }) => Boolean(session?.data),
            delete: ({ session }) => Boolean(session?.data),
          },
        },
        db: { map: "admin_user" },
        ui: {
          listView: { initialColumns: ["name", "email", "createdAt"] },
        },
        fields: {
          email: text({
            validation: { isRequired: true },
            isIndexed: "unique",
          }),
          name: text({ validation: { isRequired: true } }),
          password: password({ validation: { isRequired: true } }),
          createdAt: timestamp({
            defaultValue: { kind: "now" },
            db: { map: "createdAt" },
          }),
        },
      }),
      Player: buildKeystoneList(PLAYER_TABLE, PLAYER_FIELDS),
      Guestbook: buildKeystoneList(GUESTBOOK_TABLE, GUESTBOOK_FIELDS),
      Wedding: buildKeystoneList(WEDDING_TABLE, WEDDING_FIELDS, { singleton: true }),
      WeddingPhoto: buildKeystoneList(WEDDING_PHOTO_TABLE, WEDDING_PHOTO_FIELDS),
      Venue: buildKeystoneList(VENUE_TABLE, VENUE_FIELDS),
      Asset: buildKeystoneList(ASSET_TABLE, ASSET_FIELDS),
      GuestPhoto: buildKeystoneList(GUEST_PHOTO_TABLE, GUEST_PHOTO_FIELDS),
      WeddingAccount: buildKeystoneList(
        WEDDING_ACCOUNT_TABLE,
        WEDDING_ACCOUNT_FIELDS,
      ),
    },
  }),
);
