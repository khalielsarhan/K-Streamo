/**
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 *
 * BiddingService - Core business logic for real-time bidding system.
 * Handles bid placement with distributed locking, Redis caching, and PostgreSQL persistence.
 * Uses atomic operations to prevent race conditions in multi-instance setup.
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RedisService } from '../redis/redis.service';
import { Bid } from './entities/bid.entity';
import { PlaceBidDto } from './dto/place-bid.dto';

@Injectable()
export class BiddingService {
  private readonly logger = new Logger(BiddingService.name);
  private readonly CURRENT_BID_KEY = 'bidding:current:';
  private readonly BID_HISTORY_KEY = 'bidding:history:';
  private readonly BID_LOCK_KEY = 'bidding:lock:';

  constructor(
    @InjectRepository(Bid)
    private bidRepository: Repository<Bid>,
    private redisService: RedisService,
  ) {}

  /**
   * Place a new bid with distributed lock to prevent race conditions
   */
  async placeBid(bidData: PlaceBidDto & { socketId: string }): Promise<Bid> {
    const { auctionId, userId, amount, socketId } = bidData;
    const lockKey = `${this.BID_LOCK_KEY}${auctionId}`;
    const lockValue = `${socketId}-${Date.now()}`;
    const lockTTL = 5; // 5 seconds

    // Attempt to acquire distributed lock
    const lockAcquired = await this.redisService.acquireLock(
      lockKey,
      lockValue,
      lockTTL,
    );

    if (!lockAcquired) {
      throw new Error('Could not acquire lock for bid placement');
    }

    try {
      // Check current bid after acquiring lock
      const currentBid = await this.getCurrentBid(auctionId);
      if (currentBid && amount <= currentBid.amount) {
        throw new Error('Bid amount must be higher than current bid');
      }

      // Create and save bid to database
      const bid = this.bidRepository.create({
        auctionId,
        userId,
        amount,
        socketId,
      });

      const savedBid = await this.bidRepository.save(bid);

      // Update current bid in Redis
      await this.redisService.set(
        `${this.CURRENT_BID_KEY}${auctionId}`,
        JSON.stringify(savedBid),
        3600, // 1 hour TTL
      );

      // Add to bid history in Redis (as a list)
      await this.redisService.lpush(
        `${this.BID_HISTORY_KEY}${auctionId}`,
        JSON.stringify(savedBid),
      );

      this.logger.log(
        `Bid placed successfully: ${amount} by ${userId} on auction ${auctionId}`,
      );
      return savedBid;
    } finally {
      // Release the lock
      await this.redisService.releaseLock(lockKey, lockValue);
    }
  }

  /**
   * Get current highest bid for an auction
   */
  async getCurrentBid(auctionId: string): Promise<Bid | null> {
    const cacheKey = `${this.CURRENT_BID_KEY}${auctionId}`;

    // Try to get from Redis cache first
    const cachedBid = await this.redisService.get(cacheKey);
    if (cachedBid) {
      try {
        return JSON.parse(cachedBid) as Bid;
      } catch (error) {
        this.logger.warn(`Failed to parse cached bid for ${auctionId}`);
      }
    }

    // Fall back to database
    const bid = await this.bidRepository
      .createQueryBuilder('bid')
      .where('bid.auctionId = :auctionId', { auctionId })
      .orderBy('bid.amount', 'DESC')
      .limit(1)
      .getOne();

    // Cache the result
    if (bid) {
      await this.redisService.set(cacheKey, JSON.stringify(bid), 3600);
    }

    return bid || null;
  }

  /**
   * Get bid history for an auction
   */
  async getBidHistory(auctionId: string, limit: number = 20): Promise<Bid[]> {
    const cacheKey = `${this.BID_HISTORY_KEY}${auctionId}`;

    // Try to get from Redis cache
    const cachedHistory = await this.redisService.lrange(
      cacheKey,
      0,
      limit - 1,
    );
    if (cachedHistory && cachedHistory.length > 0) {
      try {
        return cachedHistory
          .map((item) => JSON.parse(item) as Bid)
          .sort(
            (a, b) =>
              new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
          );
      } catch (error) {
        this.logger.warn(`Failed to parse cached bid history for ${auctionId}`);
      }
    }

    // Fall back to database
    const bids = await this.bidRepository
      .createQueryBuilder('bid')
      .where('bid.auctionId = :auctionId', { auctionId })
      .orderBy('bid.timestamp', 'DESC')
      .limit(limit)
      .getMany();

    // Cache the result
    if (bids.length > 0) {
      const pipeline = this.redisService.pipeline();
      bids.forEach((bid) => {
        pipeline.lpush(cacheKey, JSON.stringify(bid));
      });
      pipeline.expire(cacheKey, 3600);
      await pipeline.exec();
    }

    return bids;
  }

  /**
   * Initialize auction state (create initial bid)
   */
  async initializeAuction(
    auctionId: string,
    initialPrice: number = 0,
  ): Promise<Bid> {
    const cacheKey = `${this.CURRENT_BID_KEY}${auctionId}`;

    // Check if already initialized
    const existingBid = await this.getCurrentBid(auctionId);
    if (existingBid) {
      return existingBid;
    }

    // Create initial bid
    const initialBid = this.bidRepository.create({
      auctionId,
      userId: 'SYSTEM',
      amount: initialPrice,
      socketId: 'SYSTEM',
    });

    const savedBid = await this.bidRepository.save(initialBid);

    // Cache it
    await this.redisService.set(cacheKey, JSON.stringify(savedBid), 3600);

    return savedBid;
  }

  /**
   * Get all active auctions (for distributed monitoring)
   */
  async getActiveAuctions(): Promise<string[]> {
    // Get all bid history keys from Redis
    const pattern = `${this.BID_HISTORY_KEY}*`;
    const keys = await this.redisService.keys(pattern);

    return keys.map((key) => key.replace(this.BID_HISTORY_KEY, ''));
  }

  /**
   * Cleanup auction state (useful for testing or resetting)
   */
  async cleanupAuction(auctionId: string): Promise<void> {
    const currentBidKey = `${this.CURRENT_BID_KEY}${auctionId}`;
    const historyKey = `${this.BID_HISTORY_KEY}${auctionId}`;
    const lockKey = `${this.BID_LOCK_KEY}${auctionId}`;

    // Remove from Redis
    await Promise.all([
      this.redisService.del(currentBidKey),
      this.redisService.del(historyKey),
      this.redisService.del(lockKey),
    ]);

    // Remove from database
    await this.bidRepository.delete({ auctionId });

    this.logger.log(`Auction ${auctionId} cleaned up`);
  }
}
