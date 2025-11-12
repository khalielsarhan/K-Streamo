/**
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 * 
 * LiveKitService - Multi-pod LiveKit coordination and token generation.
 * Manages connections to multiple LiveKit servers, generates access tokens with role-based permissions,
 * and handles room listing across distributed infrastructure.
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AccessToken, RoomServiceClient, TrackSource } from 'livekit-server-sdk';

@Injectable()
export class LiveKitService {
  private readonly logger = new Logger(LiveKitService.name);
  private roomClients: Map<string, RoomServiceClient> = new Map();

  constructor(private configService: ConfigService) {
    this.initializeClients();
  }

  private initializeClients() {
    const servers = this.getLiveKitServers();
    servers.forEach(server => {
      const client = new RoomServiceClient(server.url, server.apiKey, server.apiSecret);
      this.roomClients.set(server.id, client);
    });
  }

  private getLiveKitServers(): Array<{ id: string; url: string; apiKey: string; apiSecret: string }> {
    // Parse LiveKit servers from environment
    const serverCount = parseInt(this.configService.get('LIVEKIT_SERVER_COUNT') || '1', 10);
    const servers: Array<{ id: string; url: string; apiKey: string; apiSecret: string }> = [];

    for (let i = 0; i < serverCount; i++) {
      const prefix = i === 0 ? '' : `_${i + 1}`;
      const url = this.configService.get(`LIVEKIT_URL${prefix}`);
      const apiKey = this.configService.get(`LIVEKIT_API_KEY${prefix}`);
      const apiSecret = this.configService.get(`LIVEKIT_API_SECRET${prefix}`);

      if (url && apiKey && apiSecret) {
        servers.push({
          id: `livekit-${i}`,
          url,
          apiKey,
          apiSecret,
        });
      }
    }

    return servers;
  }

  /**
   * Generate access token for a participant
   */
  async generateToken(
  roomName: string,
  participantName: string,
  canPublish: boolean = false,
): Promise<string> {
  const apiKey = this.configService.get('LIVEKIT_API_KEY');
  const apiSecret = this.configService.get('LIVEKIT_API_SECRET');

  const token = new AccessToken(apiKey, apiSecret);
  token.addGrant({
    room: roomName,
    roomJoin: true,
    canPublish,
    canPublishData: true,
    canSubscribe: true,
    canPublishSources: ['camera', 'microphone', 'screen_share'] as unknown as TrackSource[],
  });

  token.identity = participantName;
  token.metadata = JSON.stringify({
    participantName,
    timestamp: new Date().toISOString(),
  });

  return await token.toJwt(); 
}

  /**
   * Get list of rooms from all LiveKit servers
   */
  async listRooms(serverId?: string): Promise<any[]> {
    const servers = serverId ? [serverId] : Array.from(this.roomClients.keys());
    const allRooms: any[] = [];

    for (const id of servers) {
      const client = this.roomClients.get(id);
      if (client) {
        try {
          const rooms = await client.listRooms();
          allRooms.push(
            ...rooms.map(room => ({
              ...room,
              serverId: id,
            })),
          );
        } catch (error) {
          this.logger.error(`Failed to list rooms from server ${id}:`, error);
        }
      }
    }

    return allRooms;
  }

  /**
   * Get participants in a room
   */
  async listParticipants(
    roomName: string,
    serverId: string,
  ): Promise<any[]> {
    const client = this.roomClients.get(serverId);
    if (!client) {
      throw new Error(`LiveKit server ${serverId} not found`);
    }

    return await client.listParticipants(roomName);
  }

  /**
   * Remove participant from room
   */
  async removeParticipant(
    roomName: string,
    participantId: string,
    serverId: string,
  ): Promise<void> {
    const client = this.roomClients.get(serverId);
    if (!client) {
      throw new Error(`LiveKit server ${serverId} not found`);
    }

    await client.removeParticipant(roomName, participantId);
  }

  /**
   * Delete room from all servers
   */
  async deleteRoom(roomName: string): Promise<void> {
    for (const [serverId, client] of this.roomClients.entries()) {
      try {
        await client.deleteRoom(roomName);
      } catch (error) {
        this.logger.warn(`Failed to delete room from server ${serverId}:`, error);
      }
    }
  }

  /**
   * Get selected LiveKit server for participant (load balancing)
   */
  selectLiveKitServer(participantRole: 'host' | 'viewer'): string {
    const servers = Array.from(this.roomClients.keys());
    if (servers.length === 0) {
      throw new Error('No LiveKit servers available');
    }

    // For host, use first server
    if (participantRole === 'host') {
      return servers[0];
    }

    // For viewers, use least loaded server
    return servers[Math.floor(Math.random() * servers.length)];
  }

  /**
   * Get server configuration
   */
  getServerConfig() {
    const apiKey = this.configService.get('LIVEKIT_API_KEY');
    const url = this.configService.get('LIVEKIT_URL');

    return {
      url,
      apiKey,
      serverCount: this.roomClients.size,
    };
  }
}
