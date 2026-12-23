/** class-transformer callback: strips surrounding whitespace so blank strings fail `IsNotEmpty`. */
export const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;
