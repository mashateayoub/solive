import { applyDecorators, HttpStatus, Type } from '@nestjs/common';
import { ApiExtraModels, ApiProperty, ApiResponse, getSchemaPath } from '@nestjs/swagger';

export class ErrorResponse {
  @ApiProperty({ example: 400 })
  statusCode!: number;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    description: 'Message en français ; un tableau pour les erreurs de validation',
  })
  message!: string | string[];

  @ApiProperty({ required: false, example: 'Bad Request' })
  error?: string;
}

const envelope = (data: object) => ({
  type: 'object',
  required: ['success', 'data', 'timestamp'],
  properties: {
    success: { type: 'boolean', example: true },
    data,
    timestamp: { type: 'string', format: 'date-time' },
  },
});

/** A success response wrapped in `ApiResponse<T>`. */
export function ApiData(model: Type, status: number = HttpStatus.OK): MethodDecorator {
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({ status, schema: envelope({ $ref: getSchemaPath(model) }) }),
  );
}

/** A success response wrapped in `ApiResponse<PaginatedResponse<T>>`. */
export function ApiPage(model: Type): MethodDecorator {
  const page = {
    type: 'object',
    required: ['items', 'total', 'page', 'limit'],
    properties: {
      items: { type: 'array', items: { $ref: getSchemaPath(model) } },
      total: { type: 'integer', example: 1 },
      page: { type: 'integer', example: 1 },
      limit: { type: 'integer', example: 20 },
    },
  };
  return applyDecorators(ApiExtraModels(model), ApiResponse({ status: 200, schema: envelope(page) }));
}

export function ApiNoBody(): MethodDecorator {
  return ApiResponse({ status: HttpStatus.NO_CONTENT, description: 'Supprimé, sans contenu' });
}

/** Error statuses with the reason each one is answered. */
export function ApiErrors(errors: Record<number, string>): MethodDecorator & ClassDecorator {
  return applyDecorators(
    ...Object.entries(errors).map(([status, description]) =>
      ApiResponse({ status: Number(status), description, type: ErrorResponse }),
    ),
  );
}

export const UNAUTHENTICATED = 'Jeton absent, invalide, expiré, ou compte supprimé';
export const FORBIDDEN_ROLE = 'Rôle insuffisant';
export const BAD_ID = 'Identifiant mal formé';
export const BAD_PAGE = 'Paramètre de requête invalide';
export const BAD_BODY = 'Corps invalide ou champ inconnu';
export const SITE_ACCESS = 'Chef de chantier non affecté à ce chantier';
export const SITE_NOT_FOUND = 'Chantier introuvable';
