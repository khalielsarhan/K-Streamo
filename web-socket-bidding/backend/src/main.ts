/*
 * Copyright (c) 2025 Noureldin Khalil. All rights reserved.
 *
 * This software is proprietary and confidential.
 * Unauthorized copying, distribution, or modification of this file is strictly prohibited.
 *
 * Rwaj Backend Technical Test - WebSocket Bidding Application
 * This implementation demonstrates real-time bidding with distributed architecture,
 * Redis caching, PostgreSQL persistence, and Kubernetes deployment capabilities.
 */

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { AppModule } from './app.module';
import { setupSwagger } from './config/swagger.config';
import { setupMetrics } from './config/metrics.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);

  // Enable CORS for WebSocket connections
  app.enableCors({
    origin: configService.get('SOCKET_CORS_ORIGIN') || 'http://localhost:3000',
    credentials: true,
  });

  // Use WebSocket adapter (socket.io)
  app.useWebSocketAdapter(new IoAdapter(app));

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Global prefix
  app.setGlobalPrefix('api');

  // Setup Swagger documentation
  setupSwagger(app);

  // Setup metrics
  setupMetrics(app);

  const port = configService.get<number>('PORT') || 4000;
  await app.listen(port);

  console.log(` Application is running on: http://localhost:${port}`);
  console.log(`API Documentation: http://localhost:${port}/api/docs`);
  console.log(`Metrics: http://localhost:${port}/metrics`);
}

bootstrap();
