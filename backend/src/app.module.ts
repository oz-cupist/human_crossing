import { Module } from '@nestjs/common';
import { PlayersModule } from './players/players.module';
import { DatabaseModule } from './database/database.module';
import { GameModule } from './game/game.module';
import { GuestbookModule } from './guestbook/guestbook.module';
import { AuthModule } from './auth/auth.module';
import { WeddingModule } from './wedding/wedding.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule,
    PlayersModule,
    GameModule,
    GuestbookModule,
    WeddingModule,
  ],
})
export class AppModule {}
