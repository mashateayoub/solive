import { ArgumentMetadata, BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** A lone UTF-16 surrogate: with the `u` flag, a valid pair never matches. */
const LONE_SURROGATE = /\p{Surrogate}/u;

/** PostgreSQL cannot store NUL or unpaired surrogates: refuse them before they reach a query. */
@Injectable()
export class SafeStringsPipe implements PipeTransform<unknown, unknown> {
  transform(value: unknown, { type }: ArgumentMetadata): unknown {
    if (type === 'custom') return value;
    // Iterative, so a deeply nested body cannot overflow the stack.
    const pending: unknown[] = [value];
    while (pending.length > 0) {
      const current = pending.pop();
      if (typeof current === 'string') {
        if (current.includes('\u0000') || LONE_SURROGATE.test(current)) {
          throw new BadRequestException('Le texte contient des caractères non autorisés');
        }
      } else if (typeof current === 'object' && current !== null) {
        for (const child of Object.values(current)) pending.push(child);
      }
    }
    return value;
  }
}
