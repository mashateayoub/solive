import { BadRequestException, INestApplication, ValidationError, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { json, NextFunction, Request, Response } from 'express';
import { logUnhandledRequests } from './common/interceptors';
import { SafeStringsPipe } from './common/pipes';
import { addBodyParserErrors } from './common/swagger';

/** Same body as Nest's default, with the unknown-field message in French. */
function validationError(errors: ValidationError[]): BadRequestException {
  return new BadRequestException(
    errors.flatMap(({ property, constraints }) =>
      Object.entries(constraints ?? {}).map(([rule, message]) =>
        rule === 'whitelistValidation' ? `La propriété ${property} n'est pas autorisée` : message,
      ),
    ),
  );
}

export function buildDocument(app: INestApplication): OpenAPIObject {
  const options = new DocumentBuilder()
    .setTitle('Solive API')
    .setDescription('Suivi de chantiers, lots, rapports journaliers et non-conformités')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  return addBodyParserErrors(SwaggerModule.createDocument(app, options));
}

/** Same parser as Nest's default, with the syntax error message in French. */
function jsonBody(): (request: Request, response: Response, next: NextFunction) => void {
  const parse = json();
  return (request, response, next) => {
    parse(request, response, (error?: unknown) => {
      next(
        error instanceof SyntaxError
          ? new BadRequestException('Corps de requête JSON mal formé')
          : error,
      );
    });
  };
}

/** Shared by main.ts and the e2e tests so both run the same HTTP stack. */
export function setupApp(app: INestApplication): void {
  const config = app.get(ConfigService);
  app.setGlobalPrefix('api');
  app.use(logUnhandledRequests, jsonBody());
  app.useGlobalPipes(
    new SafeStringsPipe(),
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationError,
    }),
  );
  app.enableCors({
    origin: config.get<string>('FRONTEND_URL', 'http://localhost:3000'),
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
  });
  SwaggerModule.setup('api/docs', app, () => buildDocument(app));
  app.enableShutdownHooks();
}
