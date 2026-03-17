import { TelegramQuestService } from '../../src/services/quest/telegram-quest.service';
import { SocialQuestModuleOptions } from '../../src/interfaces/social-quest-options.interface';
import { SocialQuestException } from '../../src/exceptions/social-quest.exception';
import { RateLimitException } from '../../src/exceptions/rate-limit.exception';

jest.mock('axios');
import axios from 'axios';
const mockedAxios = axios as jest.Mocked<typeof axios>;

const makeOptions = (telegram?: { botToken: string }): SocialQuestModuleOptions => ({
  twitter: { clientId: '', clientSecret: '', callbackUrl: '' },
  twitterapiIo: { apiKey: '' },
  discord: { botToken: '', clientId: '', clientSecret: '', callbackUrl: '' },
  telegram,
});

describe('TelegramQuestService', () => {
  let service: TelegramQuestService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new TelegramQuestService(makeOptions({ botToken: 'test-bot-token' }));
  });

  describe('verifyChatMember', () => {
    it('should return true when user is a member', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { status: 'member' } },
      });

      const result = await service.verifyChatMember(123, '@testchannel');
      expect(result).toBe(true);
    });

    it('should return true when user is an administrator', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { status: 'administrator' } },
      });

      const result = await service.verifyChatMember(123, '@testchannel');
      expect(result).toBe(true);
    });

    it('should return true when user is the creator', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { status: 'creator' } },
      });

      const result = await service.verifyChatMember(123, '@testchannel');
      expect(result).toBe(true);
    });

    it('should return false when user has left', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { status: 'left' } },
      });

      const result = await service.verifyChatMember(123, '@testchannel');
      expect(result).toBe(false);
    });

    it('should return false when user was kicked', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: { ok: true, result: { status: 'kicked' } },
      });

      const result = await service.verifyChatMember(123, '@testchannel');
      expect(result).toBe(false);
    });

    it('should return false when user not found error occurs', async () => {
      const error: any = new Error('Telegram Verification Failed: user not found');
      error.response = { data: { description: 'user not found' } };
      mockedAxios.post.mockRejectedValueOnce(error);

      const result = await service.verifyChatMember(123, '@testchannel');
      expect(result).toBe(false);
    });

    it('should return false when chat not found error occurs', async () => {
      const error: any = new Error('Telegram Verification Failed: chat not found');
      error.response = { data: { description: 'chat not found' } };
      mockedAxios.post.mockRejectedValueOnce(error);

      const result = await service.verifyChatMember(123, '@testchannel');
      expect(result).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should throw RateLimitException on 429', async () => {
      const error: any = new Error('Rate limited');
      error.response = { status: 429, data: { description: 'Too many requests' } };
      mockedAxios.post.mockRejectedValueOnce(error);

      await expect(service.verifyChatMember(123, '@ch')).rejects.toThrow(RateLimitException);
    });

    it('should throw SocialQuestException when telegram is not configured', () => {
      const unconfigured = new TelegramQuestService(makeOptions());

      // Accessing apiUrl getter should throw
      expect(() => (unconfigured as any).apiUrl).toThrow(SocialQuestException);
    });
  });
});
