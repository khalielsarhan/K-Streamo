# Task 2 - WebRTC Live Streaming Architecture

A scalable live streaming architecture based on LiveKit for horizontal scalability of WebRTC rooms.

## 🎯 Requirements

### Frontend Requirements
- Connect to LiveKit room using quick start guides
- Coordinate with BE using REST APIs to decide which room to connect to
- One FE as host (presents camera/microphone)
- Another FE as viewer (sees host stream)

### Backend Requirements
- Run multiple LiveKit server pods
- Enhance LiveKit for horizontal room scalability
- Duplicate WebRTC tracks from host room to multiple pods
- Implement REST APIs for FE connection info
- Distribute FE viewer connections equally among pods

## 🏗️ Architecture

### Components
1. **LiveKit Cluster** - Multiple LiveKit instances for scalability
2. **Track Distributor** - Duplicates host tracks to multiple rooms
3. **Load Balancer** - Distributes viewers across available pods
4. **Redis Cluster** - Shared state and track metadata
5. **PostgreSQL** - Persistent room and user data

### Scaling Strategy
- Host connects to primary room
- Tracks are duplicated to secondary rooms
- Viewers are load-balanced across rooms
- Redis pub/sub for real-time coordination

## 🚀 Quick Start

```bash
# Start LiveKit cluster
docker-compose -f docker-compose.livekit.yml up -d

# Start backend services
docker-compose up -d

# Access applications
# Host: http://localhost:3001
# Viewer: http://localhost:3002
# LiveKit: http://localhost:7880