import { XQuestService } from '../../src/services/quest/x-quest.service';
import { SocialQuestModuleOptions } from '../../src/interfaces/social-quest-options.interface';
import { RateLimitException } from '../../src/exceptions/rate-limit.exception';

jest.mock('axios');
import axios from 'axios';
const mockedAxios = axios as jest.Mocked<typeof axios>;

const makeOptions = (overrides?: Partial<SocialQuestModuleOptions['twitterapiIo']>): SocialQuestModuleOptions => ({
  twitter: { clientId: '', clientSecret: '', callbackUrl: '' },
  twitterapiIo: { apiKey: 'test-key', ...overrides },
  discord: { botToken: '', clientId: '', clientSecret: '', callbackUrl: '' },
});

describe('XQuestService', () => {
  let service: XQuestService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new XQuestService(makeOptions());
  });

  describe('verifyFollow', () => {
    it('should return true when user is in followers list (username match)', async () => {
      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { users: [{ username: 'TargetBrand', id: '111' }] },
      });

      const result = await service.verifyFollow('111', 'targetbrand');
      expect(result).toBe(true);
    });

    it('should return false when user is not in followers list', async () => {
      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { users: [{ username: 'SomeoneElse', id: '222' }] },
      });

      const result = await service.verifyFollow('111', 'targetbrand');
      expect(result).toBe(false);
    });

    it('should return true when API returns isFollowing boolean', async () => {
      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { isFollowing: true },
      });

      const result = await service.verifyFollow('111', 'targetbrand');
      expect(result).toBe(true);
    });
  });

  describe('verifyRepost', () => {
    it('should return true when user is in retweeters list', async () => {
      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { users: [{ id: 'user-1' }, { id: 'user-2' }] },
      });

      const result = await service.verifyRepost('user-1', 'tweet-123');
      expect(result).toBe(true);
    });

    it('should return false when user is not in retweeters list', async () => {
      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { users: [{ id: 'user-2' }] },
      });

      const result = await service.verifyRepost('user-1', 'tweet-123');
      expect(result).toBe(false);
    });
  });

  describe('verifyQuote', () => {
    it('should return true when user quoted the tweet', async () => {
      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { tweets: [{ user: { id: 'user-1' } }] },
      });

      const result = await service.verifyQuote('user-1', 'tweet-123');
      expect(result).toBe(true);
    });

    it('should return false when user did not quote the tweet', async () => {
      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { tweets: [{ user: { id: 'user-other' } }] },
      });

      const result = await service.verifyQuote('user-1', 'tweet-123');
      expect(result).toBe(false);
    });
  });

  describe('verifyLike', () => {
    it('should return true when user is in likers list (Twitter v2)', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: { data: [{ id: 'user-1' }] },
      });

      const result = await service.verifyLike('user-1', 'tweet-123', 'access-token');
      expect(result).toBe(true);

      expect(mockedAxios.get).toHaveBeenCalledWith(
        'https://api.twitter.com/2/tweets/tweet-123/liking_users',
        expect.objectContaining({
          headers: { Authorization: 'Bearer access-token' },
        }),
      );
    });

    it('should return false when user is not in likers list', async () => {
      mockedAxios.get.mockResolvedValueOnce({
        data: { data: [] },
      });

      const result = await service.verifyLike('user-1', 'tweet-123', 'access-token');
      expect(result).toBe(false);
    });

    it('should throw RateLimitException on 429 from Twitter v2', async () => {
      const error: any = new Error('Rate limited');
      error.response = { status: 429 };
      mockedAxios.get.mockRejectedValueOnce(error);

      await expect(service.verifyLike('u', 't', 'tok')).rejects.toThrow(RateLimitException);
    });
  });

  describe('error handling', () => {
    it('should throw RateLimitException on 429', async () => {
      (mockedAxios.request as jest.Mock).mockRejectedValueOnce({
        response: { status: 429 },
      });

      await expect(service.verifyFollow('u', 't')).rejects.toThrow(RateLimitException);
    });
  });

  describe('custom endpoints', () => {
    it('should use custom endpoint for verifyFollow', async () => {
      const customService = new XQuestService(
        makeOptions({ endpoints: { verifyFollow: '/custom/follow' } }),
      );

      (mockedAxios.request as jest.Mock).mockResolvedValueOnce({
        data: { isFollowing: true },
      });

      await customService.verifyFollow('u', 't');

      expect(mockedAxios.request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: expect.stringContaining('/custom/follow'),
        }),
      );
    });
  });
});
