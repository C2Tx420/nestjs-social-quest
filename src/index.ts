export * from './social-quest.module';
export * from './interfaces/social-quest-options.interface';
export * from './interfaces/quest-crud.dto';
export * from './constants';

export * from './services/auth/x-auth.service';
export * from './services/auth/discord-auth.service';
export * from './services/auth/telegram-auth.service';
export * from './services/quest/x-quest.service';
export * from './services/quest/discord-quest.service';
export * from './services/quest/telegram-quest.service';

export * from './exceptions/social-quest.exception';
export * from './exceptions/rate-limit.exception';
export * from './exceptions/account-not-linked.exception';

// DB-dependent exports — consumers must install typeorm + @nestjs/typeorm
// Import these directly if using database: { enabled: true }:
//   import { Quest } from 'nestjs-social-quest/dist/entities/quest.entity';
//   import { UserQuest } from 'nestjs-social-quest/dist/entities/user-quest.entity';
//   import { QuestCrudService } from 'nestjs-social-quest/dist/services/quest/quest-crud.service';
