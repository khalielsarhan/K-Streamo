import React from 'react';

interface ConnectionStatusProps {
  status: 'connected' | 'disconnected' | 'connecting' | 'error';
}

export const ConnectionStatus: React.FC<ConnectionStatusProps> = ({ status }) => {
  const statusConfig = {
    connected: {
      color: 'bg-green-500',
      text: 'Connected',
      description: 'Live updates enabled',
    },
    disconnected: {
      color: 'bg-gray-500',
      text: 'Disconnected',
      description: 'No connection to server',
    },
    connecting: {
      color: 'bg-yellow-500',
      text: 'Connecting...',
      description: 'Establishing connection',
    },
    error: {
      color: 'bg-red-500',
      text: 'Connection Error',
      description: 'Failed to connect',
    },
  };

  const config = statusConfig[status];

  return (
    <div className="flex items-center justify-between p-4 bg-white rounded-lg shadow">
      <div className="flex items-center space-x-3">
        <div className={`w-3 h-3 rounded-full ${config.color} animate-pulse`} />
        <div>
          <div className="text-sm font-medium text-gray-900">
            {config.text}
          </div>
          <div className="text-sm text-gray-500">
            {config.description}
          </div>
        </div>
      </div>
      
      {status === 'disconnected' && (
        <button
          onClick={() => window.location.reload()}
          className="px-3 py-1 text-sm bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          Reconnect
        </button>
      )}
    </div>
  );
};