import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import * as express from 'express';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  // Habilitar validación global
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));
  
  app.enableCors();
  
  // Servir archivos estáticos
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));
  
  const port = process.env.PORT || 3001;
  await app.listen(port);
  // Mostrar URL de la API y uploads
  
  console.log(`🚀 API corriendo en: http://localhost:${port}`);
  console.log(`📁 Uploads disponibles en: http://localhost:${port}/uploads`);
}
bootstrap();