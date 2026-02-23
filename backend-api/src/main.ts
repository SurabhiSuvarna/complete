import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as dotenv from 'dotenv';

async function bootstrap() {
  dotenv.config();

  const app = await NestFactory.create(AppModule);

  // Global API prefix
  app.setGlobalPrefix('api');

  // ✅ Proper CORS configuration for ngrok + localhost
  app.enableCors({
    origin: [
      'http://localhost:8080', // your frontend
      /\.ngrok-free\.dev$/,    // allow ngrok domains
    ],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'ngrok-skip-browser-warning'
    ],
    credentials: true,
  });

  const port = process.env.PORT || 4000;
  await app.listen(port);

  console.log(`Certisure NestJS backend listening on port ${port}`);
}

bootstrap();