#!/bin/bash

###############################################################################
# Deploy Task 2: WebRTC Streaming - Docker Compose
# Usage: ./deploy-task2-docker.sh
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR/.."

echo "================================"
echo "🎥 Task 2: WebRTC Streaming"
echo "Starting Docker Compose Deployment"
echo "================================"

# Check if docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker and try again."
    exit 1
fi

# Navigate to project root
cd "$PROJECT_ROOT"

# Pull latest images
echo "📦 Pulling latest images..."
docker-compose -f docker-compose.livekit.yml pull 2>/dev/null || echo "   ⚠️  Some images may need to be built locally"

# Start services
echo "🐳 Starting services..."
docker-compose -f docker-compose.livekit.yml up -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be ready..."
sleep 15

# Check service health
echo "🔍 Checking service health..."

# Check PostgreSQL
echo -n "  PostgreSQL... "
if docker-compose -f docker-compose.livekit.yml exec -T postgres pg_isready -U streaming_user > /dev/null 2>&1; then
    echo "✅"
else
    echo "⏳ (still starting)"
fi

# Check LiveKit
echo -n "  LiveKit Server... "
if curl -s http://localhost:7880/health > /dev/null 2>&1; then
    echo "✅"
else
    echo "⏳ (still starting)"
fi

# Check Backend
echo -n "  Backend API... "
if curl -s http://localhost:4001/health | grep -q "ok"; then
    echo "✅"
else
    echo "⏳ (still starting)"
fi

echo ""
echo "================================"
echo "✅ Deployment Complete!"
echo "================================"
echo ""
echo "📍 Service URLs:"
echo "   Host App (Streaming):   http://localhost:3001"
echo "   Viewer App:             http://localhost:3002"
echo "   Backend API:            http://localhost:4001"
echo "   LiveKit:                http://localhost:7880"
echo "   PostgreSQL:             localhost:5432"
echo ""
echo "🚀 Getting Started:"
echo "   1. Open Host App:  http://localhost:3001"
echo "   2. Enter room name and username, click 'Go Live'"
echo "   3. Allow camera/microphone permissions"
echo "   4. Open Viewer App: http://localhost:3002 (in another tab/window)"
echo "   5. Enter same room name and click 'Watch Stream'"
echo "   6. View will load the live stream from host"
echo ""
echo "🔧 Useful commands:"
echo "   docker-compose -f docker-compose.livekit.yml logs -f backend"
echo "   docker-compose -f docker-compose.livekit.yml logs -f livekit"
echo "   docker-compose -f docker-compose.livekit.yml ps"
echo "   docker-compose -f docker-compose.livekit.yml down"
echo ""
echo "🧪 API Testing:"
echo "   Create room:"
echo "   curl -X POST http://localhost:4001/api/streaming/rooms \\"
echo "     -H 'Content-Type: application/json' \\"
echo "     -d '{\"roomName\":\"test-room\"}'"
echo ""
echo "   List rooms:"
echo "   curl http://localhost:4001/api/streaming/rooms"
echo ""
echo "📖 Documentation: webrtc-streaming/README.md"
echo ""
