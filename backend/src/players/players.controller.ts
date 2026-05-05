import {
  Controller,
  Get,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { PlayersService } from './players.service';
import { UpdatePlayerDto } from './dto/update-player.dto';
import { PlayerDto } from './dto/player-response.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../auth/current-user.decorator';

@ApiTags('Players')
@Controller('api/players')
export class PlayersController {
  constructor(private readonly playersService: PlayersService) {}

  @Get()
  @ApiOperation({ summary: '플레이어 목록 조회 (공개)' })
  @ApiResponse({ status: 200, description: '플레이어 목록', type: [PlayerDto] })
  async findAll(): Promise<PlayerDto[]> {
    return this.playersService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: '플레이어 단건 조회 (공개)' })
  @ApiParam({ name: 'id', description: '플레이어 UUID' })
  @ApiResponse({ status: 200, description: '플레이어 정보', type: PlayerDto })
  @ApiResponse({ status: 404, description: '플레이어를 찾을 수 없음' })
  async findById(@Param('id') id: string): Promise<PlayerDto> {
    return this.playersService.findById(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '닉네임 변경 (본인만)' })
  @ApiParam({ name: 'id', description: '플레이어 UUID' })
  @ApiResponse({ status: 200, description: '닉네임 변경 성공', type: PlayerDto })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '본인 계정만 변경 가능' })
  @ApiResponse({ status: 404, description: '플레이어를 찾을 수 없음' })
  @ApiResponse({ status: 409, description: '닉네임 중복' })
  async updateNickname(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdatePlayerDto,
  ): Promise<PlayerDto> {
    if (user.id !== id) {
      throw new ForbiddenException('본인 계정만 수정할 수 있습니다.');
    }
    return this.playersService.updateNickname(id, dto.nickname);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '플레이어 삭제 (회원탈퇴, 본인만)' })
  @ApiParam({ name: 'id', description: '플레이어 UUID' })
  @ApiResponse({ status: 200, description: '삭제 성공' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '본인 계정만 삭제 가능' })
  @ApiResponse({ status: 404, description: '플레이어를 찾을 수 없음' })
  async deletePlayer(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    if (user.id !== id) {
      throw new ForbiddenException('본인 계정만 삭제할 수 있습니다.');
    }
    return this.playersService.deletePlayer(id);
  }
}
