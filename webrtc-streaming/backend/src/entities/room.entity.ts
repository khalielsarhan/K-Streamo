import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { Participant } from './participant.entity';

@Entity('streaming_rooms')
export class Room {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  roomName: string;

  @Column()
  roomId: string;

  @Column()
  maxParticipants: number;

  @Column()
  videoCodec: string;

  @Column()
  audioCodec: string;

  @Column()
  maxBitrate: number;

  @Column({ nullable: true })
  hostId: string;

  @Column({
    type: 'simple-array',
    nullable: true,
  })
  liveKitServers: string[];

  @Column({ nullable: true })
  primaryLiveKitServer: string;

  @Column({
    type: 'enum',
    enum: ['active', 'inactive', 'archived'],
    default: 'active',
  })
  status: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any;

  @OneToMany(() => Participant, participant => participant.room)
  participants: Participant[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
