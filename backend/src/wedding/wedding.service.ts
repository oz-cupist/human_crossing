import { Injectable } from "@nestjs/common";
import { PrismaService } from "../database/prisma.service";
import { WeddingDto } from "./dto/wedding-response.dto";

const SINGLETON_ID = "main";

@Injectable()
export class WeddingService {
  constructor(private readonly prisma: PrismaService) {}

  async getWedding(): Promise<WeddingDto> {
    const wedding = await this.prisma.wedding.upsert({
      where: { id: SINGLETON_ID },
      update: {},
      create: { id: SINGLETON_ID },
      include: {
        venue: true,
        photos: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
        accounts: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    return {
      groomName: wedding.groomName,
      brideName: wedding.brideName,
      weddingDate: wedding.weddingDate
        ? wedding.weddingDate.toISOString()
        : null,
      timezone: wedding.timezone,
      venue: wedding.venue
        ? {
            name: wedding.venue.name,
            address: wedding.venue.address,
            lat: wedding.venue.lat,
            lng: wedding.venue.lng,
            parkingInfo: wedding.venue.parkingInfo,
          }
        : null,
      heroImageUrl: wedding.heroImageUrl,
      gallery: wedding.photos.map((p) => ({
        url: p.url,
        caption: p.caption,
      })),
      groomMessage: wedding.groomMessage,
      brideMessage: wedding.brideMessage,
      accounts: wedding.accounts.map((a) => ({
        id: a.id,
        side: a.side === "bride" ? "bride" : "groom",
        role: a.role,
        bank: a.bank,
        accountNumber: a.accountNumber,
        holder: a.holder,
        kakaopayUrl: a.kakaopayUrl,
      })),
    } satisfies WeddingDto;
  }
}
