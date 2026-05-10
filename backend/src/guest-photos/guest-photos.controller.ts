import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiTags } from "@nestjs/swagger";
import { diskStorage } from "multer";
import * as path from "path";
import * as crypto from "crypto";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CurrentUser, type AuthUser } from "../auth/current-user.decorator";
import { GuestPhotosService } from "./guest-photos.service";
import { GuestPhotoDto } from "./dto/guest-photo-response.dto";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "guest-photos");

@ApiTags("GuestPhotos")
@Controller("api/guest-photos")
export class GuestPhotosController {
  constructor(private readonly guestPhotosService: GuestPhotosService) {}

  @Get()
  @ApiOperation({ summary: "하객 사진 목록 (공개)" })
  async list(): Promise<GuestPhotoDto[]> {
    return this.guestPhotosService.list();
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @UseInterceptors(
    FileInterceptor("file", {
      storage: diskStorage({
        destination: UPLOAD_DIR,
        filename: (_req, file, cb) => {
          const ext = path.extname(file.originalname).toLowerCase();
          cb(null, `${crypto.randomUUID()}${ext}`);
        },
      }),
      limits: { fileSize: 10 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!/^image\//.test(file.mimetype)) {
          cb(new Error("이미지 파일만 업로드 가능합니다."), false);
          return;
        }
        cb(null, true);
      },
    }),
  )
  @ApiOperation({ summary: "하객 사진 업로드 (인증 필요)" })
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: { type: "string", format: "binary" },
        caption: { type: "string", nullable: true },
      },
    },
  })
  async upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File,
    @Body("caption") caption?: string,
  ): Promise<GuestPhotoDto> {
    if (!file) throw new BadRequestException("파일이 없습니다.");
    const baseUrl = process.env.BACKEND_PUBLIC_URL ?? "";
    const url = `${baseUrl}/uploads/guest-photos/${file.filename}`;
    return this.guestPhotosService.create(
      user.id,
      url,
      caption?.trim() ? caption.trim() : null,
    );
  }

  @Delete(":id")
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "하객 사진 삭제 (본인만)" })
  async remove(
    @CurrentUser() user: AuthUser,
    @Param("id") id: string,
  ): Promise<{ ok: true }> {
    await this.guestPhotosService.remove(id, user.id);
    return { ok: true };
  }
}
