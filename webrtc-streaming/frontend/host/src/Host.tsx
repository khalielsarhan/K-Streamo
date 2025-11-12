import React, { useState, useEffect, useRef } from 'react';
import {
  connect,
  LocalParticipant,
  Participant,
  Room,
  RoomEvent,
} from 'livekit-client';

interface JoinConfig {
  roomName: string;
  userName: string;
  serverUrl: string;
  token: string;
}

export const Host: React.FC = () => {
  const [config, setConfig] = useState<JoinConfig | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomName, setRoomName] = useState('demo-room');
  const [userName, setUserName] = useState(`host-${Math.random().toString(36).substr(2, 9)}`);

  const videoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (room) {
        room.disconnect();
      }
    };
  }, [room]);

  const requestToken = async (room: string, participant: string): Promise<string> => {
    const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:4001/api';
    
    try {
      const response = await fetch(`${backendUrl}/streaming/rooms/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          roomName: room,
          participantName: participant,
          role: 'host',
        }),
      });

      const data = await response.json();
      if (data.success) {
        setConfig({
          roomName: data.data.room.roomName,
          userName: participant,
          serverUrl: data.data.serverUrl.replace('http://', 'ws://'),
          token: data.data.token,
        });
        return data.data.token;
      } else {
        throw new Error(data.error || 'Failed to get token');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to request token';
      setError(message);
      throw error;
    }
  };

  const connectToRoom = async () => {
    try {
      setError(null);
      const token = await requestToken(roomName, userName);

      const room = await connect(config!.serverUrl, token, {
        audio: true,
        video: { width: 640 },
        autoSubscribe: true,
      });

      setRoom(room);
      setIsConnected(true);

      // Update participants on changes
      const updateParticipants = () => {
        setParticipants(Array.from(room.participants.values()));
      };

      room.on(RoomEvent.ParticipantsChanged, updateParticipants);
      updateParticipants();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed';
      setError(message);
      setIsConnected(false);
    }
  };

  const disconnect = () => {
    if (room) {
      room.disconnect();
      setRoom(null);
      setIsConnected(false);
      setParticipants([]);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConnected) {
      await connectToRoom();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            🎥 LiveKit Host
          </h1>
          <p className="text-lg text-gray-600">
            Stream your camera and microphone to viewers
          </p>
        </div>

        {/* Connection Form */}
        {!isConnected && (
          <div className="bg-white rounded-lg shadow-lg p-8 mb-8 max-w-md mx-auto">
            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label htmlFor="roomName" className="block text-sm font-medium text-gray-700 mb-2">
                  Room Name
                </label>
                <input
                  type="text"
                  id="roomName"
                  value={roomName}
                  onChange={(e) => setRoomName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter room name"
                />
              </div>

              <div>
                <label htmlFor="userName" className="block text-sm font-medium text-gray-700 mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  id="userName"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter your name"
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="w-full bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-blue-700 transition-colors"
              >
                Go Live
              </button>
            </form>
          </div>
        )}

        {/* Video Grid */}
        {isConnected && (
          <div className="space-y-6">
            {/* Host Video */}
            <div className="bg-white rounded-lg shadow-lg overflow-hidden">
              <div className="aspect-video bg-black relative" ref={videoRef}>
                <div className="w-full h-full flex items-center justify-center text-white">
                  <div className="text-center">
                    <div className="text-6xl mb-4">🎥</div>
                    <p>Your camera stream</p>
                    <p className="text-sm text-gray-400 mt-2">Room: {roomName}</p>
                  </div>
                </div>
              </div>
              <div className="p-4 bg-gray-50">
                <h3 className="font-semibold text-gray-900">You (Host)</h3>
                <p className="text-sm text-gray-600">{userName}</p>
              </div>
            </div>

            {/* Viewers Count */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm font-medium text-blue-900">
                👥 Viewers Connected: {participants.length}
              </p>
            </div>

            {/* Viewers Grid */}
            {participants.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {participants.map((participant) => (
                  <div
                    key={participant.identity}
                    className="bg-white rounded-lg shadow-lg overflow-hidden"
                  >
                    <div className="aspect-video bg-black relative flex items-center justify-center text-white">
                      <div className="text-center">
                        <div className="text-4xl mb-2">👁️</div>
                        <p className="text-sm">{participant.name || 'Viewer'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Disconnect Button */}
            <div className="text-center">
              <button
                onClick={disconnect}
                className="bg-red-600 text-white font-semibold py-2 px-8 rounded-lg hover:bg-red-700 transition-colors"
              >
                Stop Streaming
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Host;
