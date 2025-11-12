import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StreamingController } from './streaming.controller';
import { StreamingService } from './streaming.service';
import { LiveKitService } from './livekit.service';
import { Room } from './entities/room.entity';
import { Participant } from './entities/participant.entity';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env.development',
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST || 'localhost',
      port: parseInt(process.env.DATABASE_PORT) || 5432,
      username: process.env.DATABASE_USER || 'streaming_user',
      password: process.env.DATABASE_PASSWORD || 'password',
      database: process.env.DATABASE_NAME || 'streaming_db',
      entities: [Room, Participant],
      synchronize: true,
    }),
    TypeOrmModule.forFeature([Room, Participant]),
  ],
  controllers: [StreamingController],
  providers: [StreamingService, LiveKitService],
})
export class AppModule {}
