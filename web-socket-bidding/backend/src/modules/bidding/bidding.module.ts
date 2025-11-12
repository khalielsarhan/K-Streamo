import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BiddingGateway } from './bidding.gateway';
import { BiddingService } from './bidding.service';
import { Bid } from './entities/bid.entity';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [TypeOrmModule.forFeature([Bid]), RedisModule],
  providers: [BiddingGateway, BiddingService],
  exports: [BiddingService],
})
export class BiddingModule {}
