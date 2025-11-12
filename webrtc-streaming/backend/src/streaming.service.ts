/**
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 * 
 * StreamingService - Orchestrates WebRTC streaming room lifecycle.
 * Manages room creation, participant tracking, and coordination with LiveKit servers.
 * Provides distributed viewer load balancing across multiple LiveKit pods.
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './entities/room.entity';
import { Participant } from './entities/participant.entity';
import { LiveKitService } from './livekit.service';

@Injectable()
export class StreamingService {
  private readonly logger = new Logger(StreamingService.name);

  constructor(
    @InjectRepository(Room)
    private roomRepository: Repository<Room>,
    @InjectRepository(Participant)
    private participantRepository: Repository<Participant>,
    private livekitService: LiveKitService,
  ) {}

  /**
   * Create a new streaming room
   */
  async createRoom(roomName: string): Promise<Room> {
    // Check if room already exists
    const existingRoom = await this.roomRepository.findOne({
      where: { roomName },
    });

    if (existingRoom) {
      return existingRoom;
    }

    // Select primary LiveKit server
    const primaryServerId = this.livekitService.selectLiveKitServer('host');
    const servers = Array.from(
      { length: this.livekitService.getServerConfig().serverCount },
      (_, i) => `livekit-${i}`,
    );

    const room = this.roomRepository.create({
      roomName,
      roomId: `room-${Date.now()}`,
      maxParticipants: 100,
      videoCodec: 'vp9',
      audioCodec: 'opus',
      maxBitrate: 5000000,
      liveKitServers: servers,
      primaryLiveKitServer: primaryServerId,
      status: 'active',
    });

    const savedRoom = await this.roomRepository.save(room);
    this.logger.log(`Room created: ${roomName} on server ${primaryServerId}`);

    return savedRoom;
  }

  /**
   * Get or create a room for a participant
   */
  async joinRoom(
    roomName: string,
    participantName: string,
    role: 'host' | 'viewer',
  ): Promise<{
    room: Room;
    token: string;
    serverId: string;
    serverUrl: string;
  }> {
    // Ensure room exists
    let room = await this.roomRepository.findOne({
      where: { roomName },
    });

    if (!room) {
      room = await this.createRoom(roomName);
    }

    // Select LiveKit server for this participant
    const serverId =
      role === 'host' ? room.primaryLiveKitServer : this.livekitService.selectLiveKitServer(role);

    // Generate access token
    const token =  await this.livekitService.generateToken(
      room.roomName,
      participantName,
      role === 'host',
    );

    // Record participant
    const participant = this.participantRepository.create({
      participantId: `${participantName}-${Date.now()}`,
      participantName,
      role,
      liveKitServerId: serverId,
      roomId: room.id,
      status: 'connected',
    });

    await this.participantRepository.save(participant);

    // Update room host if this is the first host
    if (role === 'host' && !room.hostId) {
      room.hostId = participant.participantId;
      await this.roomRepository.save(room);
    }

    this.logger.log(
      `Participant ${participantName} joined room ${roomName} as ${role} on server ${serverId}`,
    );

    return {
      room,
      token,
      serverId,
      serverUrl: this.getServerUrl(serverId),
    };
  }

  /**
   * Get room details with participants
   */
  async getRoom(roomName: string): Promise<{
    room: Room;
    participants: Participant[];
    livekitParticipants: any[];
  } | null> {
    const room = await this.roomRepository.findOne({
      where: { roomName },
      relations: ['participants'],
    });

    if (!room) {
      return null;
    }

    // Get participants from LiveKit server
    let livekitParticipants: any[] = [];
    try {
      if (room.primaryLiveKitServer) {
        livekitParticipants = await this.livekitService.listParticipants(
          room.roomName,
          room.primaryLiveKitServer,
        );
      }
    } catch (error) {
      this.logger.warn(`Failed to fetch participants from LiveKit: ${error}`);
    }

    return {
      room,
      participants: room.participants,
      livekitParticipants,
    };
  }

  /**
   * List all active rooms
   */
  async listRooms(): Promise<Room[]> {
    return this.roomRepository.find({
      where: { status: 'active' },
      relations: ['participants'],
    });
  }

  /**
   * Leave room
   */
  async leaveRoom(roomName: string, participantName: string): Promise<void> {
    const room = await this.roomRepository.findOne({
      where: { roomName },
    });

    if (!room) {
      return;
    }

    // Remove participant from database
    const participant = await this.participantRepository.findOne({
      where: {
        roomId: room.id,
        participantName,
      },
    });

    if (participant) {
      await this.participantRepository.remove(participant);
      this.logger.log(`Participant ${participantName} left room ${roomName}`);
    }

    // Check if room is empty and cleanup
    const remainingParticipants = await this.participantRepository.count({
      where: { roomId: room.id },
    });

    if (remainingParticipants === 0) {
      await this.cleanupRoom(room.roomName);
    }
  }

  /**
   * Cleanup room when no participants remain
   */
  private async cleanupRoom(roomName: string): Promise<void> {
    const room = await this.roomRepository.findOne({
      where: { roomName },
    });

    if (room) {
      // Delete from LiveKit
      await this.livekitService.deleteRoom(room.roomName);

      // Archive room in database
      room.status = 'archived';
      await this.roomRepository.save(room);

      this.logger.log(`Room archived: ${roomName}`);
    }
  }

  /**
   * Get server URL for a given server ID
   */
  private getServerUrl(serverId: string): string {
    // In production, this would be configured per server
    const config = this.livekitService.getServerConfig();
    return config.url || 'http://localhost:7880';
  }

  /**
   * Get server configuration
   */
  getServerConfig() {
    return this.livekitService.getServerConfig();
  }
}
