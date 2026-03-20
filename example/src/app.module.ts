import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SocialQuestModule } from 'nestjs-social-quest';
import { Quest } from 'nestjs-social-quest/dist/entities/quest.entity';
import { UserQuest } from 'nestjs-social-quest/dist/entities/user-quest.entity';
import { AuthController } from './auth.controller';
import { QuestController } from './quest.controller';

@Module({
  imports: [
    // 1. TypeORM connection (PostgreSQL)
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      username: process.env.DB_USERNAME || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_DATABASE || 'social_quest',
      entities: [Quest, UserQuest],
      synchronize: true, // ⚠️ disable in production, use migrations instead
    }),

    // 2. Social Quest Module
    SocialQuestModule.forRoot({
      twitter: {
        clientId: process.env.X_CLIENT_ID || '',
        clientSecret: process.env.X_CLIENT_SECRET || '',
        callbackUrl: process.env.X_CALLBACK_URL || 'http://localhost:3000/auth/twitter/callback',
      },
      twitterapiIo: {
        apiKey: process.env.TWITTERAPI_IO_KEY || '',
      },
      discord: {
        botToken: process.env.DISCORD_BOT_TOKEN || '',
        clientId: process.env.DISCORD_CLIENT_ID || '',
        clientSecret: process.env.DISCORD_CLIENT_SECRET || '',
        callbackUrl: process.env.DISCORD_CALLBACK_URL || 'http://localhost:3000/auth/discord/callback',
      },
      telegram: {
        botToken: process.env.TELEGRAM_BOT_TOKEN || '',
      },
      database: { enabled: true },
    }),
  ],
  controllers: [AuthController, QuestController],
})
export class AppModule {}
