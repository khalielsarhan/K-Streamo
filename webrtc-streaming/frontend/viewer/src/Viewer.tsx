import React, { useState, useEffect, useRef } from 'react';
import {
  connect,
  Participant,
  ParticipantEvent,
  RemoteParticipant,
  Room,
  RoomEvent,
  VideoPresets,
} from 'livekit-client';

interface JoinConfig {
  roomName: string;
  userName: string;
  serverUrl: string;
  token: string;
}

export const Viewer: React.FC = () => {
  const [config, setConfig] = useState<JoinConfig | null>(null);
  const [room, setRoom] = useState<Room | null>(null);
  const [participants, setParticipants] = useState<RemoteParticipant[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roomName, setRoomName] = useState('demo-room');
  const [userName, setUserName] = useState(`viewer-${Math.random().toString(36).substr(2, 9)}`);

  const videoContainerRef = useRef<HTMLDivElement>(null);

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
          role: 'viewer',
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
        video: VideoPresets.h720,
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

      // Handle new participants
      room.on(RoomEvent.ParticipantConnected, (participant: RemoteParticipant) => {
        subscribeToParticipant(participant);
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Connection failed';
      setError(message);
      setIsConnected(false);
    }
  };

  const subscribeToParticipant = (participant: RemoteParticipant) => {
    participant.on(ParticipantEvent.TrackSubscribed, () => {
      updateParticipants();
    });
  };

  const updateParticipants = () => {
    if (room) {
      setParticipants(Array.from(room.participants.values()));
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
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-100 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            👁️ LiveKit Viewer
          </h1>
          <p className="text-lg text-gray-600">
            Watch the live stream from the host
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                className="w-full bg-purple-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors"
              >
                Watch Stream
              </button>
            </form>
          </div>
        )}

        {/* Streaming Grid */}
        {isConnected && (
          <div className="space-y-6">
            {/* Host Stream */}
            {participants.find((p) => p.kind === 'hero') ? (
              <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                <div className="aspect-video bg-black relative" ref={videoContainerRef}>
                  <div className="w-full h-full flex items-center justify-center text-white">
                    <div className="text-center">
                      <div className="text-6xl mb-4">📡</div>
                      <p>Live Stream</p>
                      <p className="text-sm text-gray-400 mt-2">Room: {roomName}</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-gray-50">
                  <h3 className="font-semibold text-gray-900">Host Stream</h3>
                  <p className="text-sm text-gray-600">
                    {participants.length > 0 ? participants[0].name : 'Connecting...'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow-lg overflow-hidden">
                <div className="aspect-video bg-black flex items-center justify-center text-white">
                  <div className="text-center">
                    <div className="text-6xl mb-4">⏳</div>
                    <p>Waiting for host to start streaming...</p>
                  </div>
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white rounded-lg shadow p-4">
                <p className="text-sm text-gray-600">Participants</p>
                <p className="text-2xl font-bold text-purple-600">{participants.length}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <p className="text-sm text-gray-600">Status</p>
                <p className="text-2xl font-bold text-green-600">Live</p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <p className="text-sm text-gray-600">Room</p>
                <p className="text-lg font-bold text-gray-900 truncate">{roomName}</p>
              </div>
              <div className="bg-white rounded-lg shadow p-4">
                <p className="text-sm text-gray-600">You</p>
                <p className="text-lg font-bold text-gray-900 truncate">{userName}</p>
              </div>
            </div>

            {/* Other Viewers */}
            {participants.length > 1 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  👥 Other Viewers ({participants.length - 1})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {participants.slice(1).map((participant) => (
                    <div
                      key={participant.identity}
                      className="bg-white rounded-lg shadow-lg overflow-hidden"
                    >
                      <div className="aspect-square bg-gradient-to-br from-purple-200 to-pink-200 flex items-center justify-center">
                        <div className="text-center">
                          <div className="text-3xl mb-2">👤</div>
                          <p className="font-semibold text-gray-900">
                            {participant.name || 'Viewer'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Disconnect Button */}
            <div className="text-center">
              <button
                onClick={disconnect}
                className="bg-red-600 text-white font-semibold py-2 px-8 rounded-lg hover:bg-red-700 transition-colors"
              >
                Leave Stream
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Viewer;
