import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const cwdEnv = path.resolve(process.cwd(), '.env');
const backendEnv = path.resolve(__dirname, '../../.env');

if (fs.existsSync(cwdEnv)) {
  dotenv.config({ path: cwdEnv });
} else if (fs.existsSync(backendEnv)) {
  dotenv.config({ path: backendEnv });
} else {
  dotenv.config();
}

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

function requireSecret(name: string, devFallback: string): string {
  const value = process.env[name]?.trim();
  if (value) {
    if (isProd && value.length < 32) {
      throw new Error(`${name} must be at least 32 characters in production.`);
    }
    return value;
  }
  if (isProd) {
    throw new Error(`${name} environment variable is required in production.`);
  }
  return devFallback;
}

export const env = {
  nodeEnv,
  isProd,
  isTest: nodeEnv === 'test',
  port: Number(process.env.PORT) || 4000,
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  jwtSecret: requireSecret('JWT_SECRET', 'safecircle-dev-jwt-secret-change-in-production-32ch'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  otpHmacSecret: requireSecret('OTP_HMAC_SECRET', 'safecircle-dev-otp-hmac-secret-change-in-prod-32ch'),
  demoOtpCode: isProd ? process.env.DEMO_OTP_CODE?.trim() || undefined : process.env.DEMO_OTP_CODE?.trim() || '482910',
  demoStaffMfaCode: isProd
    ? process.env.DEMO_STAFF_MFA_CODE?.trim() || undefined
    : process.env.DEMO_STAFF_MFA_CODE?.trim() || '739201',
  mongodbUri: process.env.MONGODB_URI?.trim() || '',
  redisUrl: process.env.REDIS_URL?.trim() || '',
  pilotHours: process.env.PILOT_HOURS || '09:00 – 23:00 IST (Staffed Pilot)',
};
