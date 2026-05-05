import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { JoinPlayerDto } from "../players/dto/join-player.dto";
import { AuthResponseDto } from "./dto/auth-response.dto";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { CurrentUser, AuthUser } from "./current-user.decorator";

@ApiTags("Auth")
@Controller("api/auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: "회원가입 (닉네임 + PIN, JWT 발급)" })
  @ApiResponse({ status: 201, type: AuthResponseDto })
  @ApiResponse({ status: 409, description: "닉네임 중복" })
  async register(@Body() dto: JoinPlayerDto): Promise<AuthResponseDto> {
    return this.authService.register(dto.nickname, dto.pin);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "로그인 (JWT 발급)" })
  @ApiResponse({ status: 200, type: AuthResponseDto })
  @ApiResponse({ status: 401, description: "닉네임 또는 PIN 불일치" })
  async login(@Body() dto: JoinPlayerDto): Promise<AuthResponseDto> {
    return this.authService.login(dto.nickname, dto.pin);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: "현재 로그인된 사용자 정보" })
  @ApiResponse({ status: 200 })
  @ApiResponse({ status: 401, description: "인증 실패" })
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
