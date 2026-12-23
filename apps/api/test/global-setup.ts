import { execSync } from 'node:child_process';
import { join } from 'node:path';
import { testDatabaseUrl } from './database';

/** Creates the test database if needed and brings its schema up to date. */
export default function globalSetup(): void {
  execSync('npx prisma db push --skip-generate', {
    cwd: join(__dirname, '..'),
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
    stdio: 'pipe',
  });
}
