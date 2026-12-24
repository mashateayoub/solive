import { NestFactory } from '@nestjs/core';
import { writeFileSync } from 'node:fs';
import { AppModule } from './app.module';
import { buildDocument } from './setup-app';

/** Writes the OpenAPI file. Preview mode builds no provider: no database or secret needed. */
async function exportDocument(target: string): Promise<void> {
  const app = await NestFactory.create(AppModule, { preview: true, logger: ['error'] });
  app.setGlobalPrefix('api');
  writeFileSync(target, JSON.stringify(buildDocument(app), null, 2));
  await app.close();
}

void exportDocument(process.argv[2] ?? 'openapi.json');
