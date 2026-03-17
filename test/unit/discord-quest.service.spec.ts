import { DiscordQuestService } from '../../src/services/quest/discord-quest.service';
import { SocialQuestModuleOptions } from '../../src/interfaces/social-quest-options.interface';
import { RateLimitException } from '../../src/exceptions/rate-limit.exception';

jest.mock('axios');
import axios from 'axios';
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockOptions: SocialQuestModuleOptions = {
  twitter: { clientId: '', clientSecret: '', callbackUrl: '' },
  twitterapiIo: { apiKey: '' },
  discord: {
    botToken: 'test-bot-token',
    clientId: 'discord-id',
    clientSecret: 'discord-secret',
    callbackUrl: 'http://localhost/cb',
  },
};

describe('DiscordQuestService', () => {
  let service: DiscordQuestService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new DiscordQuestService(mockOptions);
  });

  describe('verifyGuildMember', () => {
    it('should return true when user is a guild member', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: { user: { id: 'user-1' }, roles: [] },
      });

      const result = await service.verifyGuildMember('user-1', 'guild-1');
      expect(result).toBe(true);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://discord.com/api/v10/guilds/guild-1/members/user-1',
        expect.objectContaining({
          headers: { Authorization: 'Bot test-bot-token' },
        }),
      );
    });

    it('should return false when user is not found (404)', async () => {
      const error: any = new Error('Not found');
      error.response = { status: 404, data: { message: 'Unknown Member' } };
      // The service catches the error via request(), which turns it into SocialQuestException with status
      const exception: any = new Error('Discord Verification Failed: Unknown Member');
      exception.status = 404;
      mockedAxios.get.mockRejectedValueOnce(error);

      const result = await service.verifyGuildMember('user-1', 'guild-1');
      expect(result).toBe(false);
    });
  });

  describe('verifyRole', () => {
    it('should return true when user has the specified role', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: { user: { id: 'user-1' }, roles: ['role-1', 'role-2'] },
      });

      const result = await service.verifyRole('user-1', 'guild-1', 'role-1');
      expect(result).toBe(true);
    });

    it('should return false when user does not have the role', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: { user: { id: 'user-1' }, roles: ['role-2'] },
      });

      const result = await service.verifyRole('user-1', 'guild-1', 'role-1');
      expect(result).toBe(false);
    });

    it('should return false when user is not found (404)', async () => {
      const error: any = new Error('Not found');
      error.response = { status: 404, data: { message: 'Unknown Member' } };
      mockedAxios.get.mockRejectedValueOnce(error);

      const result = await service.verifyRole('user-1', 'guild-1', 'role-1');
      expect(result).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should throw RateLimitException on 429', async () => {
      const error: any = new Error('Rate limited');
      error.response = { status: 429, data: { message: 'Rate limited' } };
      mockedAxios.get.mockRejectedValueOnce(error);

      await expect(service.verifyGuildMember('u', 'g')).rejects.toThrow(RateLimitException);
    });
  });
});
