import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import { GuestPhotoDto } from "./dto/guest-photo-response.dto";

@Injectable()
export class GuestPhotosService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<GuestPhotoDto[]> {
    const photos = await this.prisma.guestPhoto.findMany({
      orderBy: { createdAt: "desc" },
      include: { uploader: { select: { id: true, nickname: true } } },
    });
    return photos.map((p) => ({
      id: p.id,
      url: p.url,
      caption: p.caption,
      uploaderId: p.uploaderId,
      uploaderNickname: p.uploader.nickname,
      createdAt: p.createdAt.toISOString(),
    }));
  }

  async create(
    uploaderId: string,
    url: string,
    caption: string | null,
  ): Promise<GuestPhotoDto> {
    const photo = await this.prisma.guestPhoto.create({
      data: { uploaderId, url, caption },
      include: { uploader: { select: { id: true, nickname: true } } },
    });
    return {
      id: photo.id,
      url: photo.url,
      caption: photo.caption,
      uploaderId: photo.uploaderId,
      uploaderNickname: photo.uploader.nickname,
      createdAt: photo.createdAt.toISOString(),
    };
  }

  async remove(id: string, requesterId: string): Promise<void> {
    const photo = await this.prisma.guestPhoto.findUnique({ where: { id } });
    if (!photo) throw new NotFoundException("사진을 찾을 수 없습니다.");
    if (photo.uploaderId !== requesterId) {
      throw new ForbiddenException("본인이 업로드한 사진만 삭제할 수 있습니다.");
    }
    await this.prisma.guestPhoto.delete({ where: { id } });
  }
}
