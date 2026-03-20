import {
  Entity,
  Column,
  PrimaryColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Quest } from './quest.entity';

@Entity('user_quests')
export class UserQuest {
  @PrimaryColumn({ name: 'user_id', type: 'varchar', length: 44 })
  userId: string;

  @PrimaryColumn({ name: 'quest_id', type: 'varchar', length: 44 })
  questId: string;

  @Column({ name: 'social_id', type: 'varchar', length: 255, nullable: true })
  socialId: string | null;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @ManyToOne(() => Quest)
  @JoinColumn({ name: 'quest_id' })
  quest: Quest;
}
