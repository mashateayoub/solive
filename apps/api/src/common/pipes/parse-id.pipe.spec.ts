import { BadRequestException } from '@nestjs/common';
import { ParseIdPipe } from './parse-id.pipe';

describe('ParseIdPipe', () => {
  const pipe = new ParseIdPipe();

  it('returns a valid UUID unchanged', () => {
    const id = '3f2b8c1e-9d4a-4f6b-8a2c-1e5d7f9b0a3c';
    expect(pipe.transform(id)).toBe(id);
  });

  it.each(['42', 'abc', '', undefined])('rejects %p with 400', (value) => {
    expect(() => pipe.transform(value)).toThrow(BadRequestException);
  });
});
