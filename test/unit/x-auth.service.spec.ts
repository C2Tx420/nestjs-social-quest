import * as crypto from 'crypto';
import { XAuthService } from '../../src/services/auth/x-auth.service';
import { SocialQuestModuleOptions } from '../../src/interfaces/social-quest-options.interface';
import { SocialQuestException } from '../../src/exceptions/social-quest.exception';

jest.mock('axios');
import axios from 'axios';
const mockedAxios = axios as jest.Mocked<typeof axios>;

const mockOptions: SocialQuestModuleOptions = {
  twitter: {
    clientId: 'test-client-id',
    clientSecret: 'test-client-secret',
    callbackUrl: 'http://localhost:3000/auth/twitter/callback',
  },
  twitterapiIo: { apiKey: 'test-api-key' },
  discord: {
    botToken: 'test-bot-token',
    clientId: 'discord-client-id',
    clientSecret: 'discord-client-secret',
    callbackUrl: 'http://localhost:3000/auth/discord/callback',
  },
};

describe('XAuthService', () => {
  let service: XAuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new XAuthService(mockOptions);
  });

  describe('generateAuthUrl', () => {
    it('should return a valid Twitter OAuth 2.0 PKCE URL', () => {
      const url = service.generateAuthUrl('test-state', 'test-challenge');

      expect(url).toContain('https://twitter.com/i/oauth2/authorize');
      expect(url).toContain('client_id=test-client-id');
      expect(url).toContain('state=test-state');
      expect(url).toContain('code_challenge=test-challenge');
      expect(url).toContain('code_challenge_method=S256');
      expect(url).toContain('response_type=code');
    });

    it('should encode custom scopes', () => {
      const url = service.generateAuthUrl('s', 'c', ['tweet.read', 'offline.access']);
      expect(url).toContain(encodeURIComponent('tweet.read offline.access'));
    });
  });

  describe('generatePKCE', () => {
    it('should return a codeVerifier and codeChallenge', () => {
      const { codeVerifier, codeChallenge } = service.generatePKCE();

      expect(codeVerifier).toBeDefined();
      expect(codeChallenge).toBeDefined();
      expect(codeVerifier.length).toBeGreaterThan(0);
      expect(codeChallenge.length).toBeGreaterThan(0);
    });

    it('should produce a challenge that is the base64url-encoded SHA256 of the verifier', () => {
      const { codeVerifier, codeChallenge } = service.generatePKCE();

      const expected = crypto
        .createHash('sha256')
        .update(codeVerifier)
        .digest('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

      expect(codeChallenge).toBe(expected);
    });
  });

  describe('handleCallback', () => {
    it('should exchange code for access token and return user info', async () => {
      mockedAxios.post.mockResolvedValueOnce({
        data: {
          access_token: 'access-token-123',
          refresh_token: 'refresh-token-456',
          expires_in: 7200,
        },
      });
      mockedAxios.get.mockResolvedValueOnce({
        data: { data: { id: 'user-id-789', username: 'testuser' } },
      });

      const result = await service.handleCallback('auth-code', 'code-verifier');

      expect(result).toEqual({
        accessToken: 'access-token-123',
        refreshToken: 'refresh-token-456',
        expiresIn: 7200,
        userId: 'user-id-789',
        username: 'testuser',
      });

      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://api.twitter.com/2/oauth2/token',
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Content-Type': 'application/x-www-form-urlencoded',
          }),
        }),
      );
    });

    it('should throw SocialQuestException on API error', async () => {
      mockedAxios.post.mockRejectedValueOnce({
        response: { data: { error_description: 'Invalid code' } },
      });

      await expect(service.handleCallback('bad-code', 'verifier')).rejects.toThrow(
        SocialQuestException,
      );
    });
  });
});
