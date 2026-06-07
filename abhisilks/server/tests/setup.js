// server/tests/setup.js
// Increase timeout for DB operations
jest.setTimeout(30000);

// Silence console.log during tests (keep errors)
global.console = {
  ...console,
  log:   jest.fn(),
  info:  jest.fn(),
  debug: jest.fn(),
  warn:  jest.fn(),
  error: console.error,
};
