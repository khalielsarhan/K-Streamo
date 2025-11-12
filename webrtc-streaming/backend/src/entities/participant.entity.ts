import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Room } from './room.entity';

@Entity('streaming_participants')
export class Participant {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  participantId!: string;

  @Column()
  participantName!: string;

  @Column({
    type: 'enum',
    enum: ['host', 'viewer'],
  })
  role!: string;

  @Column({ nullable: true })
  liveKitServerId?: string;

  @Column({
    type: 'simple-array',
    nullable: true,
  })
  tracks?: string[];

  @Column({
    type: 'enum',
    enum: ['connected', 'disconnected', 'reconnecting'],
    default: 'connected',
  })
  status!: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: any;

  @ManyToOne(() => Room, (room: Room) => room.participants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn()
  room!: Room;

  @Column({ type: 'uuid' })
  roomId!: string;

  @CreateDateColumn()
  connectedAt!: Date;
}
