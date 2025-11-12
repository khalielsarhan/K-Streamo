#!/bin/bash

###############################################################################
# Deploy Task 1: WebSocket Bidding System - Docker Compose
# Usage: ./deploy-task1-docker.sh
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR/.."

echo "================================"
echo "🚀 Task 1: WebSocket Bidding"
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
docker-compose -f docker-compose.dev.yml pull

# Start services
echo "🐳 Starting services..."
docker-compose -f docker-compose.dev.yml up -d

# Wait for services to be healthy
echo "⏳ Waiting for services to be ready..."
sleep 10

# Check service health
echo "🔍 Checking service health..."

# Check PostgreSQL
echo -n "  PostgreSQL... "
if docker-compose -f docker-compose.dev.yml exec -T postgres pg_isready -U bidding_user > /dev/null 2>&1; then
    echo "✅"
else
    echo "❌"
    exit 1
fi

# Check Redis
echo -n "  Redis... "
if docker-compose -f docker-compose.dev.yml exec -T redis redis-cli ping > /dev/null 2>&1; then
    echo "✅"
else
    echo "❌"
    exit 1
fi

# Check Backend 1
echo -n "  Backend 1... "
if curl -s http://localhost:4000/health | grep -q "ok"; then
    echo "✅"
else
    echo "⏳ (still starting)"
fi

# Check Backend 2
echo -n "  Backend 2... "
if curl -s http://localhost:4001/health | grep -q "ok"; then
    echo "✅"
else
    echo "⏳ (still starting)"
fi

# Check Nginx
echo -n "  Nginx LB... "
if curl -s http://localhost:80/health > /dev/null 2>&1; then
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
echo "   Frontend:    http://localhost:3000"
echo "   Backend 1:   http://localhost:4000"
echo "   Backend 2:   http://localhost:4001"
echo "   Nginx LB:    http://localhost:80"
echo "   PostgreSQL:  localhost:5432"
echo "   Redis:       localhost:6379"
echo ""
echo "🔧 Useful commands:"
echo "   docker-compose -f docker-compose.dev.yml logs -f frontend"
echo "   docker-compose -f docker-compose.dev.yml logs -f backend-1"
echo "   docker-compose -f docker-compose.dev.yml ps"
echo "   docker-compose -f docker-compose.dev.yml down"
echo ""
echo "📖 Documentation: web-socket-bidding/README.md"
echo ""
