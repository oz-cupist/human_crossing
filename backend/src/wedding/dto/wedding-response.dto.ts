import { ApiProperty } from "@nestjs/swagger";

export class WeddingPhotoDto {
  @ApiProperty({ type: String, example: "/photo1.jpg" })
  url!: string;

  @ApiProperty({ type: String, nullable: true, example: "본식 단체사진" })
  caption!: string | null;
}

export class WeddingAccountDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: ["groom", "bride"] })
  side!: "groom" | "bride";

  @ApiProperty({ example: "본인 / 아버지 / 어머니" })
  role!: string;

  @ApiProperty({ example: "신한은행" })
  bank!: string;

  @ApiProperty({ example: "110-123-456789" })
  accountNumber!: string;

  @ApiProperty({ example: "김신랑" })
  holder!: string;

  @ApiProperty({ type: String, nullable: true })
  kakaopayUrl!: string | null;
}

export class VenueDto {
  @ApiProperty({ type: String, example: "더플라자호텔 그랜드볼룸" })
  name!: string;

  @ApiProperty({ type: String, nullable: true, example: "서울특별시 중구 소공로 119" })
  address!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 37.5648 })
  lat!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 126.9748 })
  lng!: number | null;

  @ApiProperty({ type: String, nullable: true, example: "지하 주차장 4시간 무료" })
  parkingInfo!: string | null;
}

export class WeddingDto {
  @ApiProperty({ type: String, nullable: true, example: "김신랑" })
  groomName!: string | null;

  @ApiProperty({ type: String, nullable: true, example: "이신부" })
  brideName!: string | null;

  @ApiProperty({ type: String, nullable: true, example: "2026-06-06T05:00:00.000Z" })
  weddingDate!: string | null;

  @ApiProperty({ type: String, example: "Asia/Seoul" })
  timezone!: string;

  @ApiProperty({ type: VenueDto, nullable: true })
  venue!: VenueDto | null;

  @ApiProperty({ type: String, nullable: true, example: "/animal_crossing_sky.png" })
  heroImageUrl!: string | null;

  @ApiProperty({ type: [WeddingPhotoDto] })
  gallery!: WeddingPhotoDto[];

  @ApiProperty({ type: String, nullable: true, example: "두 사람이 함께..." })
  groomMessage!: string | null;

  @ApiProperty({ type: String, nullable: true, example: "귀한 걸음으로..." })
  brideMessage!: string | null;

  @ApiProperty({ type: [WeddingAccountDto] })
  accounts!: WeddingAccountDto[];
}
