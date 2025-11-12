/**
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 * 
 * StreamingController - REST API endpoints for WebRTC streaming.
 * Provides APIs for room creation, participant joining, room listing, and configuration.
 * Coordinates with LiveKit backend for token generation and multi-pod distribution.
 */

import { Controller, Post, Get, Body, Param, Delete, Logger } from '@nestjs/common';
import { StreamingService } from './streaming.service';

@Controller('api/streaming')
export class StreamingController {
  private readonly logger = new Logger(StreamingController.name);

  constructor(private streamingService: StreamingService) {}

  /**
   * Create a new streaming room
   */
  @Post('rooms')
  async createRoom(@Body() body: { roomName: string }) {
    try {
      const room = await this.streamingService.createRoom(body.roomName);
      return {
        success: true,
        data: room,
      };
    } catch (error) {
      this.logger.error('Failed to create room:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create room',
      };
    }
  }

  /**
   * Join a room as host or viewer
   */
  @Post('rooms/join')
  async joinRoom(
    @Body()
    body: {
      roomName: string;
      participantName: string;
      role: 'host' | 'viewer';
    },
  ) {
    try {
      const result = await this.streamingService.joinRoom(
        body.roomName,
        body.participantName,
        body.role,
      );

      return {
        success: true,
        data: {
          room: result.room,
          token: result.token,
          serverId: result.serverId,
          serverUrl: result.serverUrl,
          wsUrl: result.serverUrl.replace('http://', 'ws://'),
        },
      };
    } catch (error) {
      this.logger.error('Failed to join room:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to join room',
      };
    }
  }

  /**
   * Get room details
   */
  @Get('rooms/:roomName')
  async getRoom(@Param('roomName') roomName: string) {
    try {
      const result = await this.streamingService.getRoom(roomName);

      if (!result) {
        return {
          success: false,
          error: 'Room not found',
        };
      }

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      this.logger.error('Failed to get room:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get room',
      };
    }
  }

  /**
   * List all active rooms
   */
  @Get('rooms')
  async listRooms() {
    try {
      const rooms = await this.streamingService.listRooms();
      return {
        success: true,
        data: rooms,
      };
    } catch (error) {
      this.logger.error('Failed to list rooms:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list rooms',
      };
    }
  }

  /**
   * Leave room
   */
  @Delete('rooms/:roomName/participants/:participantName')
  async leaveRoom(
    @Param('roomName') roomName: string,
    @Param('participantName') participantName: string,
  ) {
    try {
      await this.streamingService.leaveRoom(roomName, participantName);
      return {
        success: true,
        message: 'Left room successfully',
      };
    } catch (error) {
      this.logger.error('Failed to leave room:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to leave room',
      };
    }
  }

  /**
   * Get server configuration
   */
  @Get('config')
  getConfig() {
    try {
      const config = this.streamingService.getServerConfig();
      return {
        success: true,
        data: config,
      };
    } catch (error) {
      this.logger.error('Failed to get config:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get config',
      };
    }
  }
}
