import { INestApplication } from '@nestjs/common';
import * as prometheus from 'prom-client';

export function setupMetrics(app: INestApplication): void {
  const collectDefaultMetrics = prometheus.collectDefaultMetrics;
  collectDefaultMetrics({ timeout: 5000 });

  // Custom metrics
  const websocketConnections = new prometheus.Gauge({
    name: 'websocket_connections',
    help: 'Number of active WebSocket connections',
    labelNames: ['namespace'],
  });

  const bidsPlaced = new prometheus.Counter({
    name: 'bids_placed_total',
    help: 'Total number of bids placed',
    labelNames: ['auction_id'],
  });

  app.get('/metrics', async (req, res) => {
    res.set('Content-Type', prometheus.register.contentType);
    res.end(await prometheus.register.metrics());
  });

  // Export metrics for use in other modules
  app.set('websocketConnections', websocketConnections);
  app.set('bidsPlaced', bidsPlaced);
}