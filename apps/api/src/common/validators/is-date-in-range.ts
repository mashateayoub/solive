import { ValidateBy, ValidationOptions } from 'class-validator';

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

/** The instant must fall, in UTC, within years the database and `toISOString` handle plainly. */
export function IsDateInRange(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy(
    {
      name: 'isDateInRange',
      validator: {
        validate: (value: unknown) => {
          if (typeof value !== 'string') return false;
          const year = new Date(value).getUTCFullYear();
          return year >= MIN_YEAR && year <= MAX_YEAR;
        },
        defaultMessage: () =>
          `$property doit être une date comprise entre ${MIN_YEAR} et ${MAX_YEAR}`,
      },
    },
    options,
  );
}
