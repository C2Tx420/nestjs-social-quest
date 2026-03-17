import * as crypto from 'crypto';
import { TelegramAuthService, TelegramAuthResult } from '../../src/services/auth/telegram-auth.service';
import { SocialQuestModuleOptions } from '../../src/interfaces/social-quest-options.interface';
import { SocialQuestException } from '../../src/exceptions/social-quest.exception';

const BOT_TOKEN = '123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11';

const makeOptions = (telegram?: { botToken: string }): SocialQuestModuleOptions => ({
  twitter: { clientId: '', clientSecret: '', callbackUrl: '' },
  twitterapiIo: { apiKey: '' },
  discord: { botToken: '', clientId: '', clientSecret: '', callbackUrl: '' },
  telegram,
});

function buildValidAuthData(): TelegramAuthResult {
  const userData = {
    id: 123456789,
    first_name: 'John',
    username: 'johndoe',
    auth_date: 1678901234,
  };

  const secretKey = crypto.createHash('sha256').update(BOT_TOKEN).digest();
  const dataCheckString = Object.keys(userData)
    .sort()
    .map((key) => `${key}=${(userData as any)[key]}`)
    .join('\n');
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  return { ...userData, hash };
}

describe('TelegramAuthService', () => {
  describe('validateAuthData', () => {
    it('should return true for valid auth data', () => {
      const service = new TelegramAuthService(makeOptions({ botToken: BOT_TOKEN }));
      const data = buildValidAuthData();

      expect(service.validateAuthData(data)).toBe(true);
    });

    it('should return false for invalid hash', () => {
      const service = new TelegramAuthService(makeOptions({ botToken: BOT_TOKEN }));
      const data = buildValidAuthData();
      data.hash = 'invalid-hash-value';

      expect(service.validateAuthData(data)).toBe(false);
    });

    it('should throw when telegram is not configured', () => {
      const service = new TelegramAuthService(makeOptions());

      expect(() => service.validateAuthData(buildValidAuthData())).toThrow(SocialQuestException);
    });
  });
});
