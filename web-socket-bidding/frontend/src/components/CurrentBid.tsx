import React from 'react';
import { Bid } from '../types/bid.types';

interface CurrentBidProps {
  currentBid: Bid | null;
}

export const CurrentBid: React.FC<CurrentBidProps> = ({ currentBid }) => {
  const formatTime = (timestamp: string | Date) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Current Bid
      </h3>
      
      {currentBid ? (
        <div className="text-center">
          <div className="text-3xl font-bold text-gray-900 mb-2">
            ${currentBid.amount.toFixed(2)}
          </div>
          
          <div className="text-sm text-gray-600 mb-4">
            <div>By: {currentBid.userId}</div>
            <div>At: {formatTime(currentBid.timestamp)}</div>
          </div>
          
          <div className="bg-green-50 border border-green-200 rounded-md p-3">
            <div className="flex items-center justify-center">
              <svg className="w-4 h-4 text-green-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
              </svg>
              <span className="text-green-800 font-medium">Active Bid</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-6">
          <div className="text-2xl font-bold text-gray-300 mb-2">
            $0.00
          </div>
          <p className="text-gray-500">No bids yet</p>
          <div className="mt-4 bg-yellow-50 border border-yellow-200 rounded-md p-3">
            <div className="flex items-center justify-center">
              <svg className="w-4 h-4 text-yellow-500 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="text-yellow-800">Be the first to bid!</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};