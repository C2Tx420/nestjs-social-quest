import 'reflect-metadata';
import { Test, TestingModule } from '@nestjs/testing';
import { SocialQuestModule } from '../../src/social-quest.module';
import { XAuthService } from '../../src/services/auth/x-auth.service';
import { DiscordAuthService } from '../../src/services/auth/discord-auth.service';
import { TelegramAuthService } from '../../src/services/auth/telegram-auth.service';
import { XQuestService } from '../../src/services/quest/x-quest.service';
import { DiscordQuestService } from '../../src/services/quest/discord-quest.service';
import { TelegramQuestService } from '../../src/services/quest/telegram-quest.service';
import { SocialQuestModuleOptions } from '../../src/interfaces/social-quest-options.interface';

const testOptions: SocialQuestModuleOptions = {
  twitter: {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    callbackUrl: 'http://localhost:3000/auth/twitter/callback',
  },
  twitterapiIo: { apiKey: 'test-twitterapi-key' },
  discord: {
    botToken: 'test-discord-bot-token',
    clientId: 'test-discord-client-id',
    clientSecret: 'test-discord-client-secret',
    callbackUrl: 'http://localhost:3000/auth/discord/callback',
  },
  telegram: {
    botToken: 'test-telegram-bot-token',
  },
};

describe('SocialQuestModule (Integration)', () => {
  let module: TestingModule;

  afterEach(async () => {
    if (module) {
      await module.close();
    }
  });

  describe('register()', () => {
    beforeEach(async () => {
      module = await Test.createTestingModule({
        imports: [SocialQuestModule.register(testOptions)],
      }).compile();
    });

    it('should resolve XAuthService', () => {
      expect(module.get(XAuthService)).toBeInstanceOf(XAuthService);
    });

    it('should resolve DiscordAuthService', () => {
      expect(module.get(DiscordAuthService)).toBeInstanceOf(DiscordAuthService);
    });

    it('should resolve TelegramAuthService', () => {
      expect(module.get(TelegramAuthService)).toBeInstanceOf(TelegramAuthService);
    });

    it('should resolve XQuestService', () => {
      expect(module.get(XQuestService)).toBeInstanceOf(XQuestService);
    });

    it('should resolve DiscordQuestService', () => {
      expect(module.get(DiscordQuestService)).toBeInstanceOf(DiscordQuestService);
    });

    it('should resolve TelegramQuestService', () => {
      expect(module.get(TelegramQuestService)).toBeInstanceOf(TelegramQuestService);
    });
  });

  describe('forRoot()', () => {
    beforeEach(async () => {
      module = await Test.createTestingModule({
        imports: [SocialQuestModule.forRoot(testOptions)],
      }).compile();
    });

    it('should resolve all services via forRoot alias', () => {
      expect(module.get(XAuthService)).toBeInstanceOf(XAuthService);
      expect(module.get(DiscordAuthService)).toBeInstanceOf(DiscordAuthService);
      expect(module.get(TelegramAuthService)).toBeInstanceOf(TelegramAuthService);
      expect(module.get(XQuestService)).toBeInstanceOf(XQuestService);
      expect(module.get(DiscordQuestService)).toBeInstanceOf(DiscordQuestService);
      expect(module.get(TelegramQuestService)).toBeInstanceOf(TelegramQuestService);
    });
  });
});
