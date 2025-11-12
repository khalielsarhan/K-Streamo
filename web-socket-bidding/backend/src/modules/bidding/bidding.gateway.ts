/**
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 * 
 * BiddingGateway - WebSocket gateway for real-time bidding events.
 * Handles WebSocket connections, bid placement events, and broadcasts updates to all connected clients.
 * Uses socket.io namespace for room-based bidding auctions.
 */

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Logger, UseFilters, UseGuards } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { BiddingService } from './bidding.service';
import { PlaceBidDto } from './dto/place-bid.dto';
import { WsThrottlerGuard } from '../../common/guards/ws-throttler.guard';
import { WsExceptionFilter } from '../../common/filters/ws-exception.filter';

@WebSocketGateway({
  namespace: 'bidding',
  cors: {
    origin: process.env.SOCKET_CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  },
})
@UseFilters(WsExceptionFilter)
@UseGuards(WsThrottlerGuard)
export class BiddingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(BiddingGateway.name);

  constructor(private readonly biddingService: BiddingService) {}

  async handleConnection(client: Socket) {
    try {
      const auctionId = client.handshake.query.auctionId as string;
      
      if (!auctionId) {
        client.disconnect();
        return;
      }

      // Initialize auction if needed
      await this.biddingService.initializeAuction(auctionId);

      // Join room for specific auction
      client.join(`auction:${auctionId}`);
      
      // Send current bid state to newly connected client
      const currentBid = await this.biddingService.getCurrentBid(auctionId);
      client.emit('currentBid', currentBid);

      // Send bid history
      const bidHistory = await this.biddingService.getBidHistory(auctionId);
      client.emit('bidHistory', bidHistory);

      this.logger.log(`Client ${client.id} connected to auction ${auctionId}`);
      
      // Notify others about new connection
      client.to(`auction:${auctionId}`).emit('userJoined', {
        userId: client.id,
        timestamp: new Date(),
      });
    } catch (error) {
      this.logger.error(`Connection error: ${error.message}`);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client ${client.id} disconnected`);
    
    // Notify others about user leaving
    const rooms = Array.from(client.rooms);
    const auctionRooms = rooms.filter((room: string) => room.startsWith('auction:'));
    
    auctionRooms.forEach(room => {
      client.to(room).emit('userLeft', {
        userId: client.id,
        timestamp: new Date(),
      });
    });
  }

  @SubscribeMessage('placeBid')
  async handlePlaceBid(
    @ConnectedSocket() client: Socket,
    @MessageBody() placeBidDto: PlaceBidDto,
  ) {
    try {
      const { auctionId, amount, userId } = placeBidDto;

      // Validate bid amount
      const currentBid = await this.biddingService.getCurrentBid(auctionId);
      if (currentBid && amount <= currentBid.amount) {
        client.emit('bidError', {
          message: 'Bid amount must be higher than current bid',
        });
        return;
      }

      // Place the bid
      const bid = await this.biddingService.placeBid({
        ...placeBidDto,
        socketId: client.id,
      });

      // Broadcast new bid to all clients in the auction room
      this.server.to(`auction:${auctionId}`).emit('newBid', bid);

      this.logger.log(`New bid placed: $${amount} on auction ${auctionId}`);
    } catch (error) {
      this.logger.error(`Bid placement error: ${error.message}`);
      client.emit('bidError', {
        message: 'Failed to place bid',
        error: error.message,
      });
    }
  }

  @SubscribeMessage('joinAuction')
  async handleJoinAuction(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { auctionId: string },
  ) {
    try {
      const { auctionId } = data;
      
      // Leave all auction rooms
      const currentRooms = Array.from(client.rooms);
      const auctionRooms = currentRooms.filter((room: string) => room.startsWith('auction:'));
      auctionRooms.forEach(room => client.leave(room));
      
      // Join new auction room
      client.join(`auction:${auctionId}`);
      
      // Send current state
      const currentBid = await this.biddingService.getCurrentBid(auctionId);
      const bidHistory = await this.biddingService.getBidHistory(auctionId);
      
      client.emit('auctionJoined', {
        auctionId,
        currentBid,
        bidHistory,
      });

      this.logger.log(`Client ${client.id} joined auction ${auctionId}`);
    } catch (error) {
      this.logger.error(`Join auction error: ${error.message}`);
      client.emit('error', {
        message: 'Failed to join auction',
      });
    }
  }
}