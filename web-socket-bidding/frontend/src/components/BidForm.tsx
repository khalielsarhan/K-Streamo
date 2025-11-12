import React, { useState } from 'react';
import { Bid } from '../types/bid.types';

interface BidFormProps {
  onPlaceBid: (amount: number) => void;
  currentBid: Bid | null;
  disabled: boolean;
}

export const BidForm: React.FC<BidFormProps> = ({
  onPlaceBid,
  currentBid,
  disabled,
}) => {
  const [bidAmount, setBidAmount] = useState<string>('');
  const [quickBidAmount, setQuickBidAmount] = useState<number>(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const amount = quickBidAmount || parseFloat(bidAmount);
    if (amount && amount > (currentBid?.amount || 0)) {
      onPlaceBid(amount);
      setBidAmount('');
      setQuickBidAmount(0);
    }
  };

  const quickBidIncrements = [10, 25, 50, 100];

  const minimumBid = (currentBid?.amount || 0) + 1;

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Place a Bid
      </h3>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Quick Bid Buttons */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Quick Bid
          </label>
          <div className="grid grid-cols-2 gap-2">
            {quickBidIncrements.map((increment) => (
              <button
                key={increment}
                type="button"
                onClick={() => setQuickBidAmount((currentBid?.amount || 0) + increment)}
                disabled={disabled}
                className={`px-3 py-2 text-sm font-medium rounded-md ${
                  quickBidAmount === (currentBid?.amount || 0) + increment
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                +${increment}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Bid Input */}
        <div>
          <label htmlFor="bidAmount" className="block text-sm font-medium text-gray-700 mb-1">
            Custom Bid Amount
          </label>
          <div className="mt-1 relative rounded-md shadow-sm">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-gray-500 sm:text-sm">$</span>
            </div>
            <input
              type="number"
              id="bidAmount"
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
              min={minimumBid}
              step="0.01"
              placeholder={minimumBid.toString()}
              disabled={disabled}
              className="block w-full pl-7 pr-12 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:opacity-50"
            />
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Minimum bid: ${minimumBid}
          </p>
        </div>

        {/* Display Quick Bid Selection */}
        {quickBidAmount > 0 && (
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <p className="text-sm text-blue-800">
              Quick bid selected: <strong>${quickBidAmount}</strong>
            </p>
            <button
              type="button"
              onClick={() => setQuickBidAmount(0)}
              className="mt-1 text-xs text-blue-600 hover:text-blue-800"
            >
              Clear
            </button>
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={disabled || (!bidAmount && !quickBidAmount)}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {disabled ? 'Connecting...' : 'Place Bid'}
        </button>
      </form>
    </div>
  );
};