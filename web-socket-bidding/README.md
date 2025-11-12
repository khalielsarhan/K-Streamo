# WebSocket Bidding System

Copyright (c) 2025 Noureldin Khalil. All rights reserved.

## Overview

This is a complete implementation of a real-time WebSocket bidding application demonstrating:

- **Real-time WebSocket communication** between frontend and backend
- **Distributed architecture** with multiple backend instances
- **Horizontal scalability** using Redis for state synchronization and PostgreSQL for persistence
- **Kubernetes deployment** ready for production on local minikube cluster

## Project Structure

```
web-socket-bidding/
├── backend/
│   ├── src/
│   │   ├── modules/
│   │   │   ├── bidding/          # WebSocket gateway and bidding service
│   │   │   ├── redis/            # Distributed cache service
│   │   │   ├── database/         # PostgreSQL configuration
│   │   │   └── health/           # Health check endpoint
│   │   ├── common/
│   │   │   ├── filters/          # WebSocket exception filter
│   │   │   ├── guards/           # Rate limiting guard
│   │   │   └── interceptors/     # Logging and metrics
│   │   ├── config/               # Configuration files
│   │   └── main.ts               # Application entry point
│   ├── Dockerfile                # Production image
│   ├── Dockerfile.dev            # Development image
│   └── package.json              # Dependencies
├── frontend/
│   ├── src/
│   │   ├── components/           # React components
│   │   ├── hooks/                # React hooks (useBidding)
│   │   ├── services/             # Socket.io service
│   │   ├── types/                # TypeScript types
│   │   └── App.tsx               # Main application
│   ├── Dockerfile                # Production image
│   ├── Dockerfile.dev            # Development image
│   └── package.json              # Dependencies
├── k8s/
│   └── base/                     # Kubernetes manifests
├── nginx.conf                    # Load balancer configuration
└── docker-compose.dev.yml        # Local development setup
```

## Quick Start

### Prerequisites

- Docker & Docker Compose
- Node.js 18+
- PostgreSQL 15 (if not using Docker)
- Redis 7 (if not using Docker)

### Local Development (Docker Compose)

1. **Clone or navigate to the project directory**

```bash
cd web-socket-bidding
```

2. **Start all services**

```bash
docker-compose -f ../docker-compose.dev.yml up -d
```

This starts:
- PostgreSQL database on port 5432
- Redis cache on port 6379
- Backend instances on ports 4000 and 4001
- Nginx load balancer on port 80
- Frontend on port 3000

3. **Access the application**

Open your browser and navigate to:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost/api
- **WebSocket**: ws://localhost/socket.io

4. **Test with multiple backend instances**

The docker-compose file starts two backend instances (backend-1 and backend-2) running on ports 4000 and 4001. The nginx load balancer distributes requests between them using the least connections algorithm.

### Backend Development (Without Docker)

1. **Install dependencies**

```bash
cd backend
npm install
```

2. **Start PostgreSQL and Redis locally** (or use Docker containers)

```bash
# Using Docker
docker run -d --name postgres -e POSTGRES_PASSWORD=bidding_password postgres:15-alpine
docker run -d --name redis redis:7-alpine
```

3. **Set up environment**

```bash
cp .env.example .env.development
# Edit .env.development with your database credentials
```

4. **Run database migrations**

```bash
npm run migration:run
```

5. **Start development server**

```bash
npm run start:dev
```

### Frontend Development (Without Docker)

1. **Install dependencies**

```bash
cd frontend
npm install
```

2. **Create environment file**

```bash
cp .env.example .env.development
```

3. **Start development server**

```bash
npm run dev
```

## Architecture

### Backend Architecture

#### Tech Stack
- **Framework**: NestJS with WebSockets
- **Database**: PostgreSQL for persistence
- **Cache**: Redis for distributed state and socket.io adapter
- **WebSocket Library**: Socket.io (with Redis adapter for multi-instance support)

