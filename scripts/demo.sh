#!/bin/bash

###############################################################################
# Demo Script: Full Walkthroughof Both Systems
# Usage: ./demo.sh
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR/.."

clear

cat << 'EOF'
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║                  RWAJ BACKEND TECHNICAL TEST - FULL DEMO                    ║
║                                                                              ║
║            Comprehensive Solution for Distributed Systems Architecture      ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝

This demo showcases two complete production-ready systems:

1️⃣  TASK 1: Real-time WebSocket Bidding System
    - Multiple backend instances with load balancing
    - Redis-based distributed caching and locking
    - PostgreSQL persistence
    - Real-time WebSocket updates via Socket.io
    - Horizontal scaling and failover

2️⃣  TASK 2: Scalable WebRTC Live Streaming
    - LiveKit integration for video streaming
    - Host/Viewer role separation
    - Load-balanced viewer distribution
    - Multi-pod LiveKit deployment
    - REST API coordination layer

────────────────────────────────────────────────────────────────────────────────

EOF

echo ""
echo "Select which system to deploy:"
echo ""
echo "1) Task 1 - WebSocket Bidding (Docker Compose)"
echo "2) Task 1 - WebSocket Bidding (Kubernetes)"
echo "3) Task 2 - WebRTC Streaming (Docker Compose)"
echo "4) View Architecture Documentation"
echo "5) Exit"
echo ""
read -p "Choose an option (1-5): " CHOICE

case $CHOICE in
    1)
        echo ""
        echo "🚀 Starting Task 1 with Docker Compose..."
        bash "$SCRIPT_DIR/deploy-task1-docker.sh"
        ;;
    2)
        echo ""
        echo "🚀 Starting Task 1 with Kubernetes..."
        bash "$SCRIPT_DIR/deploy-task1-k8s.sh"
        ;;
    3)
        echo ""
        echo "🚀 Starting Task 2 with Docker Compose..."
        bash "$SCRIPT_DIR/deploy-task2-docker.sh"
        ;;
    4)
        echo ""
        echo "📖 Opening architecture documentation..."
        if command -v open &> /dev/null; then
            open "$PROJECT_ROOT/SOLUTION.md"
        elif command -v xdg-open &> /dev/null; then
            xdg-open "$PROJECT_ROOT/SOLUTION.md"
        else
            echo "   Please open: $PROJECT_ROOT/SOLUTION.md"
        fi
        ;;
    5)
        echo "Goodbye! 👋"
        exit 0
        ;;
    *)
        echo "Invalid choice"
        exit 1
        ;;
esac

echo ""
echo "Demo script completed!"
