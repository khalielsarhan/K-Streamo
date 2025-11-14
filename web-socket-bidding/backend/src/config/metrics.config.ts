import { INestApplication } from '@nestjs/common';
import * as prometheus from 'prom-client';

export function setupMetrics(app: INestApplication): void {
  // Correct way to collect default metrics
  const collectDefaultMetrics = prometheus.collectDefaultMetrics;
  collectDefaultMetrics({
    register: prometheus.register,
    timeout: 5000,
  } as prometheus.DefaultMetricsCollectorConfiguration & { timeout: number });

  // Custom metrics
  const websocketConnections = new prometheus.Gauge({
    name: 'websocket_connections',
    help: 'Number of active WebSocket connections',
    labelNames: ['namespace'] as const,
    registers: [prometheus.register],
  });

  const bidsPlaced = new prometheus.Counter({
    name: 'bids_placed_total',
    help: 'Total number of bids placed',
    labelNames: ['auction_id'] as const,
    registers: [prometheus.register],
  });

  // Set up metrics endpoint using NestJS's getHttpAdapter()
  const httpAdapter = app.getHttpAdapter();

  if (httpAdapter && typeof httpAdapter.get === 'function') {
    httpAdapter.get('/metrics', async (req: any, res: any) => {
      res.setHeader('Content-Type', prometheus.register.contentType);
      res.send(await prometheus.register.metrics());
    });
  }

  // Export metrics for use in other modules using a different approach
  // Since app.set() doesn't work this way, you might want to use a service or module instead
  // For now, we'll return the metrics so they can be used elsewhere
  (app as any).prometheusMetrics = {
    websocketConnections,
    bidsPlaced,
  };
}
