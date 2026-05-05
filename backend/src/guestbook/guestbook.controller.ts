import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { GuestbookService } from './guestbook.service';
import { CreateGuestbookDto } from './dto/create-guestbook.dto';
import { UpdateGuestbookDto } from './dto/update-guestbook.dto';
import { GuestbookDto } from './dto/guestbook-response.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../auth/current-user.decorator';

@ApiTags('Guestbook')
@Controller('api/guestbook')
export class GuestbookController {
  constructor(private readonly guestbookService: GuestbookService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '방명록 작성 (인증 필요)' })
  @ApiResponse({ status: 201, description: '작성 성공', type: GuestbookDto })
  @ApiResponse({ status: 401, description: '토큰 없음 또는 유효하지 않음' })
  async create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateGuestbookDto,
  ): Promise<GuestbookDto> {
    return this.guestbookService.create(user.id, dto.content);
  }

  @Get()
  @ApiOperation({ summary: '방명록 목록 조회 (공개)' })
  @ApiResponse({ status: 200, description: '방명록 목록', type: [GuestbookDto] })
  async findAll(): Promise<GuestbookDto[]> {
    return this.guestbookService.findAll();
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '방명록 수정 (본인만)' })
  @ApiParam({ name: 'id', description: '방명록 UUID' })
  @ApiResponse({ status: 200, description: '수정 성공', type: GuestbookDto })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '본인의 방명록만 수정 가능' })
  @ApiResponse({ status: 404, description: '방명록을 찾을 수 없음' })
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() dto: UpdateGuestbookDto,
  ): Promise<GuestbookDto> {
    return this.guestbookService.update(id, user.id, dto.content);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: '방명록 삭제 (본인만)' })
  @ApiParam({ name: 'id', description: '방명록 UUID' })
  @ApiResponse({ status: 200, description: '삭제 성공' })
  @ApiResponse({ status: 401, description: '인증 실패' })
  @ApiResponse({ status: 403, description: '본인의 방명록만 삭제 가능' })
  @ApiResponse({ status: 404, description: '방명록을 찾을 수 없음' })
  async delete(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ) {
    return this.guestbookService.delete(id, user.id);
  }
}
