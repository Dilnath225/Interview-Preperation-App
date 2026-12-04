import dotenv from 'dotenv';
import path from 'path';
import { parseEnvironment } from './env.validation';

// Load from current working directory or backend directory
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), 'backend', '.env') });

export const ENV = parseEnvironment(process.env);

// Ensure Prisma datasource directUrl = env("DIRECT_URL") always resolves in Cloud Run
if (!process.env.DIRECT_URL && ENV.DIRECT_URL) {
  process.env.DIRECT_URL = ENV.DIRECT_URL;
}
