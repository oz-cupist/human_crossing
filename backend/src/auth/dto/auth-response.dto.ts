import { ApiProperty } from "@nestjs/swagger";
import { PlayerDto } from "../../players/dto/player-response.dto";

export class AuthResponseDto {
  @ApiProperty({ type: String, example: "eyJhbGciOiJIUzI1NiIs..." })
  accessToken!: string;

  @ApiProperty({ type: () => PlayerDto })
  player!: PlayerDto;
}
