import { Module } from "@nestjs/common";
import { GuestPhotosController } from "./guest-photos.controller";
import { GuestPhotosService } from "./guest-photos.service";
import { DatabaseModule } from "../database/database.module";

@Module({
  imports: [DatabaseModule],
  controllers: [GuestPhotosController],
  providers: [GuestPhotosService],
})
export class GuestPhotosModule {}
