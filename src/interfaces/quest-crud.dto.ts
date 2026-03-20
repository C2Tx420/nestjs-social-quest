export class CreateQuestDto {
  id: string;
  name: string;
  type: string;
  metadata?: Record<string, any>;
  url?: string;
  point?: number;
}

export class UpdateQuestDto {
  name?: string;
  type?: string;
  metadata?: Record<string, any>;
  url?: string;
  point?: number;
}

export class SubmitQuestDto {
  questId: string;
  userId: string;
  socialId?: string;
  mockVerify?: boolean;
  accessToken?: string;
}
