import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** The test database URL. Throws unless the database name ends in `_test`. */
export function testDatabaseUrl(): string {
  const envFile = join(__dirname, '..', '.env');
  // Variables already set in the environment win over the file.
  if (existsSync(envFile)) process.loadEnvFile(envFile);

  const url = process.env.DATABASE_URL_TEST;
  if (!url) throw new Error('DATABASE_URL_TEST is not set (see apps/api/.env.example)');
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith('_test')) {
    throw new Error(`Refusing to wipe database "${name}": its name must end in _test`);
  }
  return url;
}