#### Key Components

1. **BiddingGateway** (WebSocket Gateway)
   - Handles client connections and disconnections
   - Manages auction rooms
   - Broadcasts bid updates to all connected clients

2. **BiddingService** (Business Logic)
   - Validates bids with distributed locking
   - Manages current bid state
   - Stores bid history
   - Uses Redis for caching with TTL

3. **RedisService** (Distributed Cache)
   - Provides key-value operations
   - Implements distributed locks using Lua scripts
   - Supports pub/sub for real-time updates

4. **HealthController**
   - Provides health check endpoint for Kubernetes
   - Monitors database and memory health

#### Distributed Lock Implementation

The system uses Redis-based distributed locks to prevent race conditions when multiple backend instances place bids simultaneously:

```typescript
// Acquire lock
const lockAcquired = await redisService.acquireLock(key, value, ttl);

// Perform critical section
if (lockAcquired) {
  // Place bid
  // Update cache
}

// Release lock
await redisService.releaseLock(key, value);
```

### Frontend Architecture

#### Tech Stack
- **Framework**: React 18 with TypeScript
- **WebSocket Client**: socket.io-client
- **Styling**: Tailwind CSS
- **Build Tool**: Vite

#### Key Components

1. **BidForm** - Input for placing bids with quick-bid buttons
2. **CurrentBid** - Displays the current highest bid
3. **BidHistory** - Shows list of all placed bids
4. **ConnectionStatus** - Visual indicator of WebSocket connection status

#### useBidding Hook

Custom React hook that manages:
- WebSocket connection lifecycle
- Event listeners for bid updates
- Bid placement and auction joining
- Connection status and error handling

### Load Balancing

**Nginx Configuration** handles:
- Load balancing between multiple backend instances using `least_conn` algorithm
- WebSocket upgrade and connection persistence
- Route proxying for API and WebSocket endpoints
- Gzip compression for performance

**Docker Compose Setup**:
- Two backend instances running on different ports
- Nginx load balancer distributes traffic

**Kubernetes Setup**:
- Multiple backend pods managed by Deployment
- Kubernetes Service provides internal load balancing
- Optional Ingress for external traffic

## Kubernetes Deployment

### Prerequisites

- **Minikube** installed and running
- **kubectl** configured
- Docker images built and available locally

### Build Docker Images

```bash
# Build backend image
cd backend
docker build -t rwaj-bidding-backend:latest -f Dockerfile .

# Build frontend image
cd ../frontend
docker build -t rwaj-bidding-frontend:latest -f Dockerfile .
```

### Deploy to Kubernetes

1. **Create namespace**

```bash
kubectl create namespace rwaj-bidding
```

2. **Apply configuration files in order**

```bash
# Create secrets
kubectl apply -f k8s/base/secrets.yaml

# Create database and cache
kubectl apply -f k8s/base/postgres.yaml
kubectl apply -f k8s/base/redis.yaml

# Deploy backend
kubectl apply -f k8s/base/backend-deployment.yaml

# Deploy frontend
kubectl apply -f k8s/base/frontend.yaml

# Deploy load balancer
kubectl apply -f k8s/base/nginx.yaml

# Configure auto-scaling
kubectl apply -f k8s/base/hpa.yaml
```

3. **Access the application**

```bash
# Get service URL
kubectl get svc -n rwaj-bidding

# Port forward for local access (if using Minikube)
kubectl port-forward -n rwaj-bidding svc/nginx-lb-service 8080:80

# Access on http://localhost:8080
```

### Monitoring Pod Status

```bash
# Watch deployments
kubectl get deployments -n rwaj-bidding -w

# Check pod status
kubectl get pods -n rwaj-bidding

# View logs from a pod
kubectl logs -n rwaj-bidding <pod-name> -f

# Describe pod for detailed information
kubectl describe pod -n rwaj-bidding <pod-name>
```

