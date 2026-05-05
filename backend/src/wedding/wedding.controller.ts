import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { WeddingService } from "./wedding.service";
import { WeddingDto } from "./dto/wedding-response.dto";

@ApiTags("Wedding")
@Controller("api/wedding")
export class WeddingController {
  constructor(private readonly weddingService: WeddingService) {}

  @Get()
  @ApiOperation({ summary: "결혼식 정보 조회 (공개)" })
  @ApiResponse({ status: 200, type: WeddingDto })
  async getWedding(): Promise<WeddingDto> {
    return this.weddingService.getWedding();
  }
}
