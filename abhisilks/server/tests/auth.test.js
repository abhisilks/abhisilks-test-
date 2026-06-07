// server/tests/auth.test.js
const request = require('supertest');
const app     = require('../server');

// ── Helpers ───────────────────────────────────────────────────────────────────
const TEST_USER = {
  name:     'Test User',
  email:    `test_${Date.now()}@example.com`,
  password: 'password123',
};

describe('Auth Endpoints', () => {
  // ── Health Check ────────────────────────────────────────────────────────────
  describe('GET /api/health', () => {
    it('should return 200 with status OK', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('OK');
      expect(res.body).toHaveProperty('timestamp');
      expect(res.body).toHaveProperty('environment');
    });
  });

  // ── Register — Request OTP ──────────────────────────────────────────────────
  describe('POST /api/auth/register/request-otp', () => {
    it('should return 400 when fields are missing', async () => {
      const res = await request(app)
        .post('/api/auth/register/request-otp')
        .send({ email: 'test@example.com' });
      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty('message');
    });

    it('should return 400 for invalid email', async () => {
      const res = await request(app)
        .post('/api/auth/register/request-otp')
        .send({ name: 'Test', email: 'not-an-email', password: 'pass123' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/invalid email/i);
    });

    it('should return 400 for short password', async () => {
      const res = await request(app)
        .post('/api/auth/register/request-otp')
        .send({ name: 'Test', email: 'test@example.com', password: '12' });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/6 characters/i);
    });

    it('should accept valid registration data', async () => {
      const res = await request(app)
        .post('/api/auth/register/request-otp')
        .send(TEST_USER);
      // 200 = OTP sent (email configured) or dev OTP returned
      // 503 = email service unavailable (acceptable in test env)
      expect([200, 503]).toContain(res.status);
    });
  });

  // ── Login ───────────────────────────────────────────────────────────────────
  describe('POST /api/auth/login', () => {
    it('should return 400 when credentials are missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({});
      expect(res.status).toBe(400);
    });

    it('should return 401 for wrong credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'wrongpass' });
      expect(res.status).toBe(401);
    });
  });

  // ── GET /me — unauthenticated ───────────────────────────────────────────────
  describe('GET /api/auth/me', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });

  // ── Logout ──────────────────────────────────────────────────────────────────
  describe('POST /api/auth/logout', () => {
    it('should return 200 and clear cookie', async () => {
      const res = await request(app).post('/api/auth/logout');
      expect(res.status).toBe(200);
      expect(res.body.message).toBe('Logged out');
    });
  });
});
