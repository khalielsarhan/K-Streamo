/**
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 * 
 * RedisService - Distributed Redis operations with atomic lock support.
 * Implements Lua-based distributed locking for concurrent bid placement.
 * Manages pub/sub for real-time state synchronization across backend instances.
 */

import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private redisClient: Redis;
  private pubClient: Redis;
  private subClient: Redis;

  constructor(private configService: ConfigService) {}

  async onModuleInit() {
    const redisConfig = {
      host: this.configService.get('REDIS_HOST'),
      port: this.configService.get('REDIS_PORT'),
      password: this.configService.get('REDIS_PASSWORD'),
      retryDelayOnFailover: 100,
      maxRetriesPerRequest: 3,
    };

    this.redisClient = new Redis(redisConfig);
    this.pubClient = new Redis(redisConfig);
    this.subClient = new Redis(redisConfig);

    this.redisClient.on('error', (err) => {
      console.error('Redis Client Error', err);
    });

    this.pubClient.on('error', (err) => {
      console.error('Redis Pub Client Error', err);
    });

    this.subClient.on('error', (err) => {
      console.error('Redis Sub Client Error', err);
    });
  }

  async onModuleDestroy() {
    await this.redisClient.quit();
    await this.pubClient.quit();
    await this.subClient.quit();
  }

  // Basic Redis operations
  async get(key: string): Promise<string | null> {
    return this.redisClient.get(key);
  }

  async set(key: string, value: string, expire?: number): Promise<void> {
    if (expire) {
      await this.redisClient.set(key, value, 'EX', expire);
    } else {
      await this.redisClient.set(key, value);
    }
  }

  async del(key: string): Promise<void> {
    await this.redisClient.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.redisClient.exists(key);
    return result === 1;
  }

  // List operations
  async lpush(key: string, value: string): Promise<void> {
    await this.redisClient.lpush(key, value);
  }

  async lrange(key: string, start: number, stop: number): Promise<string[]> {
    return this.redisClient.lrange(key, start, stop);
  }

  async ltrim(key: string, start: number, stop: number): Promise<void> {
    await this.redisClient.ltrim(key, start, stop);
  }

  // Pub/Sub operations
  async publish(channel: string, message: string): Promise<void> {
    await this.pubClient.publish(channel, message);
  }

  async subscribe(channel: string, callback: (message: string) => void): Promise<void> {
    await this.subClient.subscribe(channel);
    this.subClient.on('message', (chn, msg) => {
      if (chn === channel) {
        callback(msg);
      }
    });
  }

  // Distributed lock operations
  async acquireLock(
    key: string,
    value: string,
    ttl: number,
  ): Promise<boolean> {
    const result = await this.redisClient.set(
      key,
      value,
      'EX',
      ttl,
      'NX',
    );
    return result === 'OK';
  }

  async releaseLock(key: string, value: string): Promise<void> {
    // Use Lua script to ensure atomic delete
    const script = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;
    await this.redisClient.eval(script, 1, key, value);
  }

  // Key operations
  async keys(pattern: string): Promise<string[]> {
    return this.redisClient.keys(pattern);
  }

  // Pipeline for batch operations
  pipeline() {
    return this.redisClient.pipeline();
  }

  // Get the underlying Redis client for advanced operations
  getClient(): Redis {
    return this.redisClient;
  }
}