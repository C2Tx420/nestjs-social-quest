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

    return {
      module: SocialQuestModule,
      providers: [
        optionsProvider,
        XAuthService,
        DiscordAuthService,
        TelegramAuthService,
        XQuestService,
        DiscordQuestService,
        TelegramQuestService,
      ],
      exports: [
        XAuthService,
        DiscordAuthService,
        TelegramAuthService,
        XQuestService,
        DiscordQuestService,
        TelegramQuestService,
      ],
    };
  }

  static forRoot(options: SocialQuestModuleOptions): DynamicModule {
    return this.register(options);
  }
}
