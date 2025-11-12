import React, { useState, useEffect } from 'react';
import { BidForm } from './components/BidForm';
import { BidHistory } from './components/BidHistory';
import { CurrentBid } from './components/CurrentBid';
import { ConnectionStatus } from './components/ConnectionStatus';
import { useBidding } from './hooks/useBidding';
import './App.css';

const App: React.FC = () => {
  const [auctionId, setAuctionId] = useState<string>('auction-1');
  const [userId, setUserId] = useState<string>(() => 
    `user-${Math.random().toString(36).substr(2, 9)}`
  );

  const {
    currentBid,
    bidHistory,
    connectionStatus,
    placeBid,
    joinAuction,
    error,
  } = useBidding();

  useEffect(() => {
    joinAuction(auctionId, userId);
  }, [auctionId, userId, joinAuction]);

  const handlePlaceBid = (amount: number) => {
    placeBid(auctionId, userId, amount);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Live Bidding System
          </h1>
          <p className="text-lg text-gray-600">
            Real-time auction bidding with WebSockets
          </p>
        </div>

        {/* Connection Status */}
        <div className="mb-6">
          <ConnectionStatus status={connectionStatus} />
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <div className="flex items-center">
              <div className="text-red-600">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
              </div>
              <p className="ml-3 text-red-800">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Current Bid & Bid Form */}
          <div className="lg:col-span-1 space-y-6">
            {/* Current Bid */}
            <CurrentBid currentBid={currentBid} />

            {/* Bid Form */}
            <BidForm 
              onPlaceBid={handlePlaceBid}
              currentBid={currentBid}
              disabled={connectionStatus !== 'connected'}
            />

            {/* User Info */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Your Information
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    User ID
                  </label>
                  <input
                    type="text"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Auction ID
                  </label>
                  <select
                    value={auctionId}
                    onChange={(e) => setAuctionId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="auction-1">Auction 1</option>
                    <option value="auction-2">Auction 2</option>
                    <option value="auction-3">Auction 3</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Bid History */}
          <div className="lg:col-span-2">
            <BidHistory bids={bidHistory} currentUserId={userId} />
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>Rwaj Technical Test - WebSocket Bidding System</p>
        </div>
      </div>
    </div>
  );
};

export default App;