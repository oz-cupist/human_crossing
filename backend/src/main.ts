import "reflect-metadata";
import * as dotenv from "dotenv";
dotenv.config();
console.log("✅ .env loaded.");

import * as path from "path";
import * as express from "express";
import { NestFactory } from "@nestjs/core";
import { NestExpressApplication } from "@nestjs/platform-express";
import { ValidationPipe } from "@nestjs/common";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { Server } from "colyseus";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { AppModule } from "./app.module";
import { GameRoom } from "./game/game.room";
import { HttpExceptionFilter } from "./common/filters/http-exception.filter";

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const port = Number(process.env.PORT) || 2567;

  app.enableCors();
  app.useGlobalPipes(new ValidationPipe({ transform: true }));
  app.useGlobalFilters(new HttpExceptionFilter());

  // 하객 사진 등 업로드된 정적 파일 서빙: GET /uploads/<...>
  const uploadsDir = path.join(process.cwd(), "uploads");
  app.use("/uploads", express.static(uploadsDir, { maxAge: "30d" }));

  // Swagger 설정
  const config = new DocumentBuilder()
    .setTitle("Human Crossing API")
    .setDescription("Human Crossing 게임 서버 API")
    .setVersion("1.0")
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api-docs", app, document);

  await app.listen(port, "0.0.0.0");

  // Colyseus 게임 서버 설정 (listen 이후에 httpServer 접근)
  const httpServer = app.getHttpServer();
  const gameServer = new Server({
    transport: new WebSocketTransport({ server: httpServer }),
  });
  gameServer.define("game", GameRoom);
  console.log(`🚀 NestJS 서버 실행 중: http://localhost:${port}`);
  console.log(`📄 Swagger: http://localhost:${port}/api-docs`);
  console.log(`🎮 Colyseus 게임 서버 준비 완료`);
}

bootstrap();
