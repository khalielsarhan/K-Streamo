import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  });

  app.setGlobalPrefix('api');

  const port = process.env.PORT || 4001;
  await app.listen(port);

  console.log(`🚀 Streaming server is running on: http://localhost:${port}`);
  console.log(`📊 API endpoints available at: http://localhost:${port}/api`);
}

bootstrap();
