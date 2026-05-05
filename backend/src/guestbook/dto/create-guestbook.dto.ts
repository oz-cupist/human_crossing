import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MaxLength } from 'class-validator';

export class CreateGuestbookDto {
  @ApiProperty({ description: '방명록 내용 (1~500자)', example: '안녕하세요!' })
  @IsString()
  @IsNotEmpty({ message: '내용을 입력해주세요.' })
  @MaxLength(500, { message: '내용은 500자 이하로 입력해주세요.' })
  content!: string;
}
