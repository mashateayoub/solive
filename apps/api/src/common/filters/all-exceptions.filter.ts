import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { Prisma } from '@prisma/client';

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Requête invalide',
  413: 'Corps de requête trop volumineux',
  415: 'Format ou encodage du corps non pris en charge',
};

/** Puts in French the errors that do not come from the application's own code. */
@Catch()
export class AllExceptionsFilter extends BaseExceptionFilter {
  private readonly errorLogger = new Logger('ExceptionsHandler');

  override catch(exception: unknown, host: ArgumentsHost): void {
    const { method } = host.switchToHttp().getRequest<{ method: string }>();
    super.catch(this.translate(exception, method), host);
  }

  private translate(exception: unknown, method: string): HttpException {
    if (exception instanceof NotFoundException && exception.message.startsWith(`Cannot ${method} `)) {
      return new NotFoundException('Route introuvable');
    }
    // Express could not decode a percent sequence of the path.
    if (exception instanceof BadRequestException && exception.message.startsWith('Failed to decode')) {
      return new BadRequestException('URL mal formée');
    }
    if (exception instanceof HttpException) return exception;
    // Writes that lose a race against the checks made by the services.
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2025') return new NotFoundException('Ressource introuvable');
      if (exception.code === 'P2003' || exception.code === 'P2002') {
        return new ConflictException('Opération en conflit avec les données existantes');
      }
    }
    // Errors of the body parsers carry their own 4xx status.
    const status = (exception as { statusCode?: unknown } | null)?.statusCode;
    if (typeof status === 'number' && status >= 400 && status < 500) {
      return new HttpException(
        { statusCode: status, message: STATUS_MESSAGES[status] ?? STATUS_MESSAGES[400] },
        status,
      );
    }
    this.errorLogger.error(exception);
    return new InternalServerErrorException('Erreur interne du serveur');
  }
}
