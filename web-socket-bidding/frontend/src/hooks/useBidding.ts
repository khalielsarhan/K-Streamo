/**
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 * 
 * useBidding Hook - React hook managing WebSocket connection lifecycle.
 * Handles socket.io connection, event listeners, bid placement, and automatic reconnection
 * with exponential backoff strategy for network resilience.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Bid } from '../types/bid.types';

interface UseBiddingReturn {
  currentBid: Bid | null;
  bidHistory: Bid[];
  connectionStatus: 'connected' | 'disconnected' | 'connecting' | 'error';
  placeBid: (auctionId: string, userId: string, amount: number) => void;
  joinAuction: (auctionId: string, userId: string) => void;
  error: string | null;
}

export const useBidding = (): UseBiddingReturn => {
  const socketRef = useRef<Socket | null>(null);
  const [currentBid, setCurrentBid] = useState<Bid | null>(null);
  const [bidHistory, setBidHistory] = useState<Bid[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<
    'connected' | 'disconnected' | 'connecting' | 'error'
  >('connecting');
  const [error, setError] = useState<string | null>(null);

  // Initialize socket connection with retry logic
  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000';
    
    const newSocket = io(`${socketUrl}/bidding`, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    // Connection events
    newSocket.on('connect', () => {
      setConnectionStatus('connected');
      setError(null);
      console.log('✓ Connected to bidding server');
    });

    newSocket.on('disconnect', (reason) => {
      setConnectionStatus('disconnected');
      console.log('✗ Disconnected from bidding server:', reason);
    });

    newSocket.on('connect_error', (err) => {
      setConnectionStatus('error');
      setError(`Connection error: ${err.message}`);
      console.error('Connection error:', err);
    });

    newSocket.on('error', (err) => {
      if (typeof err === 'string') {
        setError(err);
      } else if (err && typeof err === 'object') {
        setError(err.message || 'Socket error occurred');
      }
    });

    // Bid events
    newSocket.on('currentBid', (bid: Bid | null) => {
      setCurrentBid(bid);
    });

    newSocket.on('bidHistory', (history: Bid[]) => {
      setBidHistory(Array.isArray(history) ? history : []);
    });

    newSocket.on('newBid', (bid: Bid) => {
      setCurrentBid(bid);
      setBidHistory(prev => [bid, ...prev.slice(0, 49)]);
    });

    newSocket.on('bidError', (errorData: { message: string }) => {
      setError(errorData.message);
    });

    newSocket.on('auctionJoined', (data: {
      auctionId: string;
      currentBid: Bid | null;
      bidHistory: Bid[];
    }) => {
      setCurrentBid(data.currentBid || null);
      setBidHistory(Array.isArray(data.bidHistory) ? data.bidHistory : []);
      setError(null);
    });

    socketRef.current = newSocket;

    return () => {
      newSocket.close();
    };
  }, []);

  const placeBid = useCallback((auctionId: string, userId: string, amount: number) => {
    if (socketRef.current && connectionStatus === 'connected') {
      socketRef.current.emit('placeBid', {
        auctionId,
        userId,
        amount,
      });
      setError(null);
    } else {
      setError('Not connected to bidding server');
    }
  }, [connectionStatus]);

  const joinAuction = useCallback((auctionId: string, userId: string) => {
    if (socketRef.current) {
      socketRef.current.emit('joinAuction', { auctionId });
      setError(null);
    } else {
      setError('Socket not initialized');
    }
  }, []);

  return {
    currentBid,
    bidHistory,
    connectionStatus,
    placeBid,
    joinAuction,
    error,
  };
};