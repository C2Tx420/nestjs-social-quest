import { DynamicModule, Module, Provider, Global } from '@nestjs/common';
import { SocialQuestModuleOptions } from './interfaces/social-quest-options.interface';
import { SOCIAL_QUEST_OPTIONS } from './constants';
import { XAuthService } from './services/auth/x-auth.service';
import { TelegramAuthService } from './services/auth/telegram-auth.service';
import { XQuestService } from './services/quest/x-quest.service';
import { TelegramQuestService } from './services/quest/telegram-quest.service';
import { DiscordAuthService } from './services/auth/discord-auth.service';
import { DiscordQuestService } from './services/quest/discord-quest.service';

export { SOCIAL_QUEST_OPTIONS } from './constants';

@Global()
@Module({})
export class SocialQuestModule {
  static register(options: SocialQuestModuleOptions): DynamicModule {
    const optionsProvider: Provider = {
      provide: SOCIAL_QUEST_OPTIONS,
      useValue: options,
    };

    const providers: Provider[] = [
      optionsProvider,
      XAuthService,
      DiscordAuthService,
      TelegramAuthService,
      XQuestService,
      DiscordQuestService,
      TelegramQuestService,
    ];

    const exports: any[] = [
      XAuthService,
      DiscordAuthService,
      TelegramAuthService,
      XQuestService,
      DiscordQuestService,
      TelegramQuestService,
    ];

    const imports: any[] = [];

    // Conditionally register DB entities and QuestCrudService
    if (options.database?.enabled) {
      try {
        const { TypeOrmModule } = require('@nestjs/typeorm');
        const { Quest } = require('./entities/quest.entity');
        const { UserQuest } = require('./entities/user-quest.entity');
        const { QuestCrudService } = require('./services/quest/quest-crud.service');

        imports.push(TypeOrmModule.forFeature([Quest, UserQuest]));
        providers.push(QuestCrudService);
        exports.push(QuestCrudService);
      } catch {
        throw new Error(
          'Database is enabled but @nestjs/typeorm or typeorm is not installed. ' +
          'Please install them: npm install @nestjs/typeorm typeorm',
        );
      }
    }

    return {
      module: SocialQuestModule,
      imports,
      providers,
      exports,
    };
  }

  static forRoot(options: SocialQuestModuleOptions): DynamicModule {
    return this.register(options);
  }
}
