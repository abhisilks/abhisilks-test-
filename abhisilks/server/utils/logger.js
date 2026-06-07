// server/utils/logger.js
// Lightweight logger that works in development and production.
// In production, errors go to stderr so Render/Railway can capture them.
const IS_PROD = process.env.NODE_ENV === 'production';

function timestamp() {
  return new Date().toISOString();
}

function colorize(color, text) {
  if (IS_PROD) return text;
  const codes = { red:'\x1b[31m', green:'\x1b[32m', yellow:'\x1b[33m', blue:'\x1b[34m', gray:'\x1b[90m', reset:'\x1b[0m' };
  return `${codes[color] || ''}${text}${codes.reset}`;
}

const logger = {
  info:  (...args) => console.log(colorize('green',  `[${timestamp()}] INFO `), ...args),
  warn:  (...args) => console.warn(colorize('yellow', `[${timestamp()}] WARN `), ...args),
  error: (...args) => console.error(colorize('red',   `[${timestamp()}] ERROR`), ...args),
  debug: (...args) => { if (!IS_PROD) console.log(colorize('gray', `[${timestamp()}] DEBUG`), ...args); },
};

module.exports = logger;
