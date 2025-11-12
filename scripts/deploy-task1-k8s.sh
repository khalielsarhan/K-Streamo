#!/bin/bash

###############################################################################
# Deploy Task 1: WebSocket Bidding System - Kubernetes
# Usage: ./deploy-task1-k8s.sh
# Requirements: kubectl, minikube (or existing k8s cluster)
###############################################################################

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$SCRIPT_DIR/.."
K8S_DIR="$PROJECT_ROOT/web-socket-bidding/k8s"

echo "================================"
echo "🚀 Task 1: WebSocket Bidding"
echo "Starting Kubernetes Deployment"
echo "================================"

# Check if kubectl is available
if ! command -v kubectl &> /dev/null; then
    echo "❌ kubectl not found. Please install kubectl."
    exit 1
fi

# Check if connected to cluster
if ! kubectl cluster-info > /dev/null 2>&1; then
    echo "❌ Not connected to Kubernetes cluster."
    echo "   Try: minikube start"
    exit 1
fi

echo "✅ kubectl is ready"
CLUSTER_INFO=$(kubectl cluster-info 2>&1 | head -1)
echo "   Cluster: $CLUSTER_INFO"

# Create namespace
echo ""
echo "📦 Creating namespace..."
kubectl create namespace rwaj-bidding --dry-run=client -o yaml | kubectl apply -f -

# Apply manifests
echo "📋 Applying Kubernetes manifests..."
echo "   - Secrets..."
kubectl apply -f "$K8S_DIR/base/secrets.yaml"

echo "   - PostgreSQL..."
kubectl apply -f "$K8S_DIR/base/postgres.yaml"

echo "   - Redis..."
kubectl apply -f "$K8S_DIR/base/redis.yaml"

echo "   - Backend..."
kubectl apply -f "$K8S_DIR/base/backend-deployment.yaml"

echo "   - Frontend..."
kubectl apply -f "$K8S_DIR/base/frontend.yaml"

echo "   - Nginx Load Balancer..."
kubectl apply -f "$K8S_DIR/base/nginx.yaml"

echo "   - HPA..."
kubectl apply -f "$K8S_DIR/base/hpa.yaml"

# Wait for deployments
echo ""
echo "⏳ Waiting for deployments to be ready..."
echo "   (This may take 1-2 minutes)"

NAMESPACE="rwaj-bidding"
MAX_WAIT=120
ELAPSED=0

while [ $ELAPSED -lt $MAX_WAIT ]; do
    POSTGRES_READY=$(kubectl get statefulset -n $NAMESPACE postgres -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo "0")
    REDIS_READY=$(kubectl get statefulset -n $NAMESPACE redis -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo "0")
    BACKEND_READY=$(kubectl get deployment -n $NAMESPACE backend -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo "0")
    
    if [ "$POSTGRES_READY" == "1" ] && [ "$REDIS_READY" == "1" ] && [ "$BACKEND_READY" -ge "1" ]; then
        echo "✅ Services ready!"
        break
    fi
    
    echo "   PostgreSQL: $POSTGRES_READY/1, Redis: $REDIS_READY/1, Backend: $BACKEND_READY/3"
    sleep 5
    ELAPSED=$((ELAPSED + 5))
done

if [ $ELAPSED -ge $MAX_WAIT ]; then
    echo "⚠️  Deployment took longer than expected"
    echo "   Run: kubectl get pods -n rwaj-bidding to check status"
fi

# Display deployment info
echo ""
echo "================================"
echo "✅ Deployment Complete!"
echo "================================"
echo ""

# Get service info
echo "📍 Service Status:"
kubectl get svc -n rwaj-bidding

echo ""
echo "🔧 Access Instructions:"
echo ""
echo "   Option 1: Port Forward (Recommended for local testing)"
echo "   kubectl port-forward -n rwaj-bidding svc/nginx-lb-service 8080:80"
echo "   Then open: http://localhost:8080"
echo ""
echo "   Option 2: Get LoadBalancer IP (if supported)"
EXTERNAL_IP=$(kubectl get svc -n $NAMESPACE nginx-lb-service -o jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null || echo "pending")
echo "   External IP: $EXTERNAL_IP"
echo ""

echo "📊 Monitor Deployment:"
echo "   Watch pods:     kubectl get pods -n rwaj-bidding -w"
echo "   View logs:      kubectl logs -n rwaj-bidding -f deployment/backend"
echo "   Describe pod:   kubectl describe pod -n rwaj-bidding <pod-name>"
echo "   Top pods:       kubectl top pod -n rwaj-bidding"
echo ""

echo "📈 Scaling:"
echo "   Manual scale:   kubectl scale deployment backend -n rwaj-bidding --replicas=5"
echo "   Check HPA:      kubectl get hpa -n rwaj-bidding -w"
echo "   HPA status:     kubectl describe hpa backend-hpa -n rwaj-bidding"
echo ""

echo "🧹 Cleanup:"
echo "   Delete all:     kubectl delete namespace rwaj-bidding"
echo ""

echo "📖 Documentation: web-socket-bidding/README.md"
echo ""
