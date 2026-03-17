import { DiscordAuthService } from '../../src/services/auth/discord-auth.service';
import { SocialQuestModuleOptions } from '../../src/interfaces/social-quest-options.interface';
import { SocialQuestException } from '../../src/exceptions/social-quest.exception';

jest.mock('axios');
import axios from 'axios';
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockOptions: SocialQuestModuleOptions = {
  twitter: {
    clientId: 'x-id',
    clientSecret: 'x-secret',
    callbackUrl: 'http://localhost/cb',
  },
  twitterapiIo: { apiKey: 'key' },
  discord: {
    botToken: 'bot-token',
    clientId: 'discord-client-id',
    clientSecret: 'discord-client-secret',
    callbackUrl: 'http://localhost:3000/auth/discord/callback',
  },
};

describe('DiscordAuthService', () => {
  let service: DiscordAuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new DiscordAuthService(mockOptions);
  });

  describe('generateAuthUrl', () => {
    it('should return a valid Discord OAuth2 URL', () => {
      const url = service.generateAuthUrl('test-state');

      expect(url).toContain('https://discord.com/api/oauth2/authorize');
      expect(url).toContain('client_id=discord-client-id');
      expect(url).toContain('state=test-state');
      expect(url).toContain('response_type=code');
    });

    it('should encode custom scopes', () => {
      const url = service.generateAuthUrl('s', ['identify', 'email']);
      expect(url).toContain(encodeURIComponent('identify email'));
    });
  });

  describe('handleCallback', () => {
    it('should exchange code for token and return user info', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'discord-access',
          refresh_token: 'discord-refresh',
          expires_in: 604800,
        },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: { id: 'discord-user-id', username: 'discorduser' },
      });

      const result = await service.handleCallback('auth-code');

      expect(result).toEqual({
        accessToken: 'discord-access',
        refreshToken: 'discord-refresh',
        expiresIn: 604800,
        userId: 'discord-user-id',
        username: 'discorduser',
      });
    });

    it('should throw SocialQuestException on API error', async () => {
      mockedAxios.post.mockRejectedValueOnce({
        response: { data: { error_description: 'Invalid grant' } },
      });

      await expect(service.handleCallback('bad')).rejects.toThrow(SocialQuestException);
    });
  });
});
