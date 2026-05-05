import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "../database/prisma.service";

export type JwtPayload = { sub: string };

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || "human_crossing_dev_secret",
    });
  }

  async validate(payload: JwtPayload) {
    const player = await this.prisma.player.findUnique({
      where: { id: payload.sub },
    });
    if (!player) {
      throw new UnauthorizedException("유효하지 않은 토큰입니다.");
    }
    return { id: player.id, nickname: player.nickname };
  }
}
