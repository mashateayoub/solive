import { testDatabaseUrl } from './database';

process.env.DATABASE_URL = testDatabaseUrl();
process.env.JWT_SECRET = 'e2e-secret';
process.env.JWT_EXPIRES_IN = '1h';
process.env.LOGIN_RATE_LIMIT = '10';
process.env.FRONTEND_URL = 'http://localhost:3000';
