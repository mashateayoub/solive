import { BadRequestException } from '@nestjs/common';
import { SafeStringsPipe } from './safe-strings.pipe';

const pipe = new SafeStringsPipe();
const check = (value: unknown) => pipe.transform(value, { type: 'body' });

describe('SafeStringsPipe', () => {
  it.each(['a\u0000b', '\ud800', 'x\udc00', { a: { b: ['\u0000'] } }])('rejects %j', (value) => {
    expect(() => check(value)).toThrow(BadRequestException);
  });

  it('leaves ordinary text, emoji and other types alone', () => {
    const value = { nom: 'Fès \ud83c\udfd7', effectif: 3, commentaire: null };
    expect(check(value)).toBe(value);
  });
});
