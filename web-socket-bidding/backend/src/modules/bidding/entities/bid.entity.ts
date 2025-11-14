import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('bids')
@Index(['auctionId', 'amount'])
@Index(['userId', 'timestamp'])
export class Bid {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  @Index()
  auctionId: string;

  @Column()
  @Index()
  userId: string;

  @Column('decimal', { precision: 10, scale: 2 })
  amount: number;

  @Column({ nullable: true })
  socketId: string;

  @CreateDateColumn()
  @Index()
  timestamp: Date;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;
}
