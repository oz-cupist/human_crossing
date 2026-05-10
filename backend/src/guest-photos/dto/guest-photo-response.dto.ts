import { ApiProperty } from "@nestjs/swagger";

export class GuestPhotoDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  url!: string;

  @ApiProperty({ nullable: true })
  caption!: string | null;

  @ApiProperty()
  uploaderId!: string;

  @ApiProperty()
  uploaderNickname!: string;

  @ApiProperty()
  createdAt!: string;
}