### Scaling

Manual scaling:
```bash
kubectl scale deployment backend -n rwaj-bidding --replicas=5
```

The HPA (Horizontal Pod Autoscaler) automatically scales based on:
- CPU utilization > 70%
- Memory utilization > 80%
- WebSocket connections > 1000 per pod

## API Endpoints

### HTTP Endpoints

- `GET /health` - Health check
- `GET /metrics` - Prometheus metrics

### WebSocket Events

#### Client → Server

- `placeBid` - Place a new bid
  ```typescript
  { auctionId: string, userId: string, amount: number }
  ```

- `joinAuction` - Join an auction room
  ```typescript
  { auctionId: string }
  ```

#### Server → Client

- `currentBid` - Current highest bid
  ```typescript
  { id: string, auctionId: string, userId: string, amount: number, timestamp: Date }
  ```

- `bidHistory` - List of all bids
  ```typescript
  Bid[]
  ```

- `newBid` - New bid placed (broadcast to all clients)
  ```typescript
  { id: string, auctionId: string, userId: string, amount: number, timestamp: Date }
  ```

- `bidError` - Bid validation error
  ```typescript
  { message: string }
  ```

- `error` - General error
  ```typescript
  { message: string, code?: string }
  ```

## Key Design Decisions

### 1. Redis for Distributed State
- **Why**: Redis provides fast in-memory caching with pub/sub capabilities
- **How**: BiddingService caches current bid and bid history in Redis
- **Benefit**: Multiple backend instances stay in sync without database queries

### 2. Distributed Locking
- **Why**: Prevent race conditions when multiple backends process bids simultaneously
- **How**: Redis Lua scripts ensure atomic lock operations
- **Benefit**: Guaranteed data consistency across distributed system

### 3. Socket.io with Redis Adapter
- **Why**: Socket.io allows fallback to polling if WebSocket fails
- **How**: Redis adapter synchronizes socket events across instances
- **Benefit**: Clients can seamlessly reconnect to any backend instance

### 4. Nginx Load Balancer
- **Why**: Distribute traffic evenly across backend instances
- **How**: Least connections algorithm routes new requests
- **Benefit**: Prevents overloading single instances

### 5. PostgreSQL for Persistence
- **Why**: Relational database ensures data durability
- **How**: TypeORM ORM manages schema and queries
- **Benefit**: Data persists across pod restarts

### 6. Kubernetes StatefulSets for Databases
- **Why**: StatefulSets provide stable network identities and persistent storage
- **How**: Used for PostgreSQL and Redis with PersistentVolumeClaims
- **Benefit**: Databases survive pod rescheduling

## Handling Pod Rescheduling

The system gracefully handles Kubernetes pod rescheduling:

1. **Client Reconnection**
   - Socket.io automatically reconnects clients
   - Frontend retries with exponential backoff

2. **State Recovery**
   - New backend instance loads state from Redis cache
   - If cache misses, loads from PostgreSQL database

3. **Database Persistence**
   - All bids persisted in PostgreSQL
   - StatefulSet ensures database pod mounts same volume

4. **Redis Persistence**
   - Redis configured with AOF (Append-Only File)
   - Data survives pod rescheduling

## Testing the Distributed System

### Manual Testing

1. **Multiple Browser Tabs**
   - Open application in multiple tabs
   - Place bids from different tabs
   - Verify all tabs receive real-time updates

2. **Network Simulation**
   - Use browser dev tools to throttle/disconnect
   - Verify frontend reconnects automatically
   - Verify bids still work after reconnection

3. **Backend Instance Failure**
   - Stop one backend instance: `docker-compose stop backend-1`
   - Verify application still works through remaining instance
   - Verify load balancer routes to healthy instance

4. **Database Connection Loss**
   - Stop PostgreSQL: `docker-compose stop postgres`
   - Verify Redis cache still serves bid data
   - Stop Redis: `docker-compose stop redis`
   - Verify data loss (expected - this tests fallback)

