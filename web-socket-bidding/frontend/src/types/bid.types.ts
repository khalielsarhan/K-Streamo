export interface Bid {
  id?: string;
  auctionId: string;
  userId: string;
  amount: number;
  timestamp: Date | string;
  socketId?: string;
  metadata?: any;
}

export interface BidHistoryResponse {
  bids: Bid[];
  total: number;
}

export interface AuctionState {
  currentBid: Bid | null;
  bidHistory: Bid[];
  connectedUsers: number;
}

export type ConnectionStatus = 'connected' | 'disconnected' | 'connecting' | 'error';