// server/config/env.js
const logger = require('../utils/logger');

const REQUIRED_ENV = ['MONGODB_URI', 'JWT_SECRET'];
const OPTIONAL_ENV = ['GOOGLE_CLIENT_ID', 'EMAIL_USER', 'EMAIL_PASS', 'ALLOWED_ORIGINS'];

const validateEnv = () => {
  logger.info('\n🔍 Environment Check:');
  let envOk = true;

  REQUIRED_ENV.forEach(key => {
    if (!process.env[key]) {
      logger.error(`  ❌ MISSING REQUIRED: ${key}`);
      envOk = false;
    } else {
      logger.info(`  ✅ ${key}: set`);
    }
  });

  OPTIONAL_ENV.forEach(key => {
    const status = process.env[key] ? '✅' : '⚠️ ';
    const value  = process.env[key] ? 'set' : 'not set (optional)';
    logger.info(`  ${status} ${key}: ${value}`);
  });

  if (!envOk) {
    logger.error('\n💥 Server cannot start — required environment variables missing.');
    process.exit(1);
  }
};

const IS_DEV = process.env.NODE_ENV !== 'production';

const ALLOWED_ORIGINS = (
  process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000'
)
  .split(',')
  .map(o => o.trim())
  .filter(Boolean);

const EMAIL_CONFIGURED = !!(
  process.env.EMAIL_USER &&
  process.env.EMAIL_PASS &&
  process.env.EMAIL_PASS !== 'your_gmail_app_password_here' &&
  process.env.EMAIL_USER !== 'your_email@gmail.com'
);

module.exports = { validateEnv, IS_DEV, ALLOWED_ORIGINS, EMAIL_CONFIGURED };
