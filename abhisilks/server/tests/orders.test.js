// server/tests/orders.test.js
const request = require('supertest');
const app     = require('../server');

describe('Order Endpoints', () => {
  describe('GET /api/orders/my-orders', () => {
    it('should return 401 without auth token', async () => {
      const res = await request(app).get('/api/orders/my-orders');
      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/orders (admin)', () => {
    it('should return 401 without auth token', async () => {
      const res = await request(app).get('/api/orders');
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/orders', () => {
    it('should return 401 without auth token', async () => {
      const res = await request(app)
        .post('/api/orders')
        .send({
          customerInfo: { name: 'Test', email: 'test@test.com', address: '123 St', city: 'Hyd', state: 'TS', pincode: '500001' },
          items:        [{ title: 'Silk Saree', price: 1000, quantity: 1 }],
          totalAmount:  1000,
        });
      expect(res.status).toBe(401);
    });
  });
});
