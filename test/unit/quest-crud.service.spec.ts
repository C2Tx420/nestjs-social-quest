import { QuestCrudService } from '../../src/services/quest/quest-crud.service';
import { Quest } from '../../src/entities/quest.entity';
import { UserQuest } from '../../src/entities/user-quest.entity';
import { SocialQuestException } from '../../src/exceptions/social-quest.exception';

// Mock repositories
const mockQuestRepo = {
  create: jest.fn((dto) => ({ ...dto })),
  save: jest.fn((entity) => Promise.resolve({ ...entity })),
  find: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
};

const mockUserQuestRepo = {
  create: jest.fn((dto) => ({ ...dto })),
  save: jest.fn((entity) => Promise.resolve({ ...entity, completedAt: new Date() })),
  findOne: jest.fn(),
};

const mockXQuestService = {
  verifyFollow: jest.fn(),
  verifyRepost: jest.fn(),
  verifyQuote: jest.fn(),
  verifyLike: jest.fn(),
};

const mockDiscordQuestService = {
  verifyGuildMember: jest.fn(),
  verifyRole: jest.fn(),
};

const mockTelegramQuestService = {
  verifyChatMember: jest.fn(),
};

describe('QuestCrudService', () => {
  let service: QuestCrudService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new QuestCrudService(
      mockQuestRepo as any,
      mockUserQuestRepo as any,
      mockXQuestService as any,
      mockDiscordQuestService as any,
      mockTelegramQuestService as any,
    );
  });

  describe('create', () => {
    it('should create a quest with metadata', async () => {
      const dto = { id: 'q1', name: 'Follow X', type: 'x_follow', metadata: { targetUsername: 'elonmusk' }, point: 10 };
      const result = await service.create(dto);

      expect(mockQuestRepo.create).toHaveBeenCalledWith(expect.objectContaining({
        id: 'q1', type: 'x_follow', metadata: { targetUsername: 'elonmusk' },
      }));
      expect(result.id).toBe('q1');
    });
  });

  describe('findAll', () => {
    it('should return all quests', async () => {
      mockQuestRepo.find.mockResolvedValueOnce([{ id: 'q1' }]);
      const result = await service.findAll();
      expect(result).toHaveLength(1);
    });

    it('should filter by type', async () => {
      mockQuestRepo.find.mockResolvedValueOnce([]);
      await service.findAll({ type: 'x_follow' });
      expect(mockQuestRepo.find).toHaveBeenCalledWith({ where: { type: 'x_follow' } });
    });
  });

  describe('findById', () => {
    it('should return a quest by id', async () => {
      mockQuestRepo.findOne.mockResolvedValueOnce({ id: 'q1' });
      const result = await service.findById('q1');
      expect(result.id).toBe('q1');
    });

    it('should throw if not found', async () => {
      mockQuestRepo.findOne.mockResolvedValueOnce(null);
      await expect(service.findById('missing')).rejects.toThrow(SocialQuestException);
    });
  });

  describe('update', () => {
    it('should update a quest', async () => {
      mockQuestRepo.findOne.mockResolvedValueOnce({ id: 'q1', name: 'Old', point: 0 });
      await service.update('q1', { name: 'New', point: 20 });
      expect(mockQuestRepo.save).toHaveBeenCalledWith(expect.objectContaining({ name: 'New', point: 20 }));
    });
  });

  describe('delete', () => {
    it('should remove a quest', async () => {
      mockQuestRepo.findOne.mockResolvedValueOnce({ id: 'q1' });
      await service.delete('q1');
      expect(mockQuestRepo.remove).toHaveBeenCalled();
    });
  });

  describe('submitQuest', () => {
    beforeEach(() => {
      mockUserQuestRepo.findOne.mockResolvedValue(null);
    });

    it('should verify and complete x_follow quest', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q1', type: 'x_follow', metadata: { targetUsername: 'targetuser' } });
      mockXQuestService.verifyFollow.mockResolvedValueOnce(true);

      const result = await service.submitQuest({
        questId: 'q1', userId: 'u1', socialId: 'social-1',
      });

      expect(mockXQuestService.verifyFollow).toHaveBeenCalledWith('social-1', 'targetuser');
      expect(result.completedAt).toBeDefined();
    });

    it('should skip verification when mockVerify is true', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q1', type: 'x_follow', metadata: { targetUsername: 'x' } });

      const result = await service.submitQuest({
        questId: 'q1', userId: 'u1', socialId: 'social-1', mockVerify: true,
      });

      expect(mockXQuestService.verifyFollow).not.toHaveBeenCalled();
      expect(result.completedAt).toBeDefined();
    });

    it('should throw when verification fails', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q1', type: 'x_follow', metadata: { targetUsername: 'x' } });
      mockXQuestService.verifyFollow.mockResolvedValueOnce(false);

      await expect(
        service.submitQuest({ questId: 'q1', userId: 'u1', socialId: 'social-1' }),
      ).rejects.toThrow('Quest verification failed');
    });

    it('should return existing completed quest without re-verifying', async () => {
      const existing = { userId: 'u1', questId: 'q1', completedAt: new Date() };
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q1', type: 'x_follow', metadata: {} });
      mockUserQuestRepo.findOne.mockResolvedValueOnce(existing);

      const result = await service.submitQuest({
        questId: 'q1', userId: 'u1', socialId: 'social-1',
      });

      expect(mockXQuestService.verifyFollow).not.toHaveBeenCalled();
      expect(result).toEqual(existing);
    });

    it('should dispatch x_like with accessToken and tweetId from metadata', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q2', type: 'x_like', metadata: { tweetId: 'tweet-99' } });
      mockXQuestService.verifyLike.mockResolvedValueOnce(true);

      await service.submitQuest({
        questId: 'q2', userId: 'u1', socialId: 'social-1', accessToken: 'tok',
      });

      expect(mockXQuestService.verifyLike).toHaveBeenCalledWith('social-1', 'tweet-99', 'tok');
    });

    it('should throw when x_like is missing accessToken', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q2', type: 'x_like', metadata: { tweetId: 'tweet-99' } });

      await expect(
        service.submitQuest({ questId: 'q2', userId: 'u1', socialId: 'social-1' }),
      ).rejects.toThrow('accessToken is required');
    });

    it('should dispatch discord_role with guildId and roleId from metadata', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q3', type: 'discord_role', metadata: { guildId: 'guild-1', roleId: 'role-1' } });
      mockDiscordQuestService.verifyRole.mockResolvedValueOnce(true);

      await service.submitQuest({
        questId: 'q3', userId: 'u1', socialId: 'social-1',
      });

      expect(mockDiscordQuestService.verifyRole).toHaveBeenCalledWith('social-1', 'guild-1', 'role-1');
    });

    it('should dispatch telegram_member with chatId from metadata', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q4', type: 'telegram_member', metadata: { chatId: '@mychan' } });
      mockTelegramQuestService.verifyChatMember.mockResolvedValueOnce(true);

      await service.submitQuest({
        questId: 'q4', userId: 'u1', socialId: '123456',
      });

      expect(mockTelegramQuestService.verifyChatMember).toHaveBeenCalledWith(123456, '@mychan');
    });

    it('should throw on unknown quest type', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q5', type: 'unknown_type', metadata: {} });

      await expect(
        service.submitQuest({ questId: 'q5', userId: 'u1', socialId: 's' }),
      ).rejects.toThrow('Unknown quest type');
    });

    it('should throw when required metadata field is missing', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q6', type: 'x_follow', metadata: {} });

      await expect(
        service.submitQuest({ questId: 'q6', userId: 'u1', socialId: 's' }),
      ).rejects.toThrow('missing required field "targetUsername"');
    });

    it('should throw when metadata is null', async () => {
      mockQuestRepo.findOne.mockResolvedValue({ id: 'q7', type: 'x_follow', metadata: null });

      await expect(
        service.submitQuest({ questId: 'q7', userId: 'u1', socialId: 's' }),
      ).rejects.toThrow('missing required field "targetUsername"');
    });
  });
});
