import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { finalize, Observable } from 'rxjs';

interface TimedRequest extends IncomingMessage {
  timedByInterceptor?: boolean;
}

const logger = new Logger('HTTP');
const logDuration = (method: string, url: string, start: number) =>
  logger.log(`${method} ${url} ${Date.now() - start}ms`);

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<TimedRequest>();
    const { method = '', url = '' } = request;
    const start = Date.now();
    request.timedByInterceptor = true;
    return next.handle().pipe(finalize(() => logDuration(method, url, start)));
  }
}

/**
 * Express middleware for the requests that never reach the interceptor (guard refusals,
 * unknown routes, unreadable bodies), so that every request is logged exactly once.
 */
export function logUnhandledRequests(
  request: TimedRequest,
  response: ServerResponse,
  next: () => void,
): void {
  const { method = '', url = '' } = request;
  const start = Date.now();
  response.on('finish', () => {
    if (!request.timedByInterceptor) logDuration(method, url, start);
  });
  next();
}
