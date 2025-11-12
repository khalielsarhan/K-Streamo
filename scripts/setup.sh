#!/bin/bash

set -e

echo "🚀 Setting up Rwaj Technical Test environment..."

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "Docker is required but not installed. Aborting."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "Node.js is required but not installed. Aborting."; exit 1; }

# Create environment files
echo "📝 Creating environment files..."

# Backend environment
cat > task-1-websocket-bidding/backend/.env << EOF
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=bidding_db
DATABASE_USER=bidding_user
DATABASE_PASSWORD=dev_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=dev_redis_pass

# Application
NODE_ENV=development
PORT=4000
SOCKET_CORS_ORIGIN=http://localhost:3000

# Security
JWT_SECRET=dev_jwt_secret_change_in_production
BCRYPT_SALT_ROUNDS=12

# Rate Limiting
THROTTLE_TTL=60000
THROTTLE_LIMIT=100
EOF

# Frontend environment
cat > task-1-websocket-bidding/frontend/.env << EOF
VITE_SOCKET_URL=http://localhost:4000
VITE_API_URL=http://localhost:4000
EOF

echo "✅ Environment files created"

# Install dependencies
echo "📦 Installing dependencies..."

# Backend dependencies
echo "Installing backend dependencies..."
cd task-1-websocket-bidding/backend
npm install
cd ../../

# Frontend dependencies
echo "Installing frontend dependencies..."
cd task-1-websocket-bidding/frontend
npm install
cd ../../

echo "✅ Dependencies installed"

# Build Docker images
echo "🐳 Building Docker images..."
docker-compose build

echo "
🎉 Setup completed successfully!

Next steps:
1. Start the application: docker-compose up -d
2. Access frontend: http://localhost:3000
3. Access backend API: http://localhost:4000
4. View API docs: http://localhost:4000/api/docs

To run tests:
- Backend: cd task-1-websocket-bidding/backend && npm test
- Frontend: cd task-1-websocket-bidding/frontend && npm test

To deploy to Kubernetes:
- Start minikube: minikube start
- Deploy: kubectl apply -k task-1-websocket-bidding/k8s/base
"