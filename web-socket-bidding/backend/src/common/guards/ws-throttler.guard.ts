import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { WsException } from '@nestjs/websockets';

/**
 * WebSocket Throttler Guard
 * Prevents clients from sending too many messages in a short period.
 */
@Injectable()
export class WsThrottlerGuard extends ThrottlerGuard {
  async handleRequest(
    context: ExecutionContext,
    limit: number,
    ttl: number,
  ): Promise<boolean> {
    const client = context.switchToWs().getClient();
    const ip =
      client.handshake?.address || client.conn?.remoteAddress || 'unknown';
    const key = this.generateKey(context, ip);

    // increment() now both adds and returns the current count in modern ThrottlerStorage
    const currentCount = await this.storageService.increment(key, ttl);

    if (currentCount.totalHits > limit) {
      throw new WsException('Rate limit exceeded');
    }

    return true;
  }
}
