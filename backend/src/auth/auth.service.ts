import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  BadRequestException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../database/prisma.service";
import { AuthResponseDto } from "./dto/auth-response.dto";
import { PlayerDto } from "../players/dto/player-response.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(nickname: string, pin: string): Promise<AuthResponseDto> {
    const trimmed = this.validateNickname(nickname);

    const existing = await this.prisma.player.findUnique({
      where: { nickname: trimmed },
    });
    if (existing) {
      throw new ConflictException("이미 사용 중인 닉네임입니다.");
    }

    const pinHash = await bcrypt.hash(pin, 10);
    const created = await this.prisma.player.create({
      data: { nickname: trimmed, pinHash },
    });

    return {
      accessToken: this.signToken(created.id),
      player: this.toPlayerDto(created),
    };
  }

  async login(nickname: string, pin: string): Promise<AuthResponseDto> {
    const trimmed = this.validateNickname(nickname);

    const player = await this.prisma.player.findUnique({
      where: { nickname: trimmed },
    });
    if (!player || !player.pinHash) {
      throw new UnauthorizedException(
        "닉네임 또는 PIN이 올바르지 않습니다.",
      );
    }
    const ok = await bcrypt.compare(pin, player.pinHash);
    if (!ok) {
      throw new UnauthorizedException(
        "닉네임 또는 PIN이 올바르지 않습니다.",
      );
    }

    const updated = await this.prisma.player.update({
      where: { id: player.id },
      data: { lastLoginAt: new Date() },
    });

    return {
      accessToken: this.signToken(updated.id),
      player: this.toPlayerDto(updated),
    };
  }

  private signToken(playerId: string): string {
    return this.jwtService.sign({ sub: playerId });
  }

  private validateNickname(nickname: unknown): string {
    if (
      !nickname ||
      typeof nickname !== "string" ||
      nickname.trim().length === 0
    ) {
      throw new BadRequestException("닉네임을 입력해주세요.");
    }
    const trimmed = nickname.trim();
    if (trimmed.length > 20) {
      throw new BadRequestException("닉네임은 20자 이하로 입력해주세요.");
    }
    return trimmed;
  }

  private toPlayerDto(player: {
    id: string;
    nickname: string;
    joinedAt: Date;
    lastPositionX: number;
    lastPositionY: number;
    lastPositionZ: number;
  }): PlayerDto {
    return {
      id: player.id,
      nickname: player.nickname,
      joinedAt: player.joinedAt.toISOString(),
      lastPosition: {
        x: player.lastPositionX,
        y: player.lastPositionY,
        z: player.lastPositionZ,
      },
    };
  }
}