### Load Testing

```bash
# Using Apache Bench
ab -n 1000 -c 10 http://localhost:4000/health

# Using wrk for WebSocket testing
# First build wrk: https://github.com/wg/wrk
wrk -t4 -c100 -d30s http://localhost:4000/health
```

## Monitoring & Metrics

### Prometheus Integration

The backend exports metrics at `/metrics` endpoint in Prometheus format.

Custom metrics:
- `websocket_connections` - Active WebSocket connections
- `bids_placed_total` - Total bids placed

Standard metrics:
- CPU usage
- Memory usage
- HTTP request duration
- HTTP request total

### Health Checks

Backend implements comprehensive health checks:

```bash
curl http://localhost:4000/health
```

Response includes:
- Database connectivity
- Memory usage
- Startup status

## Troubleshooting

### Port Already in Use

```bash
# Find process using port
lsof -i :4000

# Kill process
kill -9 <PID>
```

### Database Connection Fails

```bash
# Check database is running
docker-compose ps postgres

# Check database logs
docker-compose logs postgres

# Verify credentials in .env file
```

### WebSocket Connection Issues

1. Check CORS configuration in backend
2. Verify nginx WebSocket upgrade headers
3. Check browser console for connection errors
4. Verify socket.io version compatibility

### Kubernetes Issues

```bash
# Check pod logs
kubectl logs -n rwaj-bidding <pod-name>

# Describe pod for events
kubectl describe pod -n rwaj-bidding <pod-name>

# Check service DNS resolution
kubectl exec -it <pod-name> -n rwaj-bidding -- nslookup backend-service

# Port forward for debugging
kubectl port-forward -n rwaj-bidding pod/<pod-name> 4000:4000
```

## Performance Optimization

1. **Redis Caching TTL** (3600 seconds)
   - Reduces database queries for frequent bid lookups
   - Set in BiddingService

2. **Nginx Gzip Compression**
   - Reduces payload size for HTTP responses
   - Configured in nginx.conf

3. **Database Indexing**
   - Indexes on auctionId, userId, timestamp
   - Speeds up bid history queries

4. **Connection Pooling**
   - TypeORM manages connection pool to PostgreSQL
   - Redis maintains persistent connections

5. **Kubernetes Resource Limits**
   - Prevents resource starvation
   - Enables fair scheduling

## Security Considerations

For production deployment, implement:

1. **HTTPS/TLS**
   - Use cert-manager with Kubernetes
   - Configure in Ingress controller

2. **Authentication**
   - Implement JWT token validation
   - Protect WebSocket connections with tokens

3. **Authorization**
   - Validate user permissions for bid placement
   - Implement role-based access control

4. **Rate Limiting** (Already Implemented)
   - Throttler guard limits requests per IP
   - Prevents DoS attacks

5. **Input Validation** (Already Implemented)
   - Class-validator checks bid amounts
   - Prevents malicious input

6. **Secrets Management**
   - Use Kubernetes Secrets for credentials
   - Never commit passwords to version control

7. **Network Policies**
   - Restrict pod-to-pod communication
   - Implement ingress/egress rules

## Future Enhancements

1. **Bidding Strategy**
   - Automatic bid increments
   - Bid history analytics
   - Auction time limits

2. **Real-time Features**
   - Bid notifications
   - User presence tracking
   - Chat integration

3. **Scalability**
   - Message queue (RabbitMQ/Kafka) for event sourcing
   - Event streaming for real-time analytics
   - Cassandra for time-series bid data

4. **Observability**
   - Distributed tracing (Jaeger/Zipkin)
   - ELK Stack for log aggregation
   - Custom Grafana dashboards

## Support & Questions

For questions about the implementation, refer to:
- Architecture decisions in README
- Code comments in src/modules/
- Docker Compose configuration
- Kubernetes manifests in k8s/base/
