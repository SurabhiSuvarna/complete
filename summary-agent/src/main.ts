import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
await app.listen(4001, '0.0.0.0');
console.log("Summary Agent running on port 4001");
}
bootstrap();
